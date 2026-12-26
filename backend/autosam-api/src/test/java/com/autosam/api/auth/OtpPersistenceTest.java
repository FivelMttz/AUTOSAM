package com.autosam.api.auth;

import com.autosam.api.domain.OtpCode;
import com.autosam.api.repository.OtpCodeRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Pruebas del OTP persistente (RF-01.2):
 * <ul>
 *   <li>El código se guarda en la tabla {@code otp_codes} (sobrevive reinicios).</li>
 *   <li>Se persiste hasheado (SHA-256), nunca en claro.</li>
 *   <li>Verificación correcta, expiración y no reutilización.</li>
 * </ul>
 *
 * <p>Como el endpoint no devuelve el código (seguridad), para probar el flujo
 * de éxito se inserta un OTP con hash conocido directamente en el repositorio,
 * usando el mismo algoritmo (SHA-256 hex) que implementa {@code AuthService}.</p>
 */
@SpringBootTest
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:otp_test;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.flyway.enabled=false",
        "app.seed.enabled=false"
})
class OtpPersistenceTest {

    @Autowired AuthService authService;
    @Autowired OtpCodeRepository otpCodes;

    private static final String PHONE = "+52 444 123 4567";
    private static final String NORMALIZED = "524441234567";

    @BeforeEach
    void setUp() {
        otpCodes.deleteAll();
    }

    @Test
    void sendOtpPersisteCodigoHasheadoYNoEnClaro() {
        authService.sendOtp(new AuthDtos.OtpSendRequest(PHONE));

        OtpCode saved = otpCodes.findTopByPhoneOrderByCreatedAtDesc(NORMALIZED).orElse(null);
        assertNotNull(saved, "El OTP debe persistirse en otp_codes");
        assertEquals(NORMALIZED, saved.getPhone(), "El teléfono se normaliza a solo dígitos");
        assertEquals(64, saved.getCodeHash().length(), "Debe guardar hash SHA-256 (64 hex)");
        assertFalse(saved.isVerified());
        assertEquals(0, saved.getAttempts());
        assertTrue(saved.getExpiresAt().isAfter(Instant.now().plusSeconds(240)),
                "Debe expirar a ~5 minutos");
    }

    @Test
    void sendOtpInvalidaCodigosPreviosDelMismoTelefono() {
        authService.sendOtp(new AuthDtos.OtpSendRequest(PHONE));
        authService.sendOtp(new AuthDtos.OtpSendRequest(PHONE));

        long count = otpCodes.findAll().stream()
                .filter(o -> NORMALIZED.equals(o.getPhone()))
                .count();
        assertEquals(1, count, "Solo debe quedar el último código emitido para ese teléfono");
    }

    @Test
    void verifyOtpConCodigoCorrectoFuncionaYNoReutiliza() throws Exception {
        String known = "123456";
        otpCodes.save(OtpCode.builder()
                .phone(NORMALIZED)
                .codeHash(sha256Hex(known))
                .expiresAt(Instant.now().plusSeconds(300))
                .attempts(0)
                .verified(false)
                .build());

        assertTrue(authService.verifyOtp(new AuthDtos.OtpVerifyRequest(PHONE, known)).verified(),
                "El código correcto debe verificarse");
        assertFalse(authService.verifyOtp(new AuthDtos.OtpVerifyRequest(PHONE, known)).verified(),
                "Un código ya verificado no puede reutilizarse");

        OtpCode saved = otpCodes.findTopByPhoneOrderByCreatedAtDesc(NORMALIZED).orElseThrow();
        assertTrue(saved.isVerified());
    }

    @Test
    void verifyOtpRechazaCodigoExpirado() throws Exception {
        otpCodes.save(OtpCode.builder()
                .phone(NORMALIZED)
                .codeHash(sha256Hex("654321"))
                .expiresAt(Instant.now().minusSeconds(1))
                .attempts(0)
                .verified(false)
                .build());

        assertFalse(authService.verifyOtp(new AuthDtos.OtpVerifyRequest(PHONE, "654321")).verified(),
                "Un código expirado no debe validarse");
    }

    @Test
    void verifyOtpRechazaCodigoIncorrectoYAumentaIntentos() throws Exception {
        otpCodes.save(OtpCode.builder()
                .phone(NORMALIZED)
                .codeHash(sha256Hex("111111"))
                .expiresAt(Instant.now().plusSeconds(300))
                .attempts(0)
                .verified(false)
                .build());

        assertFalse(authService.verifyOtp(new AuthDtos.OtpVerifyRequest(PHONE, "000000")).verified());
        OtpCode saved = otpCodes.findTopByPhoneOrderByCreatedAtDesc(NORMALIZED).orElseThrow();
        assertEquals(1, saved.getAttempts(), "Debe contabilizar el intento fallido");
    }

    private static String sha256Hex(String value) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        return HexFormat.of().formatHex(md.digest(value.getBytes(StandardCharsets.UTF_8)));
    }
}
