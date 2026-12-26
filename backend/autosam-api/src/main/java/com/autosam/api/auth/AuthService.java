package com.autosam.api.auth;

import com.autosam.api.common.ApiException;
import com.autosam.api.domain.OtpCode;
import com.autosam.api.domain.User;
import com.autosam.api.repository.OtpCodeRepository;
import com.autosam.api.repository.TenantRepository;
import com.autosam.api.repository.UserRepository;
import com.autosam.api.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;

@Service
public class AuthService {

    /** Vigencia del código OTP: 5 minutos. */
    private static final Duration OTP_TTL = Duration.ofMinutes(5);

    /** Máximo de intentos de verificación por código antes de invalidarlo. */
    private static final int OTP_MAX_ATTEMPTS = 5;

    private final UserRepository users;
    private final TenantRepository tenants;
    private final OtpCodeRepository otpCodes;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    /**
     * Generador criptográficamente seguro para los códigos OTP.
     * (Antes se usaba Math.random(), predecible y no apto para seguridad.)
     */
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(UserRepository users, TenantRepository tenants,
                       OtpCodeRepository otpCodes, PasswordEncoder encoder, JwtService jwt) {
        this.users = users;
        this.tenants = tenants;
        this.otpCodes = otpCodes;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest req) {
        User user = users.findByEmail(req.email().toLowerCase())
                .orElseThrow(() -> ApiException.unauthorized("Credenciales inválidas"));
        if (!encoder.matches(req.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Credenciales inválidas");
        }
        return buildResponse(user);
    }

    /**
     * Emite un código OTP de 6 dígitos y lo persiste (hasheado) en BD.
     *
     * <p>Nota: el envío real por SMS/WhatsApp (Twilio / WhatsApp Cloud API) aún no
     * está integrado. El código NO se retorna en la respuesta HTTP; solo se
     * registra en log para pruebas locales.</p>
     */
    @Transactional
    public AuthDtos.OtpSendResponse sendOtp(AuthDtos.OtpSendRequest req) {
        String phone = normalizePhone(req.phone());

        // Solo un código vigente por teléfono: se limpian los anteriores.
        otpCodes.deleteByPhone(phone);
        otpCodes.flush();

        String code = generateSixDigitCode();
        Instant now = Instant.now();
        OtpCode entity = OtpCode.builder()
                .phone(phone)
                .codeHash(sha256Hex(code))
                .expiresAt(now.plus(OTP_TTL))
                .attempts(0)
                .verified(false)
                .createdAt(now)
                .build();
        otpCodes.save(entity);

        // TODO(envío real): integrar Twilio SMS o WhatsApp Cloud API aquí.
        // TODO: en prod, silenciar el log del código (controlar por perfil).
        System.out.println("[OTP DEMO] " + phone + " -> " + code);

        return new AuthDtos.OtpSendResponse(req.phone(), entity.getExpiresAt().toEpochMilli());
    }

    /**
     * Verifica un código OTP consultando la fila persistida más reciente.
     * No reutiliza códigos ya verificados y corta tras {@value #OTP_MAX_ATTEMPTS} intentos.
     */
    @Transactional
    public AuthDtos.OtpVerifyResponse verifyOtp(AuthDtos.OtpVerifyRequest req) {
        String phone = normalizePhone(req.phone());
        OtpCode entry = otpCodes.findTopByPhoneOrderByCreatedAtDesc(phone).orElse(null);
        if (entry == null) return new AuthDtos.OtpVerifyResponse(false);

        if (entry.isVerified()) return new AuthDtos.OtpVerifyResponse(false);
        if (Instant.now().isAfter(entry.getExpiresAt())) return new AuthDtos.OtpVerifyResponse(false);
        if (entry.getAttempts() >= OTP_MAX_ATTEMPTS) return new AuthDtos.OtpVerifyResponse(false);

        boolean matches = constantTimeEquals(entry.getCodeHash(), sha256Hex(req.code().trim()));
        if (!matches) {
            entry.setAttempts(entry.getAttempts() + 1);
            otpCodes.save(entry);
            return new AuthDtos.OtpVerifyResponse(false);
        }
        entry.setVerified(true);
        otpCodes.save(entry);
        return new AuthDtos.OtpVerifyResponse(true);
    }

    private String generateSixDigitCode() {
        return String.format("%06d", secureRandom.nextInt(1_000_000));
    }

    private static String normalizePhone(String raw) {
        if (raw == null) return "";
        return raw.replaceAll("\\D", "");
    }

    private static String sha256Hex(String value) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 no disponible", e);
        }
    }

    private static boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null || a.length() != b.length()) return false;
        int diff = 0;
        for (int i = 0; i < a.length(); i++) {
            diff |= a.charAt(i) ^ b.charAt(i);
        }
        return diff == 0;
    }

    private AuthDtos.AuthResponse buildResponse(User user) {
        String token = jwt.generate(user);
        String subdomain = null;
        String agencyName = null;
        if (user.getTenantId() != null) {
            var t = tenants.findById(user.getTenantId()).orElse(null);
            if (t != null) { subdomain = t.getSubdomain(); agencyName = t.getAgencyName(); }
        }
        var dto = new AuthDtos.UserDto(
                user.getId().toString(), user.getEmail(), user.getName(),
                user.getRole().name(),
                user.getTenantId() == null ? null : user.getTenantId().toString(),
                subdomain, agencyName);
        return new AuthDtos.AuthResponse(token, dto);
    }
}
