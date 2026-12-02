package com.autosam.api.controller;

import com.autosam.api.domain.OperationalStatus;
import com.autosam.api.domain.Vehicle;
import com.autosam.api.domain.VehiclePhoto;
import com.autosam.api.domain.VehicleStatus;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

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

    /**
     * Módulo 2.2: actualizaci\u00f3n del estatus operativo (5 estados excluyentes).
     * Endpoint NUEVO; no altera el contrato de {@code PATCH /vehicles/{id}/status}.
     * Body: {@code { "operationalStatus": "En el taller" | "taller" | ... }}
     */
    @PatchMapping("/{id}/operational-status")
    public Vehicle operationalStatus(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        OperationalStatus op = OperationalStatus.from(body.get("operationalStatus"));
        return service.setOperationalStatus(id, op);
    }

    /**
     * Módulo 2.3: subida de fotos (multipart/form-data) con compresi\u00f3n y
     * almacenamiento persistente. Sincroniza {@code images[]} en la respuesta.
     */
    @PostMapping(value = "/{id}/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public List<VehiclePhoto> uploadPhotos(@PathVariable UUID id,
                                           @RequestParam("files") List<MultipartFile> files) {
        return service.addPhotos(id, files);
    }

    /** Módulo 2.3: eliminaci\u00f3n de una foto y su archivo f\u00edsico. */
    @DeleteMapping("/{id}/photos/{photoId}")
    public Map<String, Object> deletePhoto(@PathVariable UUID id, @PathVariable UUID photoId) {
        service.deletePhoto(id, photoId);
        return Map.of("ok", true);
    }
}

