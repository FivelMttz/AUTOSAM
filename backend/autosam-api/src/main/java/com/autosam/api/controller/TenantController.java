package com.autosam.api.controller;

import com.autosam.api.common.ApiException;
import com.autosam.api.domain.*;
import com.autosam.api.repository.TenantRepository;
import com.autosam.api.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/tenants")
public class TenantController {

    private final TenantRepository repo;
    private final UserRepository users;
    private final PasswordEncoder encoder;

    public TenantController(TenantRepository repo, UserRepository users, PasswordEncoder encoder) {
        this.repo = repo;
        this.users = users;
        this.encoder = encoder;
    }

    @GetMapping
    public List<Tenant> list() {
        return repo.findAll();
    }

    @GetMapping("/{id}")
    public Tenant get(@PathVariable UUID id) {
        return find(id);
    }

    @GetMapping("/check-subdomain")
    public Map<String, Object> checkSubdomain(@RequestParam String slug) {
        return Map.of("slug", slug, "available", !repo.existsBySubdomain(slug));
    }

    /**
     * GL-8: alta de tenant self-service. Crea el tenant y, si el formulario
     * envía contraseña, también el usuario dueño (rol ADMIN) ligado al tenant,
     * para que pueda iniciar sesión en /admin y ver solo su inventario.
     * Endpoint público controlado (ver SecurityConfig).
     */
    @PostMapping
    @Transactional
    public Tenant create(@RequestBody CreateTenantRequest body) {
        Tenant tenant = body.toTenant();

        if (tenant.getSubdomain() != null && repo.existsBySubdomain(tenant.getSubdomain())) {
            throw ApiException.badRequest("Ese subdominio ya está en uso");
        }
        String ownerEmail = normalizeEmail(tenant.getEmail());
        // Un email solo puede tener un acceso; evita cuentas duplicadas.
        if (ownerEmail != null && users.existsByEmail(ownerEmail)) {
            throw ApiException.badRequest("Ese correo ya tiene una cuenta registrada");
        }

        // Defaults para altas desde la consola si no vienen calculados.
        if (tenant.getTenantCode() == null || tenant.getTenantCode().isBlank()) {
            tenant.setTenantCode(generateTenantCode());
        }
        if (tenant.getBaseDomain() == null) tenant.setBaseDomain("autosam.app");
        if (tenant.getSchemaName() == null) {
            tenant.setSchemaName("schema_tenant_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12));
        }
        if (tenant.getStatus() == null) tenant.setStatus(TenantStatus.provisioning);
        if (!tenant.isPaid()) tenant.setStatus(TenantStatus.provisioning);

        Tenant saved = repo.save(tenant);

        // GL-8: crear el usuario dueño (ADMIN) si se envió contraseña.
        if (body.password() != null && !body.password().isBlank()) {
            if (ownerEmail == null) {
                throw ApiException.badRequest("El correo es obligatorio para crear el acceso");
            }
            if (body.password().length() < 6) {
                throw ApiException.badRequest("La contraseña debe tener al menos 6 caracteres");
            }
            if (!users.existsByEmail(ownerEmail)) {
                User owner = User.builder()
                        .email(ownerEmail)
                        .name((saved.getOwner() != null && !saved.getOwner().isBlank())
                                ? saved.getOwner().trim() : ownerEmail)
                        .passwordHash(encoder.encode(body.password()))
                        .role(Role.ADMIN)
                        .tenantId(saved.getId())
                        .phone(saved.getPhone())
                        .identityVerified(true)
                        .build();
                users.save(owner);
            }
        }
        return saved;
    }

    /** DTO del alta: acepta el cuerpo del Tenant + password (GL-8). */
    public record CreateTenantRequest(
            String tenantCode, String agencyName, String legalName, String rfc, String owner,
            String email, String phone, String subdomain, String baseDomain, String customDomain,
            String plan, List<String> addons, String schemaName, String password) {

        Tenant toTenant() {
            Tenant t = new Tenant();
            t.setTenantCode(tenantCode);
            t.setAgencyName(agencyName);
            t.setLegalName(legalName);
            t.setRfc(rfc);
            t.setOwner(owner);
            t.setEmail(email);
            t.setPhone(phone);
            t.setSubdomain(subdomain);
            t.setBaseDomain(baseDomain);
            t.setCustomDomain(customDomain);
            if (plan != null && !plan.isBlank()) {
                try { t.setPlan(Plan.valueOf(plan)); }
                catch (IllegalArgumentException e) { throw ApiException.badRequest("Plan inválido: " + plan); }
            }
            if (addons != null) t.setAddons(new java.util.ArrayList<>(addons));
            t.setSchemaName(schemaName);
            return t;
        }
    }

    @PutMapping("/{id}")
    public Tenant update(@PathVariable UUID id, @RequestBody Tenant patch) {
        Tenant t = find(id);
        if (patch.getAgencyName() != null) t.setAgencyName(patch.getAgencyName());
        if (patch.getLegalName() != null) t.setLegalName(patch.getLegalName());
        if (patch.getRfc() != null) t.setRfc(patch.getRfc());
        if (patch.getOwner() != null) t.setOwner(patch.getOwner());
        if (patch.getEmail() != null) t.setEmail(patch.getEmail());
        if (patch.getPhone() != null) t.setPhone(patch.getPhone());
        return repo.save(t);
    }

    @PostMapping("/{id}/provision")
    public Tenant provision(@PathVariable UUID id, @RequestBody(required = false) Map<String, String> body) {
        Tenant t = find(id);
        if (body != null && body.get("customDomain") != null) {
            t.setCustomDomain(body.get("customDomain"));
            t.setCnameOk(true);
        }
        t.setStatus(TenantStatus.pending);
        return repo.save(t);
    }

    @PostMapping("/{id}/validate-payment")
    public Tenant validatePayment(@PathVariable UUID id, @RequestBody(required = false) Map<String, Object> body) {
        Tenant t = find(id);
        t.setPaid(true);
        t.setStatus(TenantStatus.active);
        if (body != null) {
            Object amount = body.get("amount");
            if (amount instanceof Number n) t.setLastPaymentAmount(n.doubleValue());
            Object spei = body.get("spei");
            if (spei != null && !String.valueOf(spei).isBlank()) t.setLastPaymentSpei(String.valueOf(spei));
            else t.setLastPaymentSpei(String.valueOf((int) (10000 + Math.random() * 89999)));
            t.setLastPaymentDate(Instant.now());
        }
        return repo.save(t);
    }

    @PutMapping("/{id}/status")
    public Tenant setStatus(@PathVariable UUID id, @RequestBody Map<String, Object> body) {
        Tenant t = find(id);
        Object active = body.get("active");
        Object status = body.get("status");
        if (active != null) {
            t.setStatus(Boolean.TRUE.equals(active) ? TenantStatus.active : TenantStatus.suspended);
        } else if (status != null) {
            String s = String.valueOf(status);
            if ("paused".equalsIgnoreCase(s)) s = "suspended";
            try {
                t.setStatus(TenantStatus.valueOf(s));
            } catch (IllegalArgumentException e) {
                throw ApiException.badRequest("Estado inválido: " + s);
            }
        }
        return repo.save(t);
    }

    @PutMapping("/{id}/plan")
    public Tenant setPlan(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        Tenant t = find(id);
        try {
            t.setPlan(Plan.valueOf(body.get("plan")));
        } catch (Exception e) {
            throw ApiException.badRequest("Plan inválido: " + body.get("plan"));
        }
        return repo.save(t);
    }

    @PutMapping("/{id}/addons")
    public Tenant toggleAddon(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        Tenant t = find(id);
        String addon = body.get("addonId");
        if (addon == null || addon.isBlank()) throw ApiException.badRequest("addonId requerido");
        if (t.getAddons() == null) t.setAddons(new java.util.ArrayList<>());
        if (t.getAddons().contains(addon)) t.getAddons().remove(addon);
        else t.getAddons().add(addon);
        return repo.save(t);
    }

    @PutMapping("/{id}/brand")
    public Tenant setBrand(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        Tenant t = find(id);
        if (body.containsKey("agencyName")) {
            String name = body.get("agencyName");
            if (name == null || name.isBlank()) throw ApiException.badRequest("El nombre comercial es obligatorio");
            t.setAgencyName(name.trim());
        }
        if (body.containsKey("tagline")) t.setTagline(body.get("tagline"));
        if (body.containsKey("logoUrl")) t.setLogoUrl(body.get("logoUrl"));
        if (body.containsKey("phone")) t.setPhone(body.get("phone"));
        if (body.containsKey("whatsapp")) t.setWhatsapp(body.get("whatsapp"));
        if (body.containsKey("address")) t.setAddress(body.get("address"));
        if (body.containsKey("brandColor")) t.setBrandColor(body.get("brandColor"));
        return repo.save(t);
    }

    @PutMapping("/{id}/domain")
    public Tenant setDomain(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        Tenant t = find(id);
        String domain = body.get("customDomain");
        t.setCustomDomain(domain);
        t.setCnameOk(domain != null && !domain.isBlank());
        return repo.save(t);
    }

    private Tenant find(UUID id) {
        return repo.findById(id).orElseThrow(() -> ApiException.notFound("Tenant no encontrado"));
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) return null;
        return email.trim().toLowerCase();
    }

    private String generateTenantCode() {
        int num = (int) (1000 + Math.random() * 9000);
        return "#TEN-GEN-" + num;
    }
}
