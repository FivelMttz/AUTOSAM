package com.autosam.api.controller;

import com.autosam.api.domain.Notification;
import com.autosam.api.repository.NotificationRepository;
import com.autosam.api.security.AuthUser;
import com.autosam.api.security.CurrentUser;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/notifications")
public class NotificationController {

    private final NotificationRepository repo;

    public NotificationController(NotificationRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public List<Notification> list() {
        AuthUser u = CurrentUser.get();
        if (u.isSuperAdmin()) return repo.findAllByOrderByCreatedAtDesc();
        return repo.findByTenantIdOrderByCreatedAtDesc(u.tenantId());
    }

    @PutMapping("/{id}")
    public Notification read(@PathVariable UUID id) {
        Notification n = repo.findById(id).orElseThrow();
        n.setRead(true);
        return repo.save(n);
    }

    @DeleteMapping
    public Map<String, Object> clear() {
        AuthUser u = CurrentUser.get();
        if (u.isSuperAdmin()) repo.deleteAll();
        else repo.deleteByTenantId(u.tenantId());
        return Map.of("ok", true);
    }
}
