package com.autosam.api.controller;

import com.autosam.api.common.ApiException;
import com.autosam.api.domain.*;
import com.autosam.api.repository.TenantRepository;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/tenants")
public class TenantController {

    private final TenantRepository repo;

    public TenantController(TenantRepository repo) {
        this.repo = repo;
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

    @PostMapping
    public Tenant create(@RequestBody Tenant tenant) {
        if (tenant.getSubdomain() != null && repo.existsBySubdomain(tenant.getSubdomain())) {
            throw ApiException.badRequest("Ese subdominio ya está en uso");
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
        return repo.save(tenant);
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

    private String generateTenantCode() {
        int num = (int) (1000 + Math.random() * 9000);
        return "#TEN-GEN-" + num;
    }
}
