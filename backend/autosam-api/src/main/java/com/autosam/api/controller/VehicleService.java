package com.autosam.api.controller;

import com.autosam.api.common.ApiException;
import com.autosam.api.domain.*;
import com.autosam.api.repository.TenantRepository;
import com.autosam.api.repository.VehiclePhotoRepository;
import com.autosam.api.repository.VehicleRepository;
import com.autosam.api.security.CurrentUser;
import com.autosam.api.security.AuthUser;
import com.autosam.api.storage.FileStorageService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class VehicleService {

    private final VehicleRepository repo;
    private final TenantRepository tenants;
    private final VehiclePhotoRepository photos;
    private final FileStorageService storage;

    public VehicleService(VehicleRepository repo, TenantRepository tenants,
                          VehiclePhotoRepository photos, FileStorageService storage) {
        this.repo = repo;
        this.tenants = tenants;
        this.photos = photos;
        this.storage = storage;
    }

    public List<Vehicle> list(boolean onlyPublic, UUID tenantId) {
        AuthUser u = CurrentUser.getOrNull();
        List<Vehicle> result;
        // público: sin auth -> catálogo global (solo disponibles)
        if (onlyPublic && u == null) {
            result = repo.findAll();
        } else if (u != null && !u.isSuperAdmin()) {
            // tenant ve los suyos
            result = repo.findByTenantId(u.tenantId());
        } else if (tenantId != null) {
            result = repo.findByTenantId(tenantId);
        } else {
            result = repo.findAll();
        }
        // RF-07: el catálogo público oculta los vendidos
        if (onlyPublic) {
            result = result.stream().filter(v -> v.getStatus() != VehicleStatus.Vendido).toList();
        }
        return result;
    }

    public Vehicle get(UUID id) {
        return repo.findById(id).orElseThrow(() -> ApiException.notFound("Vehículo no encontrado"));
    }

    @Transactional
    public Vehicle create(VehicleDtos.VehicleRequest req) {
        AuthUser u = CurrentUser.get();
        UUID tenantId = u.isSuperAdmin() ? null : u.tenantId();

        // Módulo 2.1: validar tope de vehículos activos del Plan Base antes de crear.
        assertCanAddActiveVehicle(tenantId);

        Vehicle v = VehicleDtos.toEntity(req);
        v.setTenantId(tenantId);
        normalizeOperationalStatus(v);
        return repo.save(v);
    }

    @Transactional
    public Vehicle update(UUID id, VehicleDtos.VehicleRequest req) {
        Vehicle v = get(id);
        assertTenantAccess(v);
        Vehicle patch = VehicleDtos.toEntity(req);
        patch.setId(v.getId());
        patch.setTenantId(v.getTenantId());
        patch.setCreatedAt(v.getCreatedAt());
        normalizeOperationalStatus(patch);
        return repo.save(patch);
    }

    @Transactional
    public void delete(UUID id) {
        Vehicle v = get(id);
        assertTenantAccess(v);
        // Elimina también fotos asociadas (registro + archivo físico).
        for (VehiclePhoto p : photos.findByVehicleIdOrderBySortOrderAsc(id)) {
            storage.deleteByUrl(p.getUrl());
        }
        photos.deleteByVehicleId(id);
        repo.delete(v);
    }

    /** Cambia el estatus comercial (endpoint existente, contrato intacto). */
    @Transactional
    public Vehicle setStatus(UUID id, VehicleStatus status) {
        Vehicle v = get(id);
        assertTenantAccess(v);
        // Módulo 2.1: reactivar (pasar de Vendido a no-Vendido) cuenta contra el tope.
        if (v.getStatus() == VehicleStatus.Vendido && status != VehicleStatus.Vendido) {
            assertCanAddActiveVehicle(v.getTenantId());
        }
        v.setStatus(status);
        // Módulo 2.2: sincronizar el estatus operativo con el comercial.
        if (v.getOperationalStatus() != null) {
            OperationalStatus op = OperationalStatus.from(v.getOperationalStatus());
            if (status == VehicleStatus.Vendido) {
                v.setOperationalStatus(OperationalStatus.VENDIDO.getLegacyKey());
            } else if (op != null && (op == OperationalStatus.VENDIDO || !op.isActive())) {
                v.setOperationalStatus(OperationalStatus.fromCommercial(status).getLegacyKey());
            }
        }
        return repo.save(v);
    }

    /**
     * Módulo 2.2: actualiza el estatus operativo (5 estados excluyentes) y sincroniza
     * el estatus comercial coherentemente.
     */
    @Transactional
    public Vehicle setOperationalStatus(UUID id, OperationalStatus op) {
        if (op == null) throw ApiException.badRequest("Estatus operativo requerido");
        Vehicle v = get(id);
        assertTenantAccess(v);
        assertPaidTenant(v.getTenantId());
        // Reactivar una unidad vendida cuenta contra el tope del Plan Base.
        if (v.getStatus() == VehicleStatus.Vendido && op.isActive()) {
            assertCanAddActiveVehicle(v.getTenantId());
        }
        v.setOperationalStatus(op.getLegacyKey());
        v.setStatus(op.toCommercialStatus());
        return repo.save(v);
    }

    /**
     * Módulo 2.3: guarda y registra fotos subidas, respetando el tope de fotos del
     * Plan Base y sincronizando el campo legado {@code images[]}.
     */
    @Transactional
    public List<VehiclePhoto> addPhotos(UUID vehicleId, List<MultipartFile> files) {
        Vehicle v = get(vehicleId);
        assertTenantAccess(v);
        assertPaidTenant(v.getTenantId());
        if (files == null || files.isEmpty()) {
            throw ApiException.badRequest("No se recibieron archivos");
        }
        int max = maxPhotosForVehicle(v);
        long existing = photos.countByVehicleId(vehicleId);
        if (existing + files.size() > max) {
            throw ApiException.badRequest(
                    "El Plan Base permite máximo " + max + " fotografías por vehículo. "
                    + "Ya hay " + existing + " y se intentaron subir " + files.size() + ".");
        }

        int nextOrder = (int) existing;
        List<VehiclePhoto> saved = new ArrayList<>();
        for (MultipartFile f : files) {
            FileStorageService.StoredFile stored = storage.storeVehicleImage(vehicleId, f);
            VehiclePhoto p = VehiclePhoto.builder()
                    .vehicleId(vehicleId)
                    .url(stored.url())
                    .fileName(stored.fileName())
                    .contentType(stored.contentType())
                    .sizeBytes(stored.sizeBytes())
                    .primary(existing == 0 && saved.isEmpty())
                    .sortOrder(nextOrder++)
                    .build();
            saved.add(photos.save(p));
        }
        syncImagesFromPhotos(v);
        return saved;
    }

    @Transactional
    public void deletePhoto(UUID vehicleId, UUID photoId) {
        Vehicle v = get(vehicleId);
        assertTenantAccess(v);
        VehiclePhoto p = photos.findById(photoId)
                .orElseThrow(() -> ApiException.notFound("Foto no encontrada"));
        if (!p.getVehicleId().equals(vehicleId)) {
            throw ApiException.badRequest("La foto no pertenece a este vehículo");
        }
        storage.deleteByUrl(p.getUrl());
        photos.delete(p);
        syncImagesFromPhotos(v);
    }

    // ------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------

    /** Sincroniza el campo legado images[] con las fotos registradas. */
    private void syncImagesFromPhotos(Vehicle v) {
        List<String> urls = photos.findByVehicleIdOrderBySortOrderAsc(v.getId())
                .stream().map(VehiclePhoto::getUrl).toList();
        if (!urls.isEmpty()) {
            v.setImages(new ArrayList<>(urls));
            repo.save(v);
        }
    }

    /** Resuelve el plan del tenant (por defecto base si no existe). */
    private Plan planOf(UUID tenantId) {
        if (tenantId == null) return Plan.enterprise; // sin tenant (superadmin) sin tope
        return tenants.findById(tenantId).map(Tenant::getPlan).orElse(Plan.base);
    }

    /** GL-9: ¿el tenant tiene pago validado? (superadmin/no-tenant = true) */
    private boolean isPaid(UUID tenantId) {
        if (tenantId == null) return true;
        return tenants.findById(tenantId).map(Tenant::isPaid).orElse(false);
    }

    private int maxPhotosForVehicle(Vehicle v) {
        return PlanLimits.maxPhotosPerVehicle(planOf(v.getTenantId()));
    }

    /** GL-9: solo cuentas con pago validado pueden operar la plataforma. */
    private void assertPaidTenant(UUID tenantId) {
        if (!isPaid(tenantId)) {
            throw ApiException.forbidden(PlanLimits.UNPAID_BLOCKED_MESSAGE);
        }
    }

    /** Módulo 2.1: valida el tope de 25 vehículos activos del Plan Base. */
    private void assertCanAddActiveVehicle(UUID tenantId) {
        // GL-9: sin pago validado no se puede cargar inventario.
        assertPaidTenant(tenantId);
        Plan plan = planOf(tenantId);
        int max = PlanLimits.maxActiveVehicles(plan);
        if (max == Integer.MAX_VALUE) return;
        long active = repo.countByTenantIdAndStatusNot(tenantId, VehicleStatus.Vendido);
        if (active >= max) {
            throw ApiException.badRequest(
                    "El Plan Base permite un máximo de " + max + " vehículos activos por cuenta. "
                    + "Actualmente tienes " + active + ". Actualiza tu plan para agregar más.");
        }
    }

    /**
     * Módulo 2.2: normaliza el estatus operativo recibido como texto libre a la
     * etiqueta canónica de los 5 estados y asegura coherencia con el comercial.
     */
    private void normalizeOperationalStatus(Vehicle v) {
        OperationalStatus op;
        if (v.getOperationalStatus() != null) {
            try {
                op = OperationalStatus.from(v.getOperationalStatus());
            } catch (IllegalArgumentException ex) {
                throw ApiException.badRequest(ex.getMessage());
            }
        } else {
            op = OperationalStatus.fromCommercial(v.getStatus());
        }
        if (op != null) {
            v.setOperationalStatus(op.getLegacyKey());
            // Si llega vendido operativamente, el comercial debe ser Vendido.
            if (op == OperationalStatus.VENDIDO) {
                v.setStatus(VehicleStatus.Vendido);
            }
        }
    }

    private void assertTenantAccess(Vehicle v) {
        AuthUser u = CurrentUser.get();
        if (!u.isSuperAdmin() && !u.tenantId().equals(v.getTenantId())) {
            throw ApiException.forbidden("No autorizado sobre este vehículo");
        }
    }
}
