package com.rpm.system.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "medication_reminders")
public class MedicationReminder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id", length = 20, nullable = false)
    private String patientId;

    @Column(name = "medication_name", length = 100)
    private String medicationName;

    @Column(name = "reminder_time")
    private LocalDateTime reminderTime;

    @Column(name = "reminder_type", length = 30)
    private String reminderType = "MEDICATION"; // MEDICATION, APPOINTMENT, FOLLOW_UP

    private Boolean completed = false;

    @Column(length = 255)
    private String message;

    public MedicationReminder() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getPatientId() { return patientId; }
    public void setPatientId(String patientId) { this.patientId = patientId; }

    public String getMedicationName() { return medicationName; }
    public void setMedicationName(String medicationName) { this.medicationName = medicationName; }

    public LocalDateTime getReminderTime() { return reminderTime; }
    public void setReminderTime(LocalDateTime reminderTime) { this.reminderTime = reminderTime; }

    public String getReminderType() { return reminderType; }
    public void setReminderType(String reminderType) { this.reminderType = reminderType; }

    public Boolean getCompleted() { return completed; }
    public void setCompleted(Boolean completed) { this.completed = completed; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final MedicationReminder r = new MedicationReminder();
        public Builder patientId(String v) { r.patientId = v; return this; }
        public Builder medicationName(String v) { r.medicationName = v; return this; }
        public Builder reminderTime(LocalDateTime v) { r.reminderTime = v; return this; }
        public Builder reminderType(String v) { r.reminderType = v; return this; }
        public Builder completed(Boolean v) { r.completed = v; return this; }
        public Builder message(String v) { r.message = v; return this; }
        public MedicationReminder build() { return r; }
    }
}
