package com.rpm.system.audit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class AuditService {

    private static final Logger log = LoggerFactory.getLogger(AuditService.class);

    private final AuditLogRepository repository;

    public AuditService(AuditLogRepository repository) {
        this.repository = repository;
    }

    /** Never lets an audit write break the request it is describing. */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(AuditLog entry) {
        try {
            if (entry.getCreatedAt() == null) entry = copyWithTimestamp(entry);
            repository.save(entry);
        } catch (Exception e) {
            log.warn("Failed to write audit log for {} {}: {}",
                    entry.getMethod(), entry.getPath(), e.getMessage());
        }
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(String username, String role, String method, String path,
                       String resourceType, String resourceId, int statusCode, String ipAddress) {
        record(AuditLog.builder()
                .username(username).role(role).method(method).path(path)
                .resourceType(resourceType).resourceId(resourceId)
                .statusCode(statusCode).ipAddress(ipAddress)
                .createdAt(LocalDateTime.now())
                .build());
    }

    public List<AuditLog> recent(int limit) {
        int size = Math.max(1, Math.min(limit, 500));
        return repository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, size));
    }

    private AuditLog copyWithTimestamp(AuditLog entry) {
        return AuditLog.builder()
                .username(entry.getUsername()).role(entry.getRole())
                .method(entry.getMethod()).path(entry.getPath())
                .resourceType(entry.getResourceType()).resourceId(entry.getResourceId())
                .statusCode(entry.getStatusCode()).ipAddress(entry.getIpAddress())
                .createdAt(LocalDateTime.now())
                .build();
    }
}
