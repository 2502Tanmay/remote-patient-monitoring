package com.rpm.system.repository;

import com.rpm.system.model.MedicationReminder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MedicationReminderRepository extends JpaRepository<MedicationReminder, Long> {

    List<MedicationReminder> findByPatientIdOrderByReminderTimeAsc(String patientId);

    List<MedicationReminder> findByCompletedFalseOrderByReminderTimeAsc();
}
