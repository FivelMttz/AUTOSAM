package com.autosam.api.security;

import java.util.UUID;

/**
 * Principal autenticado extraído del JWT.
 *
 * <p>Mantiene la firma original del record ({@code id,email,name,role,tenantId})
 * para no romper {@code JwtAuthFilter} ni {@code CurrentUser}. Agrega helpers de
 * rol para el control de acceso de la Fase 1 (Módulo 1.2).</p>
 */
public record AuthUser(UUID id, String email, String name, String role, UUID tenantId) {

    public boolean isSuperAdmin() { return "superadmin".equalsIgnoreCase(role); }

    /** ADMIN o el histórico "tenant". */
    public boolean isTenantAdmin() {
        return "ADMIN".equalsIgnoreCase(role) || "tenant".equalsIgnoreCase(role);
    }

    /** ADMIN, VENDEDOR o tenant: cualquier operador dentro de una agencia. */
    public boolean isTenantStaff() {
        return isTenantAdmin() || "VENDEDOR".equalsIgnoreCase(role);
    }

    /** Superadmin o administrador de agencia. */
    public boolean isAdmin() {
        return isSuperAdmin() || isTenantAdmin();
    }

    /** Rol normalizado en mayúsculas tal como lo usa Spring Security (ROLE_*). */
    public String normalizedRole() {
        return role == null ? "" : role.toUpperCase();
    }
}
