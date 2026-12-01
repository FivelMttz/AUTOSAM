package com.autosam.api.config;

import com.autosam.api.domain.*;
import com.autosam.api.repository.TenantRepository;
import com.autosam.api.repository.UserRepository;
import com.autosam.api.repository.VehicleRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
public class DataSeeder implements CommandLineRunner {

    private final UserRepository users;
    private final TenantRepository tenants;
    private final VehicleRepository vehicles;
    private final PasswordEncoder encoder;

    public DataSeeder(UserRepository users, TenantRepository tenants,
                      VehicleRepository vehicles, PasswordEncoder encoder) {
        this.users = users;
        this.tenants = tenants;
        this.vehicles = vehicles;
        this.encoder = encoder;
    }

    @Override
    public void run(String... args) {
        System.out.println(">>> DataSeeder: usuarios existentes = " + users.count());
        if (users.count() > 0) {
            System.out.println(">>> DataSeeder: BD ya tiene datos, se omite el seed.");
            return;
        }

        Tenant tenant = Tenant.builder()
                .tenantCode("ten-slp-2026")
                .agencyName("Autos & Motos San Luis")
                .legalName("Autos y Motos de San Luis S.A. de C.V.")
                .rfc("AML900101ABC")
                .email("contacto@autossanluis.com")
                .phone("+52 444 812 9034")
                .whatsapp("+52 444 987 6543")
                .address("Av. del Motor #1988, San Luis Potosí, México")
                .tagline("Revista y catálogo exclusivo de automóviles y motocicletas")
                .logoUrl("https://ui-avatars.com/api/?name=Autos+AM&background=ba1218&color=fff&size=128&bold=true")
                .brandColor("#ba1218")
                .subdomain("autossanluis")
                .baseDomain("autosam.app")
                .plan(Plan.pro)
                .status(TenantStatus.active)
                .paid(true)
                .cnameOk(true)
                .build();
        tenant = tenants.save(tenant);

        // Segundo tenant de ejemplo (demuestra tienda independiente por subdominio)
        Tenant tenant2 = Tenant.builder()
                .tenantCode("ten-qro-2026")
                .agencyName("Automotriz del Bajío")
                .legalName("Automotriz del Bajío S.A. de C.V.")
                .rfc("ABA880202XYZ")
                .email("ventas@autobajio.com")
                .phone("+52 442 123 4567")
                .whatsapp("+52 442 765 4321")
                .address("Blvd. Bernardo Quintana 500, Querétaro, México")
                .tagline("Seminuevos certificados en Querétaro")
                .logoUrl("https://ui-avatars.com/api/?name=Bajio&background=1e40af&color=fff&size=128&bold=true")
                .brandColor("#1e40af")
                .subdomain("autobajio")
                .baseDomain("autosam.app")
                .plan(Plan.pro)
                .status(TenantStatus.active)
                .paid(true)
                .cnameOk(true)
                .build();
        tenant2 = tenants.save(tenant2);

        users.save(User.builder()
                .email("root@autosam.cloud")
                .passwordHash(encoder.encode("admin123"))
                .name("Admin Master")
                .role(Role.superadmin)
                .identityVerified(true)
                .build());

        users.save(User.builder()
                .email("direccion@autossanluis.com")
                .passwordHash(encoder.encode("demo123"))
                .name("Carlos Direccion")
                .role(Role.tenant)
                .tenantId(tenant.getId())
                .identityVerified(true)
                .build());

        vehicles.saveAll(List.of(
                vehicle(tenant.getId(), "Toyota", "Corolla", 2019, 289000, VehicleType.auto, "Blanco"),
                vehicle(tenant.getId(), "Honda", "Civic", 2021, 345000, VehicleType.auto, "Gris"),
                vehicle(tenant.getId(), "Italika", "FT150", 2023, 38000, VehicleType.moto, "Rojo"),
                vehicle(tenant2.getId(), "Mazda", "Mazda 3", 2022, 318000, VehicleType.auto, "Rojo"),
                vehicle(tenant2.getId(), "Nissan", "Versa", 2020, 215000, VehicleType.auto, "Plata")
        ));

        System.out.println(">>> Seed listo. SuperAdmin: root@autosam.cloud / admin123 | Tenant: direccion@autossanluis.com / demo123");
    }

    private Vehicle vehicle(UUID tenantId, String brand, String model, int year, double price, VehicleType type, String color) {
        return Vehicle.builder()
                .tenantId(tenantId)
                .brand(brand).model(model).year(year).price(price)
                .type(type).color(color)
                .status(VehicleStatus.Disponible)
                .build();
    }
}
