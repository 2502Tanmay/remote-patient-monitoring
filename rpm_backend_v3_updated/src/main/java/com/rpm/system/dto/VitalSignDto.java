package com.rpm.system.dto;

import java.time.LocalDateTime;

public class VitalSignDto {
    private String patientId;
    private Integer heartRate;
    private String bloodPressure;
    private Double oxygenLevel;
    private Double temperature;
    private Integer respiratoryRate;
    private Double bloodGlucose;
    private LocalDateTime recordedAt;

    public VitalSignDto() {}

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
        private final VitalSignDto d = new VitalSignDto();
        public Builder patientId(String v) { d.patientId = v; return this; }
        public Builder heartRate(Integer v) { d.heartRate = v; return this; }
        public Builder bloodPressure(String v) { d.bloodPressure = v; return this; }
        public Builder oxygenLevel(Double v) { d.oxygenLevel = v; return this; }
        public Builder temperature(Double v) { d.temperature = v; return this; }
        public Builder respiratoryRate(Integer v) { d.respiratoryRate = v; return this; }
        public Builder bloodGlucose(Double v) { d.bloodGlucose = v; return this; }
        public Builder recordedAt(LocalDateTime v) { d.recordedAt = v; return this; }
        public VitalSignDto build() { return d; }
    }
}
