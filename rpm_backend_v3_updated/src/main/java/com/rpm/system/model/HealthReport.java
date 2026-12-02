package com.rpm.system.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "health_reports")
public class HealthReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id", length = 20, nullable = false)
    private String patientId;

    @Column(name = "risk_level", length = 20)
    private String riskLevel; // Low, Medium, High

    @Column(length = 255)
    private String recommendation;

    @Column(name = "heart_rate_trend")
    private Double heartRateTrend;

    @Column(name = "generated_at")
    private LocalDateTime generatedAt;

    public HealthReport() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getPatientId() { return patientId; }
    public void setPatientId(String patientId) { this.patientId = patientId; }

    public String getRiskLevel() { return riskLevel; }
    public void setRiskLevel(String riskLevel) { this.riskLevel = riskLevel; }

    public String getRecommendation() { return recommendation; }
    public void setRecommendation(String recommendation) { this.recommendation = recommendation; }

    public Double getHeartRateTrend() { return heartRateTrend; }
    public void setHeartRateTrend(Double heartRateTrend) { this.heartRateTrend = heartRateTrend; }

    public LocalDateTime getGeneratedAt() { return generatedAt; }
    public void setGeneratedAt(LocalDateTime generatedAt) { this.generatedAt = generatedAt; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final HealthReport h = new HealthReport();
        public Builder patientId(String v) { h.patientId = v; return this; }
        public Builder riskLevel(String v) { h.riskLevel = v; return this; }
        public Builder recommendation(String v) { h.recommendation = v; return this; }
        public Builder heartRateTrend(Double v) { h.heartRateTrend = v; return this; }
        public Builder generatedAt(LocalDateTime v) { h.generatedAt = v; return this; }
        public HealthReport build() { return h; }
    }
}
