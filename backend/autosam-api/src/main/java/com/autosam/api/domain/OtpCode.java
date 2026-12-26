package com.autosam.api.domain;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

/**
 * Código OTP (One-Time Password) persistido en base de datos (Fase 1 · RF-01.2).
 *
 * <p>Reemplaza el mapa en memoria de {@code AuthService} para que los códigos
 * sobrevivan reinicios/deploys del contenedor. Cada envío crea una fila con el
 * hash del código, su fecha de expiración y el número de intentos consumidos.</p>
 *
 * <p>Seguridad: nunca se persiste el código en claro; se guarda su hash SHA-256
 * (hex). El código se genera con {@code SecureRandom}.</p>
 */
@Entity
@Table(name = "otp_codes")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class OtpCode {

    @Id
    @GeneratedValue
    private UUID id;

    /** Teléfono normalizado (solo dígitos) al que se envía el código. */
    @Column(nullable = false)
    private String phone;

    /** Hash SHA-256 (hex) del código de 6 dígitos; nunca el código en claro. */
    @Column(name = "code_hash", nullable = false, length = 64)
    private String codeHash;

    /** Momento en que el código deja de ser válido. */
    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    /** Intentos de verificación consumidos (para cortar fuerza bruta). */
    @Column(nullable = false)
    @Builder.Default
    private int attempts = 0;

    /** Marca el código como ya verificado (evita reutilización). */
    @Column(nullable = false)
    @Builder.Default
    private boolean verified = false;

    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}
