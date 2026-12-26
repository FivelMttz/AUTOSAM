package com.autosam.api.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public class AuthDtos {
    public record LoginRequest(
            @Email @NotBlank String email,
            @NotBlank String password) {}

    // El DTO GoogleRequest fue dado de baja junto con el login con Google.

    public record OtpSendRequest(@NotBlank String phone) {}
    public record OtpVerifyRequest(@NotBlank String phone, @NotBlank String code) {}

    public record UserDto(String id, String email, String name, String role, String tenantId, String subdomain, String agencyName) {}
    public record AuthResponse(String token, UserDto user) {}
    public record OtpSendResponse(String phone, long expiresAt) {}
    public record OtpVerifyResponse(boolean verified) {}
}
