package com.rpm.system.dto;

public class AssignDoctorRequest {
    private String doctorFullName; // pass null/blank to unassign

    public String getDoctorFullName() { return doctorFullName; }
    public void setDoctorFullName(String doctorFullName) { this.doctorFullName = doctorFullName; }
}
