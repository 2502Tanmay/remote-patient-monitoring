package com.rpm.system.repository;

import com.rpm.system.model.Alert;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface AlertRepository extends JpaRepository<Alert, Long> {

    List<Alert> findByPatientIdOrderByCreatedAtDesc(String patientId);

    List<Alert> findAllByOrderByCreatedAtDesc();

    List<Alert> findBySeverityOrderByCreatedAtDesc(String severity);

    long countBySeverity(String severity);

    long countByAcknowledgedFalse();

    /** Used to debounce repeat alerts for the same patient/vital in a short window. */
    boolean existsByPatientIdAndAlertTypeAndAcknowledgedFalseAndCreatedAtAfter(
            String patientId, String alertType, LocalDateTime after);

    @Modifying
    @Query("delete from Alert a where a.createdAt < :cutoff")
    int deleteByCreatedAtBefore(@Param("cutoff") LocalDateTime cutoff);
}
