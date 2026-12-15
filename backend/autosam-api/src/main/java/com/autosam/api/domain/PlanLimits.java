package com.autosam.api.domain;

/**
 * Límites de negocio por plan (Fase 1 · Módulo 2.1).
 *
 * <p>El Plan Base ({@code base}) permite como máximo:</p>
 * <ul>
 *   <li>25 vehículos activos por cuenta (tenant).</li>
 *   <li>3 fotografías por vehículo.</li>
 * </ul>
 *
 * <p>Los planes {@code pro} y {@code enterprise} no tienen esos topes duros.</p>
 */
public final class PlanLimits {

    public static final int BASE_MAX_ACTIVE_VEHICLES = 25;
    public static final int BASE_MAX_PHOTOS_PER_VEHICLE = 3;

    /** GL-9: mensaje de bloqueo para cuentas sin pago validado (RF-01.4). */
    public static final String UNPAID_BLOCKED_MESSAGE =
            "Tu cuenta aún no tiene el pago validado. Valida tu pago para usar la plataforma "
            + "(cargar inventario y publicar tu tienda).";

    private PlanLimits() {}

    public static int maxActiveVehicles(Plan plan) {
        return plan == Plan.base ? BASE_MAX_ACTIVE_VEHICLES : Integer.MAX_VALUE;
    }

    public static int maxPhotosPerVehicle(Plan plan) {
        return plan == Plan.base ? BASE_MAX_PHOTOS_PER_VEHICLE : Integer.MAX_VALUE;
    }
}
