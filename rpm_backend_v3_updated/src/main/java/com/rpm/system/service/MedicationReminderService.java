package com.rpm.system.service;

import com.rpm.system.model.MedicationReminder;
import com.rpm.system.repository.MedicationReminderRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class MedicationReminderService {

    private final MedicationReminderRepository reminderRepository;

    public MedicationReminderService(MedicationReminderRepository reminderRepository) {
        this.reminderRepository = reminderRepository;
    }

    public MedicationReminder createReminder(MedicationReminder reminder) {
        return reminderRepository.save(reminder);
    }

    public List<MedicationReminder> getForPatient(String patientId) {
        return reminderRepository.findByPatientIdOrderByReminderTimeAsc(patientId);
    }

    public List<MedicationReminder> getPending() {
        return reminderRepository.findByCompletedFalseOrderByReminderTimeAsc();
    }

    public MedicationReminder markCompleted(Long id) {
        MedicationReminder r = reminderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Reminder not found: " + id));
        r.setCompleted(true);
        return reminderRepository.save(r);
    }

    public void delete(Long id) {
        reminderRepository.deleteById(id);
    }

    public Map<String, Object> getSummary() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        LocalDateTime endOfDay = startOfDay.plusDays(1);
        List<MedicationReminder> all = reminderRepository.findAll();

        long today = all.stream().filter(r -> r.getReminderTime() != null
                && !r.getReminderTime().isBefore(startOfDay) && r.getReminderTime().isBefore(endOfDay)).count();
        long upcoming = all.stream().filter(r -> !Boolean.TRUE.equals(r.getCompleted())
                && r.getReminderTime() != null && r.getReminderTime().isAfter(now)).count();
        long completed = all.stream().filter(r -> Boolean.TRUE.equals(r.getCompleted())).count();
        long missed = all.stream().filter(r -> !Boolean.TRUE.equals(r.getCompleted())
                && r.getReminderTime() != null && r.getReminderTime().isBefore(now)).count();

        return Map.of("today", today, "upcoming", upcoming, "completed", completed, "missed", missed);
    }

    public List<MedicationReminder> getUpcoming() {
        LocalDateTime now = LocalDateTime.now();
        return reminderRepository.findAll().stream()
                .filter(r -> !Boolean.TRUE.equals(r.getCompleted())
                        && r.getReminderTime() != null && r.getReminderTime().isAfter(now))
                .sorted((a, b) -> a.getReminderTime().compareTo(b.getReminderTime()))
                .toList();
    }

    public List<MedicationReminder> getMissed() {
        LocalDateTime now = LocalDateTime.now();
        return reminderRepository.findAll().stream()
                .filter(r -> !Boolean.TRUE.equals(r.getCompleted())
                        && r.getReminderTime() != null && r.getReminderTime().isBefore(now))
                .sorted((a, b) -> b.getReminderTime().compareTo(a.getReminderTime()))
                .toList();
    }
}
