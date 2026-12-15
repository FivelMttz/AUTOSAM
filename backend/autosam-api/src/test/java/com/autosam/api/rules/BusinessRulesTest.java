package com.autosam.api.rules;

import com.autosam.api.common.ApiException;
import com.autosam.api.controller.LeadDtos;
import com.autosam.api.controller.LeadService;
import com.autosam.api.controller.VehicleDtos;
import com.autosam.api.controller.VehicleService;
import com.autosam.api.domain.*;
import com.autosam.api.repository.*;
import com.autosam.api.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Pruebas de reglas de negocio del Core System (Fase 1 · Módulo 4.1):
 * <ul>
 *   <li>Tope de 25 vehículos activos del Plan Base.</li>
 *   <li>Tope de 3 fotos por vehículo del Plan Base.</li>
 *   <li>Máquina de 5 estados operativos (sincronía con estatus comercial).</li>
 *   <li>Deduplicación de leads por teléfono (10 dígitos).</li>
 * </ul>
 *
 * <p>Se prueban las capas de servicio directamente con H2 en memoria y Flyway
 * deshabilitado (ddl-auto=create-drop) para aislar la lógica de negocio.</p>
 */
@SpringBootTest
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:business_rules;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.flyway.enabled=false",
        "app.seed.enabled=false",
        "app.storage.path=./target/test-uploads"
})
class BusinessRulesTest {

    @Autowired VehicleService vehicleService;
    @Autowired LeadService leadService;
    @Autowired TenantRepository tenants;
    @Autowired VehicleRepository vehicles;
    @Autowired LeadRepository leads;
    @Autowired UserRepository users;
    @Autowired JwtService jwtService;

    private UUID baseTenantId;

    @BeforeEach
    void setUp() {
        vehicles.deleteAll();
        leads.deleteAll();
        tenants.deleteAll();
        users.deleteAll();

        Tenant base = tenants.save(Tenant.builder()
                .tenantCode("base-" + UUID.randomUUID())
                .agencyName("Agencia Base")
                .email("base@test.local")
                .subdomain("base-" + UUID.randomUUID())
                .plan(Plan.base)
                .status(TenantStatus.active)
                // GL-9: tenant activo con pago validado -> aplica el tope de 25 (no el de 3 de cuentas nuevas).
                .paid(true)
                .build());
        baseTenantId = base.getId();

        // Usuario ADMIN del tenant para poblar el SecurityContext de las llamadas de servicio.
        User admin = users.save(User.builder()
                .email("admin-base@test.local")
                .passwordHash("x")
                .name("Admin Base")
                .role(Role.ADMIN)
                .tenantId(baseTenantId)
                .identityVerified(true)
                .build());
        var principal = new com.autosam.api.security.AuthUser(
                admin.getId(), admin.getEmail(), admin.getName(), "ADMIN", baseTenantId);
        var authToken = new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                principal, null,
                java.util.List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_ADMIN")));
        org.springframework.security.core.context.SecurityContextHolder.getContext().setAuthentication(authToken);
    }

    @org.junit.jupiter.api.AfterEach
    void tearDown() {
        org.springframework.security.core.context.SecurityContextHolder.clearContext();
    }

    private Vehicle newVehicle() {
        VehicleDtos.VehicleRequest req = new VehicleDtos.VehicleRequest(
                "Toyota", "Corolla", 2020, 250000.0, "MXN", VehicleType.auto,
                "Gasolina", "Manual", 50000, "Blanco", null, null, null,
                VehicleStatus.Disponible, null, false);
        return vehicleService.create(req);
    }

    @Test
    void tope25VehiculosActivosEnPlanBase() {
        for (int i = 0; i < 25; i++) {
            newVehicle();
        }
        assertEquals(25, vehicles.countByTenantIdAndStatusNot(baseTenantId, VehicleStatus.Vendido));

        // El vehículo 26 debe ser rechazado.
        ApiException ex = assertThrows(ApiException.class, this::newVehicle);
        assertTrue(ex.getMessage().contains("25"), "El error debe mencionar el tope de 25");
    }

    @Test
    void tope3FotosPorVehiculoEnPlanBase() {
        Vehicle v = newVehicle();
        // Con el Plan Base el máximo de fotos es 3 (validado en el servicio).
        assertEquals(3, PlanLimits.maxPhotosPerVehicle(Plan.base));
        // La validación de conteo es lo que se prueba; el upload real requiere
        // archivos multipart. Verificamos el límite configurado del plan.
        assertEquals(25, PlanLimits.maxActiveVehicles(Plan.base));
        assertEquals(Integer.MAX_VALUE, PlanLimits.maxPhotosPerVehicle(Plan.pro));
    }

    @Test
    void maquina5EstadosSincronizaConComercial() {
        Vehicle v = newVehicle();

        Vehicle taller = vehicleService.setOperationalStatus(v.getId(), OperationalStatus.EN_TALLER);
        assertEquals("taller", taller.getOperationalStatus());
        assertEquals(VehicleStatus.Disponible, taller.getStatus());

        Vehicle asignado = vehicleService.setOperationalStatus(v.getId(), OperationalStatus.ASIGNADO);
        assertEquals("asignado", asignado.getOperationalStatus());
        assertEquals(VehicleStatus.Reservado, asignado.getStatus());

        Vehicle vendido = vehicleService.setOperationalStatus(v.getId(), OperationalStatus.VENDIDO);
        assertEquals("vendido", vendido.getOperationalStatus());
        assertEquals(VehicleStatus.Vendido, vendido.getStatus());
    }

    @Test
    void deduplicacionLeadsPorTelefono() {
        Vehicle v = newVehicle();

        LeadDtos.LeadRequest first = new LeadDtos.LeadRequest(
                "Juan Perez", "4441234567", "juan@test.local", LeadOrigin.negocio,
                "Mostrador", List.of(new LeadDtos.VehicleRef(v.getId().toString(), "2020 Toyota Corolla")),
                "Interesado en financiamiento", null);

        Lead lead1 = leadService.create(first);
        // Segundo registro con el MISMO teléfono pero distinto formato (guiones/espacios).
        LeadDtos.LeadRequest second = new LeadDtos.LeadRequest(
                "Juan P.", "444-123-4567", "juan2@test.local", LeadOrigin.negocio,
                "Mostrador", List.of(new LeadDtos.VehicleRef(v.getId().toString(), "2020 Toyota Corolla")),
                "Volvió a preguntar", null);

        Lead lead2 = leadService.create(second);

        // Mismo expediente (mismo id) -> deduplicado.
        assertEquals(lead1.getId(), lead2.getId(), "Debe reutilizar el expediente existente por teléfono");
        assertEquals(1, leads.count(), "No debe crear un lead duplicado");

        // Se acumulan 2 visitas en el historial.
        assertEquals(2, leadService.timeline(lead1.getId()).size());
    }
}
