package com.rpm.system.dto;

import jakarta.validation.constraints.Size;

public class UpdateUserRequest {

    @Size(min = 1, max = 100, message = "fullName must be 1-100 characters")
    private String fullName;

    @Size(max = 100, message = "specialization must be at most 100 characters")
    private String specialization;

    // Optional - leave blank/null to keep the existing password.
    @Size(min = 6, max = 200, message = "password must be at least 6 characters")
    private String password;

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getSpecialization() { return specialization; }
    public void setSpecialization(String specialization) { this.specialization = specialization; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}
