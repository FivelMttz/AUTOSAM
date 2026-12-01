package com.autosam.api.security;

import java.util.UUID;

public record AuthUser(UUID id, String email, String name, String role, UUID tenantId) {
    public boolean isSuperAdmin() { return "superadmin".equalsIgnoreCase(role); }
}
