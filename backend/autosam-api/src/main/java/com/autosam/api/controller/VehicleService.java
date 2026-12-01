package com.autosam.api.controller;

import com.autosam.api.common.ApiException;
import com.autosam.api.domain.Vehicle;
import com.autosam.api.domain.VehicleStatus;
import com.autosam.api.repository.VehicleRepository;
import com.autosam.api.security.CurrentUser;
import com.autosam.api.security.AuthUser;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class VehicleService {

    private final VehicleRepository repo;

    public VehicleService(VehicleRepository repo) {
        this.repo = repo;
    }

    public List<Vehicle> list(boolean onlyPublic, UUID tenantId) {
        AuthUser u = CurrentUser.getOrNull();
        List<Vehicle> result;
        // público: sin auth -> catálogo global (solo disponibles)
        if (onlyPublic && u == null) {
            result = repo.findAll();
        } else if (u != null && !u.isSuperAdmin()) {
            // tenant ve los suyos
            result = repo.findByTenantId(u.tenantId());
        } else if (tenantId != null) {
            result = repo.findByTenantId(tenantId);
        } else {
            result = repo.findAll();
        }
        // RF-07: el catálogo público oculta los vendidos
        if (onlyPublic) {
            result = result.stream().filter(v -> v.getStatus() != VehicleStatus.Vendido).toList();
        }
        return result;
    }

    public Vehicle get(UUID id) {
        return repo.findById(id).orElseThrow(() -> ApiException.notFound("Vehículo no encontrado"));
    }

    public Vehicle create(VehicleDtos.VehicleRequest req) {
        AuthUser u = CurrentUser.get();
        Vehicle v = VehicleDtos.toEntity(req);
        v.setTenantId(u.isSuperAdmin() ? null : u.tenantId());
        return repo.save(v);
    }

    public Vehicle update(UUID id, VehicleDtos.VehicleRequest req) {
        Vehicle v = get(id);
        assertTenantAccess(v);
        Vehicle patch = VehicleDtos.toEntity(req);
        patch.setId(v.getId());
        patch.setTenantId(v.getTenantId());
        patch.setCreatedAt(v.getCreatedAt());
        return repo.save(patch);
    }

    public void delete(UUID id) {
        Vehicle v = get(id);
        assertTenantAccess(v);
        repo.delete(v);
    }

    public Vehicle setStatus(UUID id, VehicleStatus status) {
        Vehicle v = get(id);
        assertTenantAccess(v);
        v.setStatus(status);
        return repo.save(v);
    }

    private void assertTenantAccess(Vehicle v) {
        AuthUser u = CurrentUser.get();
        if (!u.isSuperAdmin() && !u.tenantId().equals(v.getTenantId())) {
            throw ApiException.forbidden("No autorizado sobre este vehículo");
        }
    }
}
