package com.autosam.api.controller;

import com.autosam.api.common.ApiException;
import com.autosam.api.domain.Role;
import com.autosam.api.domain.User;
import com.autosam.api.repository.TenantRepository;
import com.autosam.api.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Gestión de CREDENCIALES de acceso de un tenant (solo SUPERADMIN).
 * ------------------------------------------------------------
 * Nunca devuelve el hash de la contraseña. El superadmin puede:
 *  - ver los usuarios del tenant (email, nombre, rol)
 *  - crear un usuario con acceso (email + contraseña)
 *  - editar email / nombre y RESETEAR la contraseña
 *
 * Si no hay usuario, se puede crear uno para habilitar el acceso
 * del cliente a su panel (/admin).
 */
@RestController
@RequestMapping("/tenants/{tenantId}/users")
public class TenantUserController {

    private final UserRepository users;
    private final TenantRepository tenants;
    private final PasswordEncoder encoder;

    public TenantUserController(UserRepository users, TenantRepository tenants, PasswordEncoder encoder) {
        this.users = users;
        this.tenants = tenants;
        this.encoder = encoder;
    }

    public record UserView(UUID id, String email, String name, String role, UUID tenantId) {
        static UserView of(User u) {
            return new UserView(u.getId(), u.getEmail(), u.getName(), u.getRole().name(), u.getTenantId());
        }
    }

    public record UserUpsert(String email, String name, String password) {}

    @GetMapping
    public List<UserView> list(@PathVariable UUID tenantId) {
        assertTenant(tenantId);
        return users.findAll().stream()
                .filter(u -> tenantId.equals(u.getTenantId()) && u.getRole() == Role.tenant)
                .map(UserView::of)
                .toList();
    }

    @PostMapping
    public UserView create(@PathVariable UUID tenantId, @RequestBody UserUpsert req) {
        assertTenant(tenantId);
        String email = normalizeEmail(req.email());
        if (email == null) throw ApiException.badRequest("El email es obligatorio");
        if (req.password() == null || req.password().length() < 6) {
            throw ApiException.badRequest("La contraseña debe tener al menos 6 caracteres");
        }
        if (users.existsByEmail(email)) throw ApiException.badRequest("Ese email ya está en uso");
        User u = User.builder()
                .email(email)
                .name(req.name() != null && !req.name().isBlank() ? req.name().trim() : email)
                .passwordHash(encoder.encode(req.password()))
                .role(Role.tenant)
                .tenantId(tenantId)
                .identityVerified(true)
                .build();
        return UserView.of(users.save(u));
    }

    @PutMapping("/{userId}")
    public UserView update(@PathVariable UUID tenantId, @PathVariable UUID userId, @RequestBody UserUpsert req) {
        assertTenant(tenantId);
        User u = users.findById(userId)
                .orElseThrow(() -> ApiException.notFound("Usuario no encontrado"));
        if (!tenantId.equals(u.getTenantId()) || u.getRole() != Role.tenant) {
            throw ApiException.forbidden("El usuario no pertenece a este tenant");
        }
        String email = normalizeEmail(req.email());
        if (email != null && !email.equals(u.getEmail())) {
            if (users.existsByEmail(email)) throw ApiException.badRequest("Ese email ya está en uso");
            u.setEmail(email);
        }
        if (req.name() != null && !req.name().isBlank()) u.setName(req.name().trim());
        // Si envían contraseña (no vacía), se resetea.
        if (req.password() != null && !req.password().isBlank()) {
            if (req.password().length() < 6) {
                throw ApiException.badRequest("La contraseña debe tener al menos 6 caracteres");
            }
            u.setPasswordHash(encoder.encode(req.password()));
        }
        return UserView.of(users.save(u));
    }

    @DeleteMapping("/{userId}")
    public Map<String, Object> delete(@PathVariable UUID tenantId, @PathVariable UUID userId) {
        assertTenant(tenantId);
        User u = users.findById(userId)
                .orElseThrow(() -> ApiException.notFound("Usuario no encontrado"));
        if (!tenantId.equals(u.getTenantId()) || u.getRole() != Role.tenant) {
            throw ApiException.forbidden("El usuario no pertenece a este tenant");
        }
        users.delete(u);
        return Map.of("ok", true);
    }

    private void assertTenant(UUID tenantId) {
        tenants.findById(tenantId).orElseThrow(() -> ApiException.notFound("Tenant no encontrado"));
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) return null;
        return email.trim().toLowerCase();
    }
}
