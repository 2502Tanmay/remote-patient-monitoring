package com.rpm.system.repository;

import com.rpm.system.model.Patient;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PatientRepository extends JpaRepository<Patient, String> {

    List<Patient> findByPatientNameContainingIgnoreCase(String name);

    List<Patient> findByStatus(String status);

    List<Patient> findByStatusOrderByDischargedAtDesc(String status);

    List<Patient> findByRiskLevel(String riskLevel);

    List<Patient> findByStatusAndRiskLevel(String status, String riskLevel);
}
