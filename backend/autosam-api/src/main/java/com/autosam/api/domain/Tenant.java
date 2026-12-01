package com.autosam.api.domain;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "tenants")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Tenant {
    @Id
    @GeneratedValue
    private UUID id;

    @Column(nullable = false, unique = true)
    private String tenantCode;

    @Column(nullable = false)
    private String agencyName;

    private String legalName;
    private String rfc;
    private String owner;

    @Column(nullable = false)
    private String email;
    private String phone;

    @Column(nullable = false, unique = true)
    private String subdomain;
    private String customDomain;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private Plan plan = Plan.base;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "tenant_addons", joinColumns = @JoinColumn(name = "tenant_id"))
    @Column(name = "addon_id")
    @Builder.Default
    private List<String> addons = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private TenantStatus status = TenantStatus.provisioning;

    @Column(nullable = false)
    @Builder.Default
    private boolean paid = false;

    private String schemaName;
    private String baseDomain;

    // --- Marca de la tienda pública del tenant ---
    private String logoUrl;
    private String tagline;
    private String address;
    private String whatsapp;
    private String brandColor;

    // --- Campos para la consola del administrador de la plataforma ---
    @Column(nullable = false)
    @Builder.Default
    private boolean cnameOk = false;

    @Builder.Default
    private String billingCycle = "Mensual";

    @Builder.Default
    private String region = "Latam-East-1";

    // Último pago directo (SPEI) validado
    private Double lastPaymentAmount;
    private String lastPaymentSpei;
    private Instant lastPaymentDate;

    @Column(nullable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}
