package com.rpm.system.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "vital_signs", indexes = {
        // Every dashboard/history query filters by patient and sorts by time.
        @Index(name = "idx_vitals_patient_recorded", columnList = "patient_id, recorded_at"),
        @Index(name = "idx_vitals_recorded", columnList = "recorded_at")
})
public class VitalSign {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id", length = 20, nullable = false)
    private String patientId;

    @Column(name = "heart_rate")
    private Integer heartRate;

    @Column(name = "blood_pressure", length = 20)
    private String bloodPressure;

    @Column(name = "oxygen_level")
    private Double oxygenLevel;

    private Double temperature;

    @Column(name = "respiratory_rate")
    private Integer respiratoryRate;

    @Column(name = "blood_glucose")
    private Double bloodGlucose;

    @Column(name = "recorded_at")
    private LocalDateTime recordedAt;

    public VitalSign() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getPatientId() { return patientId; }
    public void setPatientId(String patientId) { this.patientId = patientId; }

    public Integer getHeartRate() { return heartRate; }
    public void setHeartRate(Integer heartRate) { this.heartRate = heartRate; }

    public String getBloodPressure() { return bloodPressure; }
    public void setBloodPressure(String bloodPressure) { this.bloodPressure = bloodPressure; }

    public Double getOxygenLevel() { return oxygenLevel; }
    public void setOxygenLevel(Double oxygenLevel) { this.oxygenLevel = oxygenLevel; }

    public Double getTemperature() { return temperature; }
    public void setTemperature(Double temperature) { this.temperature = temperature; }

    public Integer getRespiratoryRate() { return respiratoryRate; }
    public void setRespiratoryRate(Integer respiratoryRate) { this.respiratoryRate = respiratoryRate; }

    public Double getBloodGlucose() { return bloodGlucose; }
    public void setBloodGlucose(Double bloodGlucose) { this.bloodGlucose = bloodGlucose; }

    public LocalDateTime getRecordedAt() { return recordedAt; }
    public void setRecordedAt(LocalDateTime recordedAt) { this.recordedAt = recordedAt; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final VitalSign v = new VitalSign();
        public Builder patientId(String x) { v.patientId = x; return this; }
        public Builder heartRate(Integer x) { v.heartRate = x; return this; }
        public Builder bloodPressure(String x) { v.bloodPressure = x; return this; }
        public Builder oxygenLevel(Double x) { v.oxygenLevel = x; return this; }
        public Builder temperature(Double x) { v.temperature = x; return this; }
        public Builder respiratoryRate(Integer x) { v.respiratoryRate = x; return this; }
        public Builder bloodGlucose(Double x) { v.bloodGlucose = x; return this; }
        public Builder recordedAt(LocalDateTime x) { v.recordedAt = x; return this; }
        public VitalSign build() { return v; }
    }
}
