package com.rpm.system.repository;

import com.rpm.system.model.HealthReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HealthReportRepository extends JpaRepository<HealthReport, Long> {

    List<HealthReport> findByPatientIdOrderByGeneratedAtDesc(String patientId);
}
