package com.autosam.api.domain;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "vehicles")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Vehicle {
    @Id
    @GeneratedValue
    private UUID id;

    private UUID tenantId;

    @Column(nullable = false)
    private String brand;
    @Column(nullable = false)
    private String model;

    @Column(name = "model_year")
    @com.fasterxml.jackson.annotation.JsonProperty("year")
    private Integer year;
    private Double price;
    @Builder.Default
    private String currency = "MXN";

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private VehicleType type = VehicleType.auto;

    private String fuelType;
    private String transmission;
    private Integer km;
    private String color;
    private String vin;

    @Column(length = 2000)
    private String description;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "vehicle_images", joinColumns = @JoinColumn(name = "vehicle_id"))
    @Column(name = "url", length = 1000)
    @Builder.Default
    private List<String> images = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private VehicleStatus status = VehicleStatus.Disponible;

    private String operationalStatus;
    @Builder.Default
    private boolean featured = false;

    @Column(nullable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}
