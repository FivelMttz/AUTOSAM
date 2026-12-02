package com.autosam.api.domain;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "leads")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Lead {
    @Id
    @GeneratedValue
    private UUID id;

    private UUID tenantId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, length = 20)
    private String phone;

    private String email;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LeadOrigin origin;

    private String originChannel;

    /** Teléfono normalizado a 10 dígitos para deduplicación / expediente único (Módulo 3.2). */
    @Column(name = "normalized_phone", length = 10)
    private String normalizedPhone;

    /** Vendedor asignado al expediente (Módulo 3.2). */
    @Column(name = "assigned_seller_id")
    private UUID assignedSellerId;
    @Column(length = 2000)
    private String notes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private LeadStatus status = LeadStatus.Nuevo;

    /** RF-03: uno o varios vehículos de interés. */
    @OneToMany(mappedBy = "lead", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Builder.Default
    private List<LeadVehicle> vehicles = new ArrayList<>();

    @Column(nullable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}

