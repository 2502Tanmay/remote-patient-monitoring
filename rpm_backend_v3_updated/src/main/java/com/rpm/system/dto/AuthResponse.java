package com.rpm.system.dto;

public class AuthResponse {
    private String token;
    private String username;
    private String fullName;
    private String role;
    private String specialization;

    public AuthResponse() {}

    public AuthResponse(String token, String username, String fullName, String role, String specialization) {
        this.token = token;
        this.username = username;
        this.fullName = fullName;
        this.role = role;
        this.specialization = specialization;
    }

    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getSpecialization() { return specialization; }
    public void setSpecialization(String specialization) { this.specialization = specialization; }
}
