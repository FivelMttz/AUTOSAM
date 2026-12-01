package com.autosam.api.controller;

import com.autosam.api.domain.Lead;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/leads")
public class LeadController {

    private final LeadService service;

    public LeadController(LeadService service) {
        this.service = service;
    }

    @GetMapping
    public List<Lead> list() {
        return service.list();
    }

    @PostMapping
    public Lead create(@Valid @RequestBody LeadDtos.LeadRequest req) {
        return service.create(req);
    }

    @PutMapping("/{id}")
    public Lead update(@PathVariable UUID id, @Valid @RequestBody LeadDtos.LeadRequest req) {
        return service.update(id, req);
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> delete(@PathVariable UUID id) {
        service.delete(id);
        return Map.of("ok", true);
    }
}
