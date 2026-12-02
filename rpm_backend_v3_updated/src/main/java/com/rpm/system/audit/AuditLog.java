package com.rpm.system.audit;

import jakarta.persistence.*;

import java.time.LocalDateTime;

/** One recorded PHI access/mutation: who did what, to which resource, when. */
@Entity
@Table(name = "audit_logs", indexes = {
        @Index(name = "idx_audit_created_at", columnList = "created_at"),
        @Index(name = "idx_audit_username", columnList = "username")
})
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 50)
    private String username;

    @Column(length = 20)
    private String role;

    @Column(length = 10)
    private String method;

    @Column(length = 255)
    private String path;

    @Column(name = "resource_type", length = 40)
    private String resourceType;

    @Column(name = "resource_id", length = 60)
    private String resourceId;

    @Column(name = "status_code")
    private Integer statusCode;

    @Column(name = "ip_address", length = 64)
    private String ipAddress;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    public Long getId() { return id; }
    public String getUsername() { return username; }
    public String getRole() { return role; }
    public String getMethod() { return method; }
    public String getPath() { return path; }
    public String getResourceType() { return resourceType; }
    public String getResourceId() { return resourceId; }
    public Integer getStatusCode() { return statusCode; }
    public String getIpAddress() { return ipAddress; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final AuditLog a = new AuditLog();
        public Builder username(String v) { a.username = v; return this; }
        public Builder role(String v) { a.role = v; return this; }
        public Builder method(String v) { a.method = v; return this; }
        public Builder path(String v) { a.path = v; return this; }
        public Builder resourceType(String v) { a.resourceType = v; return this; }
        public Builder resourceId(String v) { a.resourceId = v; return this; }
        public Builder statusCode(Integer v) { a.statusCode = v; return this; }
        public Builder ipAddress(String v) { a.ipAddress = v; return this; }
        public Builder createdAt(LocalDateTime v) { a.createdAt = v; return this; }
        public AuditLog build() { return a; }
    }
}
