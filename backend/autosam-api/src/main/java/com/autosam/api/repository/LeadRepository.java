package com.autosam.api.repository;

import com.autosam.api.domain.Lead;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface LeadRepository extends JpaRepository<Lead, UUID> {
    List<Lead> findByTenantIdOrderByCreatedAtDesc(UUID tenantId);
    List<Lead> findAllByOrderByCreatedAtDesc();
}
