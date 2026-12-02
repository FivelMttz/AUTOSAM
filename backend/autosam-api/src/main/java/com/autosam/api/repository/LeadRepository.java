package com.autosam.api.repository;

import com.autosam.api.domain.Lead;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface LeadRepository extends JpaRepository<Lead, UUID> {
    List<Lead> findByTenantIdOrderByCreatedAtDesc(UUID tenantId);
    List<Lead> findAllByOrderByCreatedAtDesc();

    /** Expediente único: busca leads por teléfono normalizado dentro de un tenant (Módulo 3.2). */
    List<Lead> findByTenantIdAndNormalizedPhoneOrderByCreatedAtAsc(UUID tenantId, String normalizedPhone);

    /** Búsqueda global por teléfono (para superadmin). */
    List<Lead> findByNormalizedPhoneOrderByCreatedAtAsc(String normalizedPhone);
}

