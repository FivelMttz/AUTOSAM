package com.autosam.api.security;

import com.autosam.api.domain.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Map;

@Service
public class JwtService {

    private final SecretKey key;
    private final long expiryMinutes;

    public JwtService(@Value("${app.jwt.secret}") String secret,
                      @Value("${app.jwt.expiry-minutes:720}") long expiryMinutes,
                      @Value("${spring.profiles.active:dev}") String activeProfiles) {
        // GL-2: en prod no se admite el secreto de ejemplo ni secretos demasiado cortos.
        boolean prod = java.util.Arrays.stream(activeProfiles.split(","))
                .map(String::trim).anyMatch(p -> p.equalsIgnoreCase("prod"));
        boolean weak = secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32;
        boolean placeholder = secret != null && (secret.startsWith("change-me") || secret.startsWith("dev-only-change-me"));
        if (prod && (weak || placeholder)) {
            throw new IllegalStateException(
                    "JWT_SECRET inválido en producción: define un secreto de >= 32 bytes (ej. `openssl rand -base64 48`).");
        }
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expiryMinutes = expiryMinutes;
    }

    public String generate(User user) {
        Date now = new Date();
        Date exp = new Date(now.getTime() + expiryMinutes * 60_000);
        return Jwts.builder()
                .subject(user.getId().toString())
                .claim("email", user.getEmail())
                .claim("name", user.getName())
                .claim("role", user.getRole().name())
                .claim("tenantId", user.getTenantId() == null ? null : user.getTenantId().toString())
                .issuedAt(now)
                .expiration(exp)
                .signWith(key)
                .compact();
    }

    public Claims parse(String token) {
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    }
}
