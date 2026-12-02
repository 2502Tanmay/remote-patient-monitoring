package com.rpm.system.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "patients")
public class Patient {

    @Id
    @Column(name = "patient_id", length = 20)
    private String patientId;

    @Column(name = "patient_name", length = 100)
    private String patientName;

    private Integer age;

    @Column(length = 20)
    private String gender;

    @Column(name = "bed_number", length = 20)
    private String bedNumber;

    @Column(name = "disease_type", length = 100)
    private String diseaseType;

    @Column(name = "blood_group", length = 10)
    private String bloodGroup;

    @Column(length = 30)
    private String phone;

    @Column(length = 255)
    private String address;

    @Column(name = "assigned_doctor", length = 100)
    private String assignedDoctor;

    @Column(name = "assigned_nurse", length = 100)
    private String assignedNurse;

    @Column(length = 20)
    private String status = "ACTIVE"; // ACTIVE, DISCHARGED

    @Column(name = "risk_level", length = 20)
    private String riskLevel = "Normal"; // Normal, Warning, Critical

    @Column(name = "device_active")
    private Boolean deviceActive = true;

    @Column(name = "activity_status", length = 30)
    private String activityStatus = "RESTING";

    @Column(name = "admitted_at")
    private LocalDateTime admittedAt;

    @Column(name = "discharged_at")
    private LocalDateTime dischargedAt;

    public Patient() {}

    // ---- Getters & Setters ----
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

    public String getBloodGroup() { return bloodGroup; }
    public void setBloodGroup(String bloodGroup) { this.bloodGroup = bloodGroup; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getAssignedDoctor() { return assignedDoctor; }
    public void setAssignedDoctor(String assignedDoctor) { this.assignedDoctor = assignedDoctor; }

    public String getAssignedNurse() { return assignedNurse; }
    public void setAssignedNurse(String assignedNurse) { this.assignedNurse = assignedNurse; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getRiskLevel() { return riskLevel; }
    public void setRiskLevel(String riskLevel) { this.riskLevel = riskLevel; }

    public Boolean getDeviceActive() { return deviceActive; }
    public void setDeviceActive(Boolean deviceActive) { this.deviceActive = deviceActive; }

    public String getActivityStatus() { return activityStatus; }
    public void setActivityStatus(String activityStatus) { this.activityStatus = activityStatus; }

    public LocalDateTime getAdmittedAt() { return admittedAt; }
    public void setAdmittedAt(LocalDateTime admittedAt) { this.admittedAt = admittedAt; }

    public LocalDateTime getDischargedAt() { return dischargedAt; }
    public void setDischargedAt(LocalDateTime dischargedAt) { this.dischargedAt = dischargedAt; }

    // ---- Builder ----
    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final Patient p = new Patient();
        public Builder patientId(String v) { p.patientId = v; return this; }
        public Builder patientName(String v) { p.patientName = v; return this; }
        public Builder age(Integer v) { p.age = v; return this; }
        public Builder gender(String v) { p.gender = v; return this; }
        public Builder bedNumber(String v) { p.bedNumber = v; return this; }
        public Builder diseaseType(String v) { p.diseaseType = v; return this; }
        public Builder bloodGroup(String v) { p.bloodGroup = v; return this; }
        public Builder phone(String v) { p.phone = v; return this; }
        public Builder address(String v) { p.address = v; return this; }
        public Builder assignedDoctor(String v) { p.assignedDoctor = v; return this; }
        public Builder assignedNurse(String v) { p.assignedNurse = v; return this; }
        public Builder status(String v) { p.status = v; return this; }
        public Builder riskLevel(String v) { p.riskLevel = v; return this; }
        public Builder deviceActive(Boolean v) { p.deviceActive = v; return this; }
        public Builder activityStatus(String v) { p.activityStatus = v; return this; }
        public Builder admittedAt(LocalDateTime v) { p.admittedAt = v; return this; }
        public Builder dischargedAt(LocalDateTime v) { p.dischargedAt = v; return this; }
        public Patient build() { return p; }
    }
}
