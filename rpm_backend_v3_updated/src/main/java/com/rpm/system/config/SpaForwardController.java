package com.rpm.system.config;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * In a deployment the React build is packaged into {@code classpath:/static}
 * (see the Dockerfile at the repository root), so the UI and the API share one
 * origin: no CORS, and the STOMP socket is same-origin too.
 *
 * <p>Static files are served by Spring Boot's default resource handler. The
 * browser router owns the paths below, so a page refresh on
 * {@code /doctor/patients/3} has to return {@code index.html} instead of a 404
 * from the backend. Only GET is mapped — API calls and the {@code /ws}
 * handshake are left untouched.</p>
 */
@Controller
public class SpaForwardController {

    @GetMapping({
            "/login", "/login/**",
            "/doctor", "/doctor/**",
            "/nurse", "/nurse/**",
            "/simulator", "/simulator/**",
            "/admin", "/admin/**"
    })
    public String forwardToIndex() {
        return "forward:/index.html";
    }
}
