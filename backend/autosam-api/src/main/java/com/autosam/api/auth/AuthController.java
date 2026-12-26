package com.autosam.api.auth;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService service;

    public AuthController(AuthService service) {
        this.service = service;
    }

    @PostMapping("/login")
    public AuthDtos.AuthResponse login(@Valid @RequestBody AuthDtos.LoginRequest req) {
        return service.login(req);
    }

    // NOTA: el login con Google (/auth/google) fue dado de baja temporalmente.
    // No se expone el endpoint para que el cliente no pueda interactuar con él.

    @PostMapping("/otp/send")
    public AuthDtos.OtpSendResponse send(@Valid @RequestBody AuthDtos.OtpSendRequest req) {
        return service.sendOtp(req);
    }

    @PostMapping("/otp/verify")
    public AuthDtos.OtpVerifyResponse verify(@Valid @RequestBody AuthDtos.OtpVerifyRequest req) {
        return service.verifyOtp(req);
    }
}
