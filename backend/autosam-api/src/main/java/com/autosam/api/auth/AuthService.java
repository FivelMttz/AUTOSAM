package com.autosam.api.auth;

import com.autosam.api.common.ApiException;
import com.autosam.api.domain.User;
import com.autosam.api.repository.UserRepository;
import com.autosam.api.repository.TenantRepository;
import com.autosam.api.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AuthService {

    private final UserRepository users;
    private final TenantRepository tenants;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    // OTP simulado en memoria (en prod: Twilio + persistencia + rate-limit)
    private final Map<String, String> otpCodes = new ConcurrentHashMap<>();

    public AuthService(UserRepository users, TenantRepository tenants, PasswordEncoder encoder, JwtService jwt) {
        this.users = users;
        this.tenants = tenants;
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

    public AuthDtos.AuthResponse google(AuthDtos.GoogleRequest req) {
        // TODO: validar el ID token con Google (GoogleIdTokenVerifier).
        throw ApiException.badRequest("Login con Google no configurado aún");
    }

    public AuthDtos.OtpSendResponse sendOtp(AuthDtos.OtpSendRequest req) {
        String code = String.format("%06d", (int) (Math.random() * 1_000_000));
        otpCodes.put(req.phone(), code);
        // TODO: enviar por Twilio/WhatsApp. En dev se sugiere ver el log.
        System.out.println("[OTP DEMO] " + req.phone() + " -> " + code);
        return new AuthDtos.OtpSendResponse(req.phone(), System.currentTimeMillis() + 300_000);
    }

    public AuthDtos.OtpVerifyResponse verifyOtp(AuthDtos.OtpVerifyRequest req) {
        String stored = otpCodes.get(req.phone());
        return new AuthDtos.OtpVerifyResponse(stored != null && stored.equals(req.code()));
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
