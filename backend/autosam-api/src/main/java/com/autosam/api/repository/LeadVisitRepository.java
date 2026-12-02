package com.autosam.api.repository;

import com.autosam.api.domain.LeadVisit;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface LeadVisitRepository extends JpaRepository<LeadVisit, UUID> {
    List<LeadVisit> findByLeadIdOrderByVisitedAtAsc(UUID leadId);
    long countByLeadId(UUID leadId);
}
