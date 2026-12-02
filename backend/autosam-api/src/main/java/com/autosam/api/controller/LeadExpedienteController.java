package com.autosam.api.controller;

import com.autosam.api.domain.Lead;
import com.autosam.api.domain.LeadVisit;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Endpoints NUEVOS del expediente único y línea de tiempo del cliente
 * (Fase 1 · Módulo 3.2). No alteran el contrato de {@code /leads}.
 *
 * <ul>
 *   <li>{@code GET /leads/{id}/timeline}: historial cronológico de visitas.</li>
 *   <li>{@code GET /leads/{id}/expediente}: lead + visitas + total.</li>
 *   <li>{@code GET /leads/expediente/by-phone/{phone}}: busca el expediente por teléfono.</li>
 * </ul>
 */
@RestController
@RequestMapping("/leads")
public class LeadExpedienteController {

    private final LeadService service;

    public LeadExpedienteController(LeadService service) {
        this.service = service;
    }

    /** Historial cronológico de visitas del expediente. */
    @GetMapping("/{id}/timeline")
    public List<LeadVisit> timeline(@PathVariable UUID id) {
        return service.timeline(id);
    }

    /** Expediente completo: lead + visitas + total. */
    @GetMapping("/{id}/expediente")
    public LeadDtos.ExpedienteView expediente(@PathVariable UUID id) {
        return service.expediente(id);
    }

    /** Busca el expediente por teléfono (últimos 10 dígitos). 404 si no existe. */
    @GetMapping("/expediente/by-phone/{phone}")
    public Map<String, Object> byPhone(@PathVariable String phone) {
        Lead lead = service.expedienteByPhone(phone);
        if (lead == null) {
            return Map.of("found", false);
        }
        return Map.of("found", true, "lead", lead);
    }
}
