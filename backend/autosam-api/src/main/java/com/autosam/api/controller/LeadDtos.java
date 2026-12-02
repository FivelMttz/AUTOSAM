package com.autosam.api.controller;

import com.autosam.api.domain.Lead;
import com.autosam.api.domain.LeadOrigin;
import com.autosam.api.domain.LeadStatus;
import com.autosam.api.domain.LeadVisit;

import java.util.List;

public class LeadDtos {
    public record VehicleRef(String id, String name) {}

    public record LeadRequest(
            String name,
            String phone,
            String email,
            LeadOrigin origin,
            String originChannel,
            List<VehicleRef> vehicles,
            String notes,
            LeadStatus status) {}

    /** Vista del expediente único (Módulo 3.2): lead + historial de visitas. */
    public record ExpedienteView(Lead lead, List<LeadVisit> visits, long totalVisits) {}
}
