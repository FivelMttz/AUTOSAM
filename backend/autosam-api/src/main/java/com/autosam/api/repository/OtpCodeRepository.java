package com.autosam.api.repository;

import com.autosam.api.domain.OtpCode;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface OtpCodeRepository extends JpaRepository<OtpCode, UUID> {

    /** Último código emitido para un teléfono (para verificar el más reciente). */
    Optional<OtpCode> findTopByPhoneOrderByCreatedAtDesc(String phone);

    /** Limpieza de códigos previos de un teléfono al emitir uno nuevo. */
    void deleteByPhone(String phone);
}
