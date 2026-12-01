package com.autosam.api.repository;

import com.autosam.api.domain.Vehicle;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface VehicleRepository extends JpaRepository<Vehicle, UUID> {
    List<Vehicle> findByTenantId(UUID tenantId);
    List<Vehicle> findByTenantIdIsNull();
    List<Vehicle> findByStatusNot(com.autosam.api.domain.VehicleStatus status);
}
