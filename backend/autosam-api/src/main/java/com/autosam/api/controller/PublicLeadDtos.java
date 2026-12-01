package com.autosam.api.controller;

import java.util.List;

public class PublicLeadDtos {

    /**
     * Petición del formulario público "quiero informes".
     * <p>Campos anti-spam:
     * <ul>
     *   <li>{@code website} — honeypot: los humanos no lo ven; si viene con valor es un bot.</li>
     *   <li>{@code formOpenedAt} — epoch ms de cuando se abrió el formulario; envíos demasiado
     *       rápidos (&lt; umbral) se rechazan.</li>
     * </ul>
     */
    public record PublicLeadRequest(
            String name,
            String phone,
            String email,
            List<LeadDtos.VehicleRef> vehicles,
            String notes,
            // anti-spam
            String website,
            Long formOpenedAt) {}
}
