package com.autosam.api.controller;

import com.autosam.api.common.ApiException;
import com.autosam.api.domain.*;
import com.autosam.api.repository.LeadRepository;
import com.autosam.api.repository.NotificationRepository;
import com.autosam.api.repository.VehicleRepository;
import com.autosam.api.security.AuthUser;
import com.autosam.api.security.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class LeadService {

    private final LeadRepository repo;
    private final NotificationRepository notifRepo;
    private final VehicleRepository vehicleRepo;

    public LeadService(LeadRepository repo, NotificationRepository notifRepo, VehicleRepository vehicleRepo) {
        this.repo = repo;
        this.notifRepo = notifRepo;
        this.vehicleRepo = vehicleRepo;
    }

    public List<Lead> list() {
        AuthUser u = CurrentUser.get();
        if (u.isSuperAdmin()) return repo.findAllByOrderByCreatedAtDesc();
        return repo.findByTenantIdOrderByCreatedAtDesc(u.tenantId());
    }

    public Lead get(UUID id) {
        Lead l = repo.findById(id).orElseThrow(() -> ApiException.notFound("Lead no encontrado"));
        assertTenant(l);
        return l;
    }

    /** Alta de lead por un usuario autenticado (agent/superadmin). */
    @Transactional
    public Lead create(LeadDtos.LeadRequest req) {
        validate(req);
        AuthUser u = CurrentUser.get();
        UUID tenantId = u.isSuperAdmin()
                ? resolveTenantFromVehicles(req.vehicles())
                : u.tenantId();
        return persist(req, tenantId);
    }

    /**
     * Alta de lead desde el formulario PÚBLICO de informes.
     * Sin usuario: el tenant se deriva SIEMPRE del/los vehículos de interés.
     * El origen se fija en "redes" (formulario web) para el panel de metricas.
     */
    @Transactional
    public Lead createPublic(LeadDtos.LeadRequest req) {
        UUID tenantId = resolveTenantFromVehicles(req.vehicles());
        if (tenantId == null) {
            throw ApiException.badRequest("El vehículo de interés no es válido");
        }
        // El origen del formulario público es siempre "redes"; conservamos canal si vino.
        LeadDtos.LeadRequest normalized = new LeadDtos.LeadRequest(
                req.name(), req.phone(), req.email(),
                LeadOrigin.redes,
                (req.originChannel() == null || req.originChannel().isBlank()) ? "Formulario web" : req.originChannel(),
                req.vehicles(), req.notes(), LeadStatus.Nuevo);
        return persist(normalized, tenantId);
    }

    /** Núcleo compartido: crea el lead, lo asigna al tenant y genera la notificación (RF-04). */
    private Lead persist(LeadDtos.LeadRequest req, UUID tenantId) {
        Lead lead = new Lead();
        lead.setTenantId(tenantId);
        apply(lead, req);
        if (lead.getStatus() == null) lead.setStatus(LeadStatus.Nuevo);
        attachVehicles(lead, req.vehicles());
        Lead saved = repo.save(lead);

        String vehicleLabel = saved.getVehicles().stream().map(LeadVehicle::getName)
                .filter(n -> n != null && !n.isBlank()).reduce((a, b) -> a + ", " + b).orElse("un vehículo");
        Notification n = Notification.builder()
                .tenantId(saved.getTenantId())
                .leadId(saved.getId())
                .title("Nuevo interesado")
                .body(saved.getName() + " está interesado en " + vehicleLabel + " (" + saved.getOrigin() + ")")
                .build();
        notifRepo.save(n);

        return saved;
    }

    @Transactional
    public Lead update(UUID id, LeadDtos.LeadRequest req) {
        Lead lead = get(id);
        if (req.origin() != null) {
            validate(req);
        }
        apply(lead, req);
        if (req.vehicles() != null) {
            lead.getVehicles().clear();
            attachVehicles(lead, req.vehicles());
        }
        if (req.status() != null) lead.setStatus(req.status());
        return repo.save(lead);
    }

    public void delete(UUID id) {
        Lead lead = get(id);
        repo.delete(lead);
    }

    private void apply(Lead lead, LeadDtos.LeadRequest r) {
        if (r.name() != null) lead.setName(r.name().trim());
        if (r.phone() != null) lead.setPhone(r.phone().replaceAll("\\D", ""));
        if (r.email() != null) lead.setEmail(r.email().trim());
        if (r.origin() != null) lead.setOrigin(r.origin());
        if (r.originChannel() != null) lead.setOriginChannel(r.originChannel());
        if (r.notes() != null) lead.setNotes(r.notes());
    }

    /**
     * Deriva el tenant dueño del lead a partir del primer vehículo de interés
     * que pertenezca a un tenant (ignora los de catálogo global).
     * @return tenantId, o null si ningún vehículo válido tiene tenant.
     */
    private UUID resolveTenantFromVehicles(List<LeadDtos.VehicleRef> refs) {
        if (refs == null) return null;
        for (LeadDtos.VehicleRef ref : refs) {
            UUID vid;
            try {
                vid = UUID.fromString(ref.id());
            } catch (Exception e) {
                continue; // id inválido -> se ignora
            }
            UUID tenantId = vehicleRepo.findById(vid).map(Vehicle::getTenantId).orElse(null);
            if (tenantId != null) return tenantId;
        }
        return null;
    }

    private void attachVehicles(Lead lead, List<LeadDtos.VehicleRef> refs) {
        if (refs == null) return;
        for (LeadDtos.VehicleRef ref : refs) {
            LeadVehicle lv = new LeadVehicle();
            lv.setLead(lead);
            lv.setVehicleId(UUID.fromString(ref.id()));
            lv.setName(ref.name());
            lead.getVehicles().add(lv);
        }
    }

    /** Validaciones del SRS (criterios de aceptación). Junta todos los errores. */
    private void validate(LeadDtos.LeadRequest r) {
        List<String> errors = new java.util.ArrayList<>();
        if (r.name() == null || r.name().trim().length() < 3) {
            errors.add("El nombre debe tener al menos 3 caracteres");
        }
        String digits = r.phone() == null ? "" : r.phone().replaceAll("\\D", "");
        if (digits.length() != 10) {
            errors.add("El teléfono debe tener 10 dígitos");
        }
        if (r.origin() == null) {
            errors.add("La Fuente u Origen del lead es obligatoria");
        }
        if (r.vehicles() == null || r.vehicles().isEmpty()) {
            errors.add("Selecciona al menos un vehículo de interés");
        }
        if (!errors.isEmpty()) {
            throw ApiException.badRequest(String.join(". ", errors));
        }
    }

    private void assertTenant(Lead l) {
        AuthUser u = CurrentUser.get();
        if (!u.isSuperAdmin() && (l.getTenantId() == null || !l.getTenantId().equals(u.tenantId()))) {
            throw ApiException.forbidden("No autorizado sobre este lead");
        }
    }
}
