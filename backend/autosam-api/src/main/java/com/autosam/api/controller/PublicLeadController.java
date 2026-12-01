package com.autosam.api.controller;

import com.autosam.api.common.ApiException;
import com.autosam.api.domain.Lead;
import com.autosam.api.security.RateLimiter;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Formulario PUBLICO "quiero informes".
 * Endpoint separado del autenticado y protegido contra saturacion:
 *  1) Rate limit por IP (ventana deslizante).
 *  2) Honeypot ("website") — los bots lo llenan, los humanos no.
 *  3) Time-trap — rechaza envios casi instantaneos tras abrir el formulario.
 *  4) Validacion + asignacion al tenant dueno del vehiculo + notificacion.
 */
@RestController
@RequestMapping("/public")
public class PublicLeadController {

    private final LeadService leadService;
    private final RateLimiter rateLimiter;

    @Value("${app.public-leads.rate-limit.max:5}")
    private int maxPerWindow;
    @Value("${app.public-leads.rate-limit.window-seconds:600}")
    private long windowSeconds;
    @Value("${app.public-leads.min-form-seconds:3}")
    private long minFormSeconds;

    public PublicLeadController(LeadService leadService, RateLimiter rateLimiter) {
        this.leadService = leadService;
        this.rateLimiter = rateLimiter;
    }

    @PostMapping("/leads")
    public Map<String, Object> create(@RequestBody PublicLeadDtos.PublicLeadRequest req,
                                      HttpServletRequest http) {
        String ip = clientIp(http);
        long windowMs = windowSeconds * 1000;

        // 1) Rate limit por IP
        if (!rateLimiter.tryAcquire("public-lead:" + ip, (int) maxPerWindow, windowMs)) {
            long retry = rateLimiter.retryAfterSeconds("public-lead:" + ip, windowMs);
            throw ApiException.tooManyRequests(
                    "Demasiadas solicitudes. Intenta de nuevo en " + retry + " s.");
        }

        // 2) Honeypot: si el campo oculto viene lleno, es un bot -> respuesta "ok" silenciosa
        if (req.website() != null && !req.website().isBlank()) {
            return Map.of("ok", true); // no se guarda nada
        }

        // 3) Time-trap: envio demasiado rapido tras abrir el formulario
        if (req.formOpenedAt() != null) {
            long elapsedMs = System.currentTimeMillis() - req.formOpenedAt();
            if (elapsedMs < minFormSeconds * 1000) {
                throw ApiException.badRequest("El formulario se envio demasiado rapido. Intenta de nuevo.");
            }
        }

        // 4) Delegar creacion (valida + asigna tenant + notifica)
        LeadDtos.LeadRequest inner = new LeadDtos.LeadRequest(
                req.name(), req.phone(), req.email(),
                com.autosam.api.domain.LeadOrigin.redes,
                "Formulario web",
                req.vehicles(),
                req.notes(),
                null);
        leadService.createPublic(inner);

        // Respuesta minima (no exponemos datos internos al publico)
        return Map.of("ok", true, "message", "Gracias, un asesor te contactara pronto.");
    }

    private String clientIp(HttpServletRequest http) {
        String xff = http.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            return xff.split(",")[0].trim(); // primer salto = cliente real (detras de proxy)
        }
        return http.getRemoteAddr();
    }
}
