package com.autosam.api.security;

import com.autosam.api.domain.Role;
import com.autosam.api.domain.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Verifica el control de acceso por roles de la Fase 1 (Módulo 1.2).
 *
 * <p>Reglas:</p>
 * <ul>
 *   <li>VENDEDOR: puede actualizar inventario (PATCH/PUT) y registrar leads,
 *       pero NO puede eliminar (DELETE).</li>
 *   <li>ADMIN (y el histórico TENANT): puede eliminar.</li>
 *   <li>Sin token: 401/403 en endpoints protegidos.</li>
 * </ul>
 *
 * <p>Se construyen los JWT directamente con {@link JwtService} para no depender
 * del DataSeeder y para probar exactamente el mapeo rol -> autoridad.</p>
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:roles_test;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.flyway.enabled=false",
        "app.seed.enabled=false"
})
class RoleAccessControlTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    private final UUID tenantId = UUID.randomUUID();

    private String tokenFor(Role role) {
        User u = User.builder()
                .id(UUID.randomUUID())
                .email(role.name().toLowerCase() + "@test.local")
                .name("Test " + role.name())
                .passwordHash("x")
                .role(role)
                .tenantId(role == Role.superadmin ? null : tenantId)
                .identityVerified(true)
                .build();
        return "Bearer " + jwtService.generate(u);
    }

    @Test
    void vendedorPuedeActualizarInventarioPeroNoEliminar() throws Exception {
        // PATCH de estatus: permitido para VENDEDOR (cae en el service y devuelve 404,
        // pero NO 403 -> la autorización lo dejó pasar).
        mockMvc.perform(patch("/vehicles/{id}/status", UUID.randomUUID())
                        .header("Authorization", tokenFor(Role.VENDEDOR))
                        .contentType("application/json")
                        .content("{\"status\":\"Reservado\"}"))
                .andExpect(status().isNotFound());

        // DELETE de vehículo: prohibido para VENDEDOR -> 403.
        mockMvc.perform(delete("/vehicles/{id}", UUID.randomUUID())
                        .header("Authorization", tokenFor(Role.VENDEDOR)))
                .andExpect(status().isForbidden());

        // DELETE de lead: prohibido para VENDEDOR -> 403.
        mockMvc.perform(delete("/leads/{id}", UUID.randomUUID())
                        .header("Authorization", tokenFor(Role.VENDEDOR)))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminPuedeEliminar() throws Exception {
        // DELETE de vehículo inexistente: ADMIN pasa la autorización -> 404 (no 403).
        mockMvc.perform(delete("/vehicles/{id}", UUID.randomUUID())
                        .header("Authorization", tokenFor(Role.ADMIN)))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/leads/{id}", UUID.randomUUID())
                        .header("Authorization", tokenFor(Role.ADMIN)))
                .andExpect(status().isNotFound());
    }

    @Test
    void rolTenantHistoricoConservaAccesoAdmin() throws Exception {
        // Compatibilidad: el rol histórico "tenant" sigue pudiendo eliminar (404, no 403).
        mockMvc.perform(delete("/vehicles/{id}", UUID.randomUUID())
                        .header("Authorization", tokenFor(Role.tenant)))
                .andExpect(status().isNotFound());
    }

    @Test
    void sinTokenNoPuedeEliminar() throws Exception {
        mockMvc.perform(delete("/vehicles/{id}", UUID.randomUUID()))
                .andExpect(status().isForbidden());
    }
}
