package com.autosam.api.domain;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

/**
 * Fotografía de un vehículo subida por multipart/form-data (Fase 1 · Módulo 2.3).
 *
 * <p>Complementa el campo legado {@code Vehicle.images} ({@code List<String>}):
 * esta entidad guarda metadata (nombre, tipo, tamaño, orden) y la URL pública
 * servida desde el almacenamiento en disco. El DTO de respuesta sigue exponiendo
 * {@code images: string[]} derivado de estas fotos para preservar el contrato.</p>
 */
@Entity
@Table(name = "vehicle_photos")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class VehiclePhoto {

    @Id
    @GeneratedValue
    private UUID id;

    @Column(name = "vehicle_id", nullable = false)
    private UUID vehicleId;

    @Column(nullable = false, length = 1000)
    private String url;

    @Column(name = "file_name")
    private String fileName;

    @Column(name = "content_type", length = 100)
    private String contentType;

    @Column(name = "size_bytes")
    private Long sizeBytes;

    @Column(name = "is_primary", nullable = false)
    @Builder.Default
    private boolean primary = false;

    @Column(name = "sort_order", nullable = false)
    @Builder.Default
    private int sortOrder = 0;

    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}
