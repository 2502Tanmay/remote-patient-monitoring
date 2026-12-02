package com.rpm.system.audit;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Writes one audit row per authenticated API call. It runs after
 * {@code JwtAuthFilter}, so the username/role in the security context belong
 * to whoever made the request. The response status is recorded too, which makes
 * denied attempts visible as well as successful reads and writes.
 */
@Component
public class AuditFilter extends OncePerRequestFilter {

    private final AuditService auditService;

    public AuditFilter(AuditService auditService) {
        this.auditService = auditService;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return !path.startsWith("/api/")
                || path.startsWith("/api/auth/")
                || path.startsWith("/api/audit")
                || "OPTIONS".equalsIgnoreCase(request.getMethod());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        try {
            chain.doFilter(request, response);
        } finally {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.isAuthenticated()
                    && !(auth instanceof AnonymousAuthenticationToken)) {
                auditService.record(
                        auth.getName(),
                        role(auth),
                        request.getMethod(),
                        request.getRequestURI(),
                        resourceType(request.getRequestURI()),
                        resourceId(request.getRequestURI()),
                        response.getStatus(),
                        clientIp(request));
            }
        }
    }

    private String role(Authentication auth) {
        for (GrantedAuthority authority : auth.getAuthorities()) {
            String value = authority.getAuthority();
            if (value != null && value.startsWith("ROLE_")) {
                return value.substring("ROLE_".length());
            }
        }
        return "UNKNOWN";
    }

    private String resourceType(String path) {
        String[] segments = path.replaceFirst("^/api/", "").split("/");
        return segments.length > 0 ? segments[0] : null;
    }

    private String resourceId(String path) {
        String[] segments = path.replaceFirst("^/api/", "").split("/");
        return segments.length > 1 && !segments[1].isBlank() ? segments[1] : null;
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
