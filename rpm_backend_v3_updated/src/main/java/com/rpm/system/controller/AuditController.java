package com.rpm.system.controller;

import com.rpm.system.audit.AuditLog;
import com.rpm.system.audit.AuditService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/audit")
public class AuditController {

    private final AuditService auditService;

    public AuditController(AuditService auditService) {
        this.auditService = auditService;
    }

    /** Most recent PHI access entries, newest first (admin only - see SecurityConfig). */
    @GetMapping
    public List<AuditLog> recent(@RequestParam(defaultValue = "100") int limit) {
        return auditService.recent(limit);
    }
}
