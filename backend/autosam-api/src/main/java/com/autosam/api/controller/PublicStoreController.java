package com.autosam.api.controller;

import com.autosam.api.common.ApiException;
import com.autosam.api.domain.Tenant;
import com.autosam.api.domain.Vehicle;
import com.autosam.api.domain.VehicleStatus;
import com.autosam.api.repository.TenantRepository;
import com.autosam.api.repository.VehicleRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * API pública para las tiendas de cada tenant (por subdominio o slug).
 * No requiere autenticación y solo expone datos de marca + vehículos
 * disponibles (nunca información sensible del tenant).
 */
@RestController
@RequestMapping("/public")
public class PublicStoreController {

    private final TenantRepository tenants;
    private final VehicleRepository vehicles;

    public PublicStoreController(TenantRepository tenants, VehicleRepository vehicles) {
        this.tenants = tenants;
        this.vehicles = vehicles;
    }

    /** Marca pública de un tenant por su subdominio/slug. */
    @GetMapping("/store/{slug}")
    public Map<String, Object> store(@PathVariable String slug) {
        Tenant t = tenants.findBySubdomain(slug)
                .orElseThrow(() -> ApiException.notFound("Tienda no encontrada"));
        // GL-9: solo cuentas con pago validado publican su catálogo.
        // Sin pago: la tienda muestra la marca pero sin vehículos.
        List<Vehicle> list = t.isPaid()
                ? vehicles.findByTenantId(t.getId()).stream()
                        .filter(v -> v.getStatus() != VehicleStatus.Vendido)
                        .toList()
                : List.of();
        return Map.of(
                "tenant", publicBrand(t),
                "vehicles", list
        );
    }

    /** Solo la marca pública (para pintar el encabezado antes de los autos). */
    @GetMapping("/store/{slug}/brand")
    public Map<String, Object> brand(@PathVariable String slug) {
        Tenant t = tenants.findBySubdomain(slug)
                .orElseThrow(() -> ApiException.notFound("Tienda no encontrada"));
        return publicBrand(t);
    }

    private Map<String, Object> publicBrand(Tenant t) {
        Map<String, Object> m = new java.util.HashMap<>();
        m.put("id", t.getId());
        m.put("agencyName", t.getAgencyName());
        m.put("tagline", t.getTagline());
        m.put("logoUrl", t.getLogoUrl());
        m.put("phone", t.getPhone());
        m.put("whatsapp", t.getWhatsapp());
        m.put("address", t.getAddress());
        m.put("brandColor", t.getBrandColor());
        m.put("subdomain", t.getSubdomain());
        m.put("baseDomain", t.getBaseDomain());
        m.put("customDomain", t.getCustomDomain());
        return m;
    }
}
