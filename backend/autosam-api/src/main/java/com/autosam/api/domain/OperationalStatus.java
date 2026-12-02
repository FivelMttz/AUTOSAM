package com.autosam.api.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/**
 * Estatus operativo del vehículo (Fase 1 · Módulo 2.2).
 *
 * <p>Los 5 estados son mutuamente excluyentes:</p>
 * <ul>
 *   <li>{@code EN_GARAGE}: En el Garage</li>
 *   <li>{@code EN_NEGOCIO}: En el negocio</li>
 *   <li>{@code ASIGNADO}: Asignado</li>
 *   <li>{@code EN_TALLER}: En el taller</li>
 *   <li>{@code VENDIDO}: Vendido</li>
 * </ul>
 *
 * <p>Para preservar el contrato con el frontend existente (que guarda/lee
 * {@code operationalStatus} con las claves {@code garage|negocio|asignado|taller|vendido}),
 * la serialización JSON ({@link #toJson()}) emite esa clave histórica, mientras
 * que la etiqueta legible se expone vía {@link #getLabel()}. {@link #from(String)}
 * acepta la clave, la etiqueta o el nombre del enum.</p>
 */
public enum OperationalStatus {
    EN_GARAGE("En el Garage", "garage"),
    EN_NEGOCIO("En el negocio", "negocio"),
    ASIGNADO("Asignado", "asignado"),
    EN_TALLER("En el taller", "taller"),
    VENDIDO("Vendido", "vendido");

    private final String label;
    private final String legacyKey;

    OperationalStatus(String label, String legacyKey) {
        this.label = label;
        this.legacyKey = legacyKey;
    }

    /** Etiqueta legible (p.ej. "En el taller"). */
    public String getLabel() { return label; }

    /** Clave histórica que consume el frontend (p.ej. "taller"). */
    public String getLegacyKey() { return legacyKey; }

    /** Valor serializado a JSON: se usa la clave histórica por compatibilidad. */
    @JsonValue
    public String toJson() { return legacyKey; }

    /** ¿Este estado corresponde a una unidad todavía activa (no vendida)? */
    public boolean isActive() { return this != VENDIDO; }

    /**
     * Equivalencia con el estatus comercial ({@link VehicleStatus}).
     * Mantiene coherencia entre ambos campos (Módulo 2.2).
     */
    public VehicleStatus toCommercialStatus() {
        return switch (this) {
            case VENDIDO -> VehicleStatus.Vendido;
            case ASIGNADO -> VehicleStatus.Reservado;
            default -> VehicleStatus.Disponible;
        };
    }

    /** Deriva un estatus operativo a partir del estatus comercial (fallback). */
    public static OperationalStatus fromCommercial(VehicleStatus status) {
        if (status == null) return EN_GARAGE;
        return switch (status) {
            case Vendido -> VENDIDO;
            case Reservado -> ASIGNADO;
            default -> EN_NEGOCIO;
        };
    }

    @JsonCreator
    public static OperationalStatus from(String value) {
        if (value == null || value.isBlank()) return null;
        String v = value.trim();
        for (OperationalStatus s : values()) {
            if (s.label.equalsIgnoreCase(v)
                    || s.name().equalsIgnoreCase(v)
                    || s.legacyKey.equalsIgnoreCase(v)) {
                return s;
            }
        }
        throw new IllegalArgumentException("Estatus operativo inválido: " + value);
    }
}

