package com.rpm.system.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.Map;

/**
 * Without this, Spring Security's default fallback (Http403ForbiddenEntryPoint)
 * returns 403 for a plain "you're not logged in / your token is missing or
 * invalid" failure — which looks identical to a genuine authorization denial
 * and makes debugging very confusing. This makes that case a proper 401
 * with a message that says what's actually wrong.
 */
@Component
public class RestAuthEntryPoint implements AuthenticationEntryPoint {

    private static final Logger log = LoggerFactory.getLogger(RestAuthEntryPoint.class);
    private final ObjectMapper mapper = new ObjectMapper();

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response,
                          AuthenticationException authException) throws IOException {
        // Prints straight to the console you're already watching when you run
        // `mvn spring-boot:run` - no browser DevTools needed to see this.
        String authHeader = request.getHeader("Authorization");
        log.warn("401 REJECTED {} {} - Authorization header present: {} - reason: {}",
                request.getMethod(), request.getRequestURI(),
                authHeader != null && !authHeader.isBlank(),
                authException.getMessage());

        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json");
        response.getWriter().write(mapper.writeValueAsString(Map.of(
                "message", "Not authenticated — missing, invalid, or expired token.",
                "path", request.getRequestURI()
        )));
    }
}
