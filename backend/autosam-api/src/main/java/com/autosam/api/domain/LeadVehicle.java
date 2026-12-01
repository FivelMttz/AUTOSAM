package com.autosam.api.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "lead_vehicles")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class LeadVehicle {
    @Id
    @GeneratedValue
    private UUID id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lead_id", nullable = false)
    private Lead lead;

    @Column(nullable = false)
    private UUID vehicleId;

    /** Nombre compuesto p.ej. "2019 Toyota Corolla" (lo consume el front). */
    private String name;
}
