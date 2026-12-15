package com.autosam.api.tenants;

import com.autosam.api.common.ApiException;
import com.autosam.api.controller.VehicleDtos;
import com.autosam.api.controller.VehicleService;
import com.autosam.api.domain.*;
import com.autosam.api.repository.*;
import com.autosam.api.security.AuthUser;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * GL-9: solo las cuentas con PAGO VALIDADO pueden usar la plataforma.
 *  - Cuenta nueva sin pago: no puede cargar vehículos (403) y su tienda no publica catálogo.
 *  - Tras validar el pago: puede cargar inventario y su tienda muestra los vehículos.
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:unpaid_limit;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.flyway.enabled=false",
        "app.seed.enabled=false",
        "app.storage.path=./target/test-uploads"
})
class UnpaidTenantLimitsTest {

    @Autowired VehicleService vehicleService;
    @Autowired TenantRepository tenants;
    @Autowired VehicleRepository vehicles;
    @Autowired UserRepository users;
    @Autowired MockMvc mockMvc;

    private UUID tenantId;
    private String slug;

    @BeforeEach
    void setUp() {
        vehicles.deleteAll();
        tenants.deleteAll();
        users.deleteAll();

        slug = "nueva-" + UUID.randomUUID().toString().substring(0, 8);
        Tenant t = tenants.save(Tenant.builder()
                .tenantCode("new-" + UUID.randomUUID())
                .agencyName("Agencia Nueva")
                .email(slug + "@test.local")
                .subdomain(slug)
                .plan(Plan.base)
                .status(TenantStatus.provisioning)
                .paid(false) // cuenta nueva sin pago
                .build());
        tenantId = t.getId();

        User admin = users.save(User.builder()
                .email("admin-" + slug + "@test.local")
                .passwordHash("x")
                .name("Admin Nuevo")
                .role(Role.ADMIN)
                .tenantId(tenantId)
                .identityVerified(true)
                .build());
        var principal = new AuthUser(admin.getId(), admin.getEmail(), admin.getName(), "ADMIN", tenantId);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(principal, null,
                        List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private Vehicle newVehicle() {
        VehicleDtos.VehicleRequest req = new VehicleDtos.VehicleRequest(
                "Toyota", "Corolla", 2020, 250000.0, "MXN", VehicleType.auto,
                "Gasolina", "Manual", 50000, "Blanco", null, null, null,
                VehicleStatus.Disponible, null, false);
        return vehicleService.create(req);
    }

    @Test
    void cuentaSinPagoNoPuedeCargarInventarioNiPublicarCatalogo() throws Exception {
        // Crear vehículo -> bloqueado con 403.
        ApiException ex = assertThrows(ApiException.class, this::newVehicle);
        assertTrue(ex.getMessage().toLowerCase().contains("pago"),
                "El mensaje debe indicar que falta validar el pago: " + ex.getMessage());

        // La tienda pública no muestra vehículos.
        mockMvc.perform(get("/public/store/" + slug))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.vehicles.length()").value(0));
    }

    @Test
    void trasValidarPagoPuedeCargarYPublicar() throws Exception {
        // Simula validación de pago.
        Tenant t = tenants.findById(tenantId).orElseThrow();
        t.setPaid(true);
        t.setStatus(TenantStatus.active);
        tenants.save(t);

        newVehicle();
        newVehicle();
        assertEquals(2, vehicles.countByTenantIdAndStatusNot(tenantId, VehicleStatus.Vendido));

        mockMvc.perform(get("/public/store/" + slug))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.vehicles.length()").value(2));
    }
}
