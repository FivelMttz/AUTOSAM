package com.autosam.api.repository;

import com.autosam.api.domain.Notification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface NotificationRepository extends JpaRepository<Notification, UUID> {
    List<Notification> findByTenantIdOrderByCreatedAtDesc(UUID tenantId);
    List<Notification> findAllByOrderByCreatedAtDesc();
    void deleteByTenantId(UUID tenantId);
}
