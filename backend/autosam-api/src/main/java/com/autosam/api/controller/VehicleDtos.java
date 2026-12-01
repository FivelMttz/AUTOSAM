package com.autosam.api.controller;

import com.autosam.api.domain.Vehicle;
import com.autosam.api.domain.VehicleStatus;
import com.autosam.api.domain.VehicleType;

import java.util.List;

public class VehicleDtos {
    public record VehicleRequest(
            String brand, String model, Integer year, Double price, String currency,
            VehicleType type, String fuelType, String transmission, Integer km,
            String color, String vin, String description, List<String> images,
            VehicleStatus status, String operationalStatus, Boolean featured) {}

    public static Vehicle toEntity(VehicleRequest r) {
        Vehicle v = new Vehicle();
        v.setBrand(r.brand());
        v.setModel(r.model());
        v.setYear(r.year());
        v.setPrice(r.price());
        if (r.currency() != null) v.setCurrency(r.currency());
        if (r.type() != null) v.setType(r.type());
        v.setFuelType(r.fuelType());
        v.setTransmission(r.transmission());
        v.setKm(r.km());
        v.setColor(r.color());
        v.setVin(r.vin());
        v.setDescription(r.description());
        if (r.images() != null) v.setImages(r.images());
        if (r.status() != null) v.setStatus(r.status());
        v.setOperationalStatus(r.operationalStatus());
        if (r.featured() != null) v.setFeatured(r.featured());
        return v;
    }
}
