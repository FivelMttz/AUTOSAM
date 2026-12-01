package com.autosam.api.controller;

import com.autosam.api.domain.LeadOrigin;
import com.autosam.api.domain.LeadStatus;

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
}
