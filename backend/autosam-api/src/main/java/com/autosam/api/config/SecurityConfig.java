package com.autosam.api.config;

import com.autosam.api.security.JwtAuthFilter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;

    public SecurityConfig(JwtAuthFilter jwtAuthFilter) {
        this.jwtAuthFilter = jwtAuthFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${app.cors.allowed-origins}") String origins) {
        CorsConfiguration cfg = new CorsConfiguration();
        // GL-4: usar patterns para admitir wildcards de subdominios (https://*.autosam.mx)
        cfg.setAllowedOriginPatterns(Arrays.stream(origins.split(",")).map(String::trim).toList());
        cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cfg.setAllowedHeaders(List.of("*"));
        cfg.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource src = new UrlBasedCorsConfigurationSource();
        src.registerCorsConfiguration("/**", cfg);
        return src;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .cors(Customizer.withDefaults())
            .csrf(AbstractHttpConfigurer::disable)
            .headers(h -> h.frameOptions(f -> f.sameOrigin())) // para /h2-console en dev
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                // públicos
                .requestMatchers("/auth/**", "/actuator/health", "/h2-console/**").permitAll()
                // archivos estáticos de fotos subidas (Módulo 2.3)
                .requestMatchers(HttpMethod.GET, "/uploads/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/vehicles/**").permitAll()
                .requestMatchers("/tenants/check-subdomain").permitAll()
                // GL-8: registro self-service de tenants (alta de agencia + usuario dueño).
                // El resto de /tenants/** sigue siendo solo superadmin (más abajo).
                .requestMatchers(HttpMethod.POST, "/tenants").permitAll()
                // formulario publico de informes (rate-limit + anti-spam en el controller)
                .requestMatchers(HttpMethod.POST, "/public/leads").permitAll()
                // tiendas publicas por tenant (subdominio/slug): solo lectura
                .requestMatchers(HttpMethod.GET, "/public/store/**").permitAll()

                // ---- Fase 1 · Módulo 1.2: control de acceso por rol ----
                // Gestión de usuarios de un tenant: solo administradores.
                // (incluye el rol histórico "tenant" para no romper sesiones existentes)
                .requestMatchers("/tenants/*/users/**")
                    .hasAnyRole("SUPERADMIN", "ADMIN", "TENANT")
                // Eliminar vehículos: solo administradores.
                .requestMatchers(HttpMethod.DELETE, "/vehicles/**")
                    .hasAnyRole("SUPERADMIN", "ADMIN", "TENANT")
                // Eliminar leads: solo administradores.
                .requestMatchers(HttpMethod.DELETE, "/leads/**")
                    .hasAnyRole("SUPERADMIN", "ADMIN", "TENANT")
                // Inventario (alta/edición/estatus) y leads: operadores de la agencia.
                .requestMatchers(HttpMethod.POST, "/vehicles/**")
                    .hasAnyRole("SUPERADMIN", "ADMIN", "VENDEDOR", "TENANT")
                .requestMatchers(HttpMethod.PUT, "/vehicles/**")
                    .hasAnyRole("SUPERADMIN", "ADMIN", "VENDEDOR", "TENANT")
                .requestMatchers(HttpMethod.PATCH, "/vehicles/**")
                    .hasAnyRole("SUPERADMIN", "ADMIN", "VENDEDOR", "TENANT")
                .requestMatchers(HttpMethod.POST, "/leads/**")
                    .hasAnyRole("SUPERADMIN", "ADMIN", "VENDEDOR", "TENANT")
                .requestMatchers(HttpMethod.PUT, "/leads/**")
                    .hasAnyRole("SUPERADMIN", "ADMIN", "VENDEDOR", "TENANT")

                // consola de plataforma: solo superadmin
                .requestMatchers("/tenants/**").hasRole("SUPERADMIN")
                // resto autenticado
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}

