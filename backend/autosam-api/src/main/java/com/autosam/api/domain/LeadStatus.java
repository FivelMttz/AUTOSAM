package com.autosam.api.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/** Estatus del lead con los strings EXACTOS que usa el frontend. */
public enum LeadStatus {
    Nuevo("Nuevo"),
    EnSeguimiento("En Seguimiento"),
    Cotizado("Cotizado"),
    VentaCerrada("Venta Cerrada"),
    NoInteresado("No Interesado");

    private final String label;
    LeadStatus(String label) { this.label = label; }

    @JsonValue
    public String getLabel() { return label; }

    @JsonCreator
    public static LeadStatus from(String value) {
        if (value == null) return null;
        for (LeadStatus s : values()) {
            if (s.label.equalsIgnoreCase(value) || s.name().equalsIgnoreCase(value)) return s;
        }
        throw new IllegalArgumentException("Estatus de lead inválido: " + value);
    }
}
