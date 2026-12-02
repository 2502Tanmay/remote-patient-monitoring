package com.rpm.system.dto;

public class PatientDashboardDto {
    private String patientId;
    private String patientName;
    private Integer age;
    private String gender;
    private String bedNumber;
    private String diseaseType;
    private String activityStatus;
    private Boolean deviceActive;
    private VitalSignDto latestVitals;
    private String healthStatus; // Normal, Warning, Critical
    private Long activeAlertCount;
    private String assignedDoctor;
    private String assignedNurse;
    private String status; // ACTIVE, DISCHARGED

    public PatientDashboardDto() {}

    public String getPatientId() { return patientId; }
    public void setPatientId(String patientId) { this.patientId = patientId; }

    public String getPatientName() { return patientName; }
    public void setPatientName(String patientName) { this.patientName = patientName; }

    public Integer getAge() { return age; }
    public void setAge(Integer age) { this.age = age; }

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }

    public String getBedNumber() { return bedNumber; }
    public void setBedNumber(String bedNumber) { this.bedNumber = bedNumber; }

    public String getDiseaseType() { return diseaseType; }
    public void setDiseaseType(String diseaseType) { this.diseaseType = diseaseType; }

    public String getActivityStatus() { return activityStatus; }
    public void setActivityStatus(String activityStatus) { this.activityStatus = activityStatus; }

    public Boolean getDeviceActive() { return deviceActive; }
    public void setDeviceActive(Boolean deviceActive) { this.deviceActive = deviceActive; }

    public VitalSignDto getLatestVitals() { return latestVitals; }
    public void setLatestVitals(VitalSignDto latestVitals) { this.latestVitals = latestVitals; }

    public String getHealthStatus() { return healthStatus; }
    public void setHealthStatus(String healthStatus) { this.healthStatus = healthStatus; }

    public Long getActiveAlertCount() { return activeAlertCount; }
    public void setActiveAlertCount(Long activeAlertCount) { this.activeAlertCount = activeAlertCount; }

    public String getAssignedDoctor() { return assignedDoctor; }
    public void setAssignedDoctor(String assignedDoctor) { this.assignedDoctor = assignedDoctor; }

    public String getAssignedNurse() { return assignedNurse; }
    public void setAssignedNurse(String assignedNurse) { this.assignedNurse = assignedNurse; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final PatientDashboardDto d = new PatientDashboardDto();
        public Builder patientId(String v) { d.patientId = v; return this; }
        public Builder patientName(String v) { d.patientName = v; return this; }
        public Builder age(Integer v) { d.age = v; return this; }
        public Builder gender(String v) { d.gender = v; return this; }
        public Builder bedNumber(String v) { d.bedNumber = v; return this; }
        public Builder diseaseType(String v) { d.diseaseType = v; return this; }
        public Builder activityStatus(String v) { d.activityStatus = v; return this; }
        public Builder deviceActive(Boolean v) { d.deviceActive = v; return this; }
        public Builder latestVitals(VitalSignDto v) { d.latestVitals = v; return this; }
        public Builder healthStatus(String v) { d.healthStatus = v; return this; }
        public Builder activeAlertCount(Long v) { d.activeAlertCount = v; return this; }
        public Builder assignedDoctor(String v) { d.assignedDoctor = v; return this; }
        public Builder assignedNurse(String v) { d.assignedNurse = v; return this; }
        public Builder status(String v) { d.status = v; return this; }
        public PatientDashboardDto build() { return d; }
    }
}
