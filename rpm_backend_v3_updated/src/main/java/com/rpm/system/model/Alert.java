package com.rpm.system.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "alerts", indexes = {
        @Index(name = "idx_alerts_patient_created", columnList = "patient_id, created_at"),
        @Index(name = "idx_alerts_acknowledged", columnList = "acknowledged"),
        @Index(name = "idx_alerts_created", columnList = "created_at")
})
public class Alert {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id", length = 20, nullable = false)
    private String patientId;

    @Column(name = "alert_type", length = 50)
    private String alertType;

    @Column(length = 20)
    private String severity = "WARNING"; // WARNING, CRITICAL, INFO

    @Column(length = 255)
    private String message;

    @Column(name = "acknowledged")
    private Boolean acknowledged = false;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    public Alert() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getPatientId() { return patientId; }
    public void setPatientId(String patientId) { this.patientId = patientId; }

    public String getAlertType() { return alertType; }
    public void setAlertType(String alertType) { this.alertType = alertType; }

    public String getSeverity() { return severity; }
    public void setSeverity(String severity) { this.severity = severity; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public Boolean getAcknowledged() { return acknowledged; }
    public void setAcknowledged(Boolean acknowledged) { this.acknowledged = acknowledged; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final Alert a = new Alert();
        public Builder patientId(String v) { a.patientId = v; return this; }
        public Builder alertType(String v) { a.alertType = v; return this; }
        public Builder severity(String v) { a.severity = v; return this; }
        public Builder message(String v) { a.message = v; return this; }
        public Builder acknowledged(Boolean v) { a.acknowledged = v; return this; }
        public Builder createdAt(LocalDateTime v) { a.createdAt = v; return this; }
        public Alert build() { return a; }
    }
}
