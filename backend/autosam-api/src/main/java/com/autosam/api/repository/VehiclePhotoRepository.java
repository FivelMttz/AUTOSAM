package com.autosam.api.repository;

import com.autosam.api.domain.VehiclePhoto;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface VehiclePhotoRepository extends JpaRepository<VehiclePhoto, UUID> {
    List<VehiclePhoto> findByVehicleIdOrderBySortOrderAsc(UUID vehicleId);
    long countByVehicleId(UUID vehicleId);
    void deleteByVehicleId(UUID vehicleId);
}
