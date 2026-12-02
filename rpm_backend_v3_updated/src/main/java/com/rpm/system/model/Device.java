package com.rpm.system.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "devices")
public class Device {

    @Id
    @Column(name = "device_id", length = 20)
    private String deviceId;

    @Column(name = "patient_id", length = 20)
    private String patientId;

    @Column(length = 20)
    private String status = "ONLINE"; // ONLINE, OFFLINE

    @Column(name = "battery_level")
    private Integer batteryLevel = 100;

    @Column(name = "readings_sent_today")
    private Integer readingsSentToday = 0;

    @Column(name = "last_data_sent")
    private LocalDateTime lastDataSent;

    @Column(name = "device_type", length = 50)
    private String deviceType = "Wearable Vitals Monitor";

    // Comma-separated sensor keys (heartRate, bloodPressure, oxygenLevel,
    // temperature, respiratoryRate, bloodGlucose) that an admin has manually
    // switched off for this patient's device - e.g. "heartRate,oxygenLevel".
    // Empty/null means every sensor channel is enabled.
    @Column(name = "disabled_sensors", length = 255)
    private String disabledSensors = "";

    public Device() {}

    public String getDeviceId() { return deviceId; }
    public void setDeviceId(String deviceId) { this.deviceId = deviceId; }

    public String getPatientId() { return patientId; }
    public void setPatientId(String patientId) { this.patientId = patientId; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public Integer getBatteryLevel() { return batteryLevel; }
    public void setBatteryLevel(Integer batteryLevel) { this.batteryLevel = batteryLevel; }

    public Integer getReadingsSentToday() { return readingsSentToday; }
    public void setReadingsSentToday(Integer readingsSentToday) { this.readingsSentToday = readingsSentToday; }

    public LocalDateTime getLastDataSent() { return lastDataSent; }
    public void setLastDataSent(LocalDateTime lastDataSent) { this.lastDataSent = lastDataSent; }

    public String getDeviceType() { return deviceType; }
    public void setDeviceType(String deviceType) { this.deviceType = deviceType; }

    public String getDisabledSensors() { return disabledSensors; }
    public void setDisabledSensors(String disabledSensors) { this.disabledSensors = disabledSensors; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final Device d = new Device();
        public Builder deviceId(String v) { d.deviceId = v; return this; }
        public Builder patientId(String v) { d.patientId = v; return this; }
        public Builder status(String v) { d.status = v; return this; }
        public Builder batteryLevel(Integer v) { d.batteryLevel = v; return this; }
        public Builder readingsSentToday(Integer v) { d.readingsSentToday = v; return this; }
        public Builder lastDataSent(LocalDateTime v) { d.lastDataSent = v; return this; }
        public Builder deviceType(String v) { d.deviceType = v; return this; }
        public Builder disabledSensors(String v) { d.disabledSensors = v; return this; }
        public Device build() { return d; }
    }
}
