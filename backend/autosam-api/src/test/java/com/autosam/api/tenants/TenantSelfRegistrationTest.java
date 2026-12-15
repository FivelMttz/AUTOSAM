package com.autosam.api.tenants;

import com.autosam.api.domain.Role;
import com.autosam.api.domain.User;
import com.autosam.api.repository.TenantRepository;
import com.autosam.api.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import org.springframework.security.crypto.password.PasswordEncoder;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * GL-8: el registro self-service (POST /tenants) crea el tenant Y el usuario
 * dueño (rol ADMIN) ligado a ese tenant, con la contraseña hasheada.
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:tenant_reg_test;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.flyway.enabled=false",
        "app.seed.enabled=false"
})
class TenantSelfRegistrationTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private TenantRepository tenants;
    @Autowired
    private UserRepository users;
    @Autowired
    private PasswordEncoder encoder;

    @Test
    void registroPublicoCreaTenantYUsuarioDuenio() throws Exception {
        String slug = "agencia-" + UUID.randomUUID().toString().substring(0, 8);
        String email = slug + "@test.local";

        String json = """
            {
              "agencyName": "Agencia Prueba",
              "owner": "Juan Dueno",
              "email": "%s",
              "phone": "+52 444 000 0000",
              "password": "secreto123",
              "subdomain": "%s",
              "plan": "base"
            }
            """.formatted(email, slug);

        // Registro público: NO requiere token.
        mockMvc.perform(post("/tenants").contentType("application/json").content(json))
                .andExpect(status().isOk());

        // Se creó el tenant con el subdominio solicitado.
        var tenant = tenants.findBySubdomain(slug).orElseThrow();
        assertNotNull(tenant.getId());

        // Se creó el usuario dueño, rol ADMIN, ligado al tenant.
        User owner = users.findByEmail(email).orElse(null);
        assertNotNull(owner, "Debe existir el usuario dueño");
        assertEquals(Role.ADMIN, owner.getRole());
        assertEquals(tenant.getId(), owner.getTenantId());
        // La contraseña quedó hasheada (no en claro) y verifica correctamente.
        assertTrue(encoder.matches("secreto123", owner.getPasswordHash()));
        assertTrue(!owner.getPasswordHash().equals("secreto123"));
    }

    @Test
    void registroConEmailDuplicadoEsRechazado() throws Exception {
        String slug = "dup-" + UUID.randomUUID().toString().substring(0, 8);
        String email = slug + "@test.local";
        String json = """
            {"agencyName":"Dup","owner":"D","email":"%s","phone":"1","password":"secreto123","subdomain":"%s"}
            """.formatted(email, slug);

        mockMvc.perform(post("/tenants").contentType("application/json").content(json))
                .andExpect(status().isOk());
        // Segundo intento con el mismo email (subdominio distinto) -> 400.
        String json2 = """
            {"agencyName":"Dup","owner":"D","email":"%s","phone":"1","password":"secreto123","subdomain":"%sb"}
            """.formatted(email, slug);
        mockMvc.perform(post("/tenants").contentType("application/json").content(json2))
                .andExpect(status().isBadRequest());
    }

    @Test
    void listarTenantsSigueSiendoSoloSuperadmin() throws Exception {
        // Sin token, GET /tenants (no el POST) sigue protegido -> 403.
        mockMvc.perform(get("/tenants"))
                .andExpect(status().isForbidden());
    }
}

