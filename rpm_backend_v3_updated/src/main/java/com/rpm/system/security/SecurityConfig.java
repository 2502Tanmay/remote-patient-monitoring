package com.rpm.system.security;

import com.rpm.system.audit.AuditFilter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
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
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;
    private final RestAuthEntryPoint restAuthEntryPoint;
    private final RestAccessDeniedHandler restAccessDeniedHandler;
    private final AuditFilter auditFilter;

    @Value("${app.cors.allowed-origins:http://localhost:5173,http://localhost:3000}")
    private String allowedOrigins;

    public SecurityConfig(JwtAuthFilter jwtAuthFilter, RestAuthEntryPoint restAuthEntryPoint,
                           RestAccessDeniedHandler restAccessDeniedHandler, AuditFilter auditFilter) {
        this.jwtAuthFilter = jwtAuthFilter;
        this.restAuthEntryPoint = restAuthEntryPoint;
        this.restAccessDeniedHandler = restAccessDeniedHandler;
        this.auditFilter = auditFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        // Patterns (not fixed origins) so a hosted deployment can allow its own
        // URL, e.g. "https://rpm-system.onrender.com" or "https://*.onrender.com".
        config.setAllowedOriginPatterns(Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .cors(cors -> {})
            .csrf(csrf -> csrf.disable())
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint(restAuthEntryPoint)
                .accessDeniedHandler(restAccessDeniedHandler)
            )
            .authorizeHttpRequests(auth -> auth
                // CORS preflight requests never include the Authorization header.
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/api/auth/**").permitAll()
                // The WebSocket HTTP upgrade is open; STOMP CONNECT itself
                // requires a bearer token (StompAuthChannelInterceptor).
                .requestMatchers("/ws", "/ws/**").permitAll()

                // The packaged React build and its client-side routes. These
                // are static assets with no data in them; every API call they
                // make is authenticated separately below.
                .requestMatchers(HttpMethod.GET, "/", "/index.html", "/favicon.svg",
                        "/icons.svg", "/vite.svg", "/assets/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/login", "/login/**",
                        "/doctor", "/doctor/**", "/nurse", "/nurse/**",
                        "/simulator", "/simulator/**", "/admin", "/admin/**").permitAll()

                // ---- Account management: admin only ----
                .requestMatchers("/api/audit/**").hasRole("ADMIN")
                .requestMatchers("/api/users/summary").hasRole("ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/users").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PATCH, "/api/users/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/users/**").hasRole("ADMIN")
                // Read-only people pickers are also used by the nurse/doctor screens.
                .requestMatchers(HttpMethod.GET, "/api/users/doctors", "/api/users/nurses")
                    .hasAnyRole("ADMIN", "DOCTOR", "NURSE", "SIMULATOR")

                // ---- Device power control: admin only ----
                .requestMatchers(HttpMethod.PATCH, "/api/devices/**").hasRole("ADMIN")

                // ---- Simulator controls: simulator or admin ----
                .requestMatchers("/api/simulator/**").hasAnyRole("SIMULATOR", "ADMIN")

                // ---- Patient records ----
                .requestMatchers(HttpMethod.POST, "/api/patients/**").hasAnyRole("DOCTOR", "NURSE", "ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/patients/**").hasAnyRole("DOCTOR", "ADMIN")
                .requestMatchers(HttpMethod.PATCH, "/api/patients/**").hasAnyRole("DOCTOR", "ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/patients/**").hasAnyRole("DOCTOR", "ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/patients/**")
                    .hasAnyRole("DOCTOR", "NURSE", "ADMIN", "SIMULATOR")

                // ---- Vitals: simulator produces, clinical roles read ----
                .requestMatchers(HttpMethod.POST, "/api/vitals").hasAnyRole("SIMULATOR", "ADMIN")
                .requestMatchers("/api/vitals/**").hasAnyRole("DOCTOR", "NURSE", "ADMIN", "SIMULATOR")

                // ---- Clinical data ----
                .requestMatchers("/api/dashboard/**", "/api/alerts/**", "/api/analytics/**")
                    .hasAnyRole("DOCTOR", "NURSE", "ADMIN", "SIMULATOR")
                .requestMatchers("/api/reminders/**").hasAnyRole("DOCTOR", "NURSE", "ADMIN")
                .requestMatchers("/api/devices/**").hasAnyRole("DOCTOR", "NURSE", "ADMIN", "SIMULATOR")

                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)
            .addFilterAfter(auditFilter, JwtAuthFilter.class);

        return http.build();
    }
}
