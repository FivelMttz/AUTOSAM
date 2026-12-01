package com.autosam.api.controller;

import com.autosam.api.domain.Vehicle;
import com.autosam.api.domain.VehicleStatus;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/vehicles")
public class VehicleController {

    private final VehicleService service;

    public VehicleController(VehicleService service) {
        this.service = service;
    }

    @GetMapping
    public List<Vehicle> list(@RequestParam(required = false, defaultValue = "false") boolean publicOnly,
                              @RequestParam(required = false) UUID tenantId) {
        return service.list(publicOnly, tenantId);
    }

    @GetMapping("/{id}")
    public Vehicle get(@PathVariable UUID id) {
        return service.get(id);
    }

    @PostMapping
    public Vehicle create(@Valid @RequestBody VehicleDtos.VehicleRequest req) {
        return service.create(req);
    }

    @PutMapping("/{id}")
    public Vehicle update(@PathVariable UUID id, @Valid @RequestBody VehicleDtos.VehicleRequest req) {
        return service.update(id, req);
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> delete(@PathVariable UUID id) {
        service.delete(id);
        return Map.of("ok", true);
    }

    @PatchMapping("/{id}/status")
    public Vehicle status(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        return service.setStatus(id, VehicleStatus.valueOf(body.get("status")));
    }
}
