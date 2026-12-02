package com.rpm.system.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * A login account for a Doctor, Nurse, or Simulator operator.
 * Multiple doctors and multiple nurses can each have their own account;
 * "role" gates which dashboard they're allowed into (see SecurityConfig).
 */
@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false, length = 50)
    private String username;

    @Column(nullable = false)
    private String password; // BCrypt-hashed, never plaintext

    @Column(name = "full_name", length = 100)
    private String fullName;

    @Column(length = 20, nullable = false)
    private String role; // DOCTOR, NURSE, SIMULATOR

    @Column(length = 100)
    private String specialization; // doctors only, e.g. "Cardiologist"

    @Column(name = "assigned_doctor", length = 100)
    private String assignedDoctor; // nurses only - full name of the doctor they're assigned to work under

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    public User() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getSpecialization() { return specialization; }
    public void setSpecialization(String specialization) { this.specialization = specialization; }

    public String getAssignedDoctor() { return assignedDoctor; }
    public void setAssignedDoctor(String assignedDoctor) { this.assignedDoctor = assignedDoctor; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final User u = new User();
        public Builder username(String v) { u.username = v; return this; }
        public Builder password(String v) { u.password = v; return this; }
        public Builder fullName(String v) { u.fullName = v; return this; }
        public Builder role(String v) { u.role = v; return this; }
        public Builder specialization(String v) { u.specialization = v; return this; }
        public Builder assignedDoctor(String v) { u.assignedDoctor = v; return this; }
        public Builder createdAt(LocalDateTime v) { u.createdAt = v; return this; }
        public User build() { return u; }
    }
}
