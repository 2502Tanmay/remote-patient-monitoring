package com.rpm.system.repository;

import com.rpm.system.model.VitalSign;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface VitalSignRepository extends JpaRepository<VitalSign, Long> {

    List<VitalSign> findByPatientIdOrderByRecordedAtDesc(String patientId);

    List<VitalSign> findByPatientIdAndRecordedAtAfterOrderByRecordedAtAsc(String patientId, LocalDateTime after);

    VitalSign findFirstByPatientIdOrderByRecordedAtDesc(String patientId);

    List<VitalSign> findTop50ByPatientIdOrderByRecordedAtDesc(String patientId);

    /**
     * Hourly buckets for long-range charts. Aggregating in the database keeps
     * the payload small even when a patient has tens of thousands of rows.
     * Columns: bucket, avgHeartRate, minHeartRate, maxHeartRate, avgOxygen, avgTemp.
     */
    @Query(value = "SELECT DATE_FORMAT(recorded_at, '%Y-%m-%d %H:00:00') AS bucket, "
            + "AVG(heart_rate), MIN(heart_rate), MAX(heart_rate), AVG(oxygen_level), AVG(temperature) "
            + "FROM vital_signs WHERE patient_id = :patientId AND recorded_at >= :since "
            + "GROUP BY DATE_FORMAT(recorded_at, '%Y-%m-%d %H:00:00') "
            + "ORDER BY DATE_FORMAT(recorded_at, '%Y-%m-%d %H:00:00')", nativeQuery = true)
    List<Object[]> aggregateHourly(@Param("patientId") String patientId,
                                   @Param("since") LocalDateTime since);

    @Modifying
    @Query("delete from VitalSign v where v.recordedAt < :cutoff")
    int deleteByRecordedAtBefore(@Param("cutoff") LocalDateTime cutoff);
}
