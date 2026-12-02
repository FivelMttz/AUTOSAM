package com.autosam.api.domain;

/**
 * Roles del sistema.
 *
 * <p>Evolución ADITIVA (Fase 1 · Módulo 1.2): se agregan {@link #ADMIN} y
 * {@link #VENDEDOR} para el control de acceso por roles del Core System, sin
 * eliminar los valores históricos {@link #superadmin} y {@link #tenant}. De esta
 * forma los JWT ya emitidos, la sesión del frontend y el DataSeeder siguen
 * funcionando sin romper contratos.</p>
 *
 * <ul>
 *   <li>{@code superadmin}: dueño de la plataforma (consola /master).</li>
 *   <li>{@code ADMIN}: administrador de una agencia/tenant. Gestiona usuarios,
 *       y puede eliminar vehículos y leads.</li>
 *   <li>{@code VENDEDOR}: vendedor de piso. Crea/actualiza inventario y registra
 *       visitas/leads, pero no puede eliminar ni gestionar usuarios.</li>
 *   <li>{@code tenant}: rol histórico equivalente a ADMIN (compatibilidad).</li>
 * </ul>
 */
public enum Role {
    superadmin,
    ADMIN,
    VENDEDOR,
    tenant;

    /** ¿Es un rol interno de un tenant (ADMIN o el histórico tenant)? */
    public boolean isTenantAdmin() {
        return this == ADMIN || this == tenant;
    }

    /** ¿Pertenece a un tenant (cualquier rol operativo dentro de una agencia)? */
    public boolean isTenantStaff() {
        return this == ADMIN || this == VENDEDOR || this == tenant;
    }
}
