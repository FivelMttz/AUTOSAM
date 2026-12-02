package com.autosam.api.domain;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

/**
 * Visita registrada de un prospecto (Fase 1 · Módulo 3.1).
 *
 * <p>Cada visita queda asociada a un {@link Lead} (expediente único por teléfono)
 * con fecha/hora automática, vendedor que atendió, origen obligatorio y notas de
 * atención. Permite reconstruir la línea de tiempo cronológica del cliente.</p>
 *
 * <p>La tabla {@code lead_visits} ya fue creada por la migración V2.</p>
 */
@Entity
@Table(name = "lead_visits")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class LeadVisit {

    @Id
    @GeneratedValue
    private UUID id;

    @Column(name = "lead_id", nullable = false)
    private UUID leadId;

    /** Vendedor que atendió la visita (usuario autenticado). */
    @Column(name = "seller_id")
    private UUID sellerId;

    @Column(name = "seller_name")
    private String sellerName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LeadOrigin origin;

    @Column(name = "origin_channel")
    private String originChannel;

    @Column(length = 2000)
    private String notes;

    @Column(name = "visited_at", nullable = false)
    @Builder.Default
    private Instant visitedAt = Instant.now();
}
