package com.rpm.system.controller;

import com.rpm.system.model.MedicationReminder;
import com.rpm.system.repository.MedicationReminderRepository;
import com.rpm.system.security.PatientAccessService;
import com.rpm.system.service.MedicationReminderService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/reminders")
public class MedicationReminderController {

    private final MedicationReminderService reminderService;
    private final MedicationReminderRepository reminderRepository;
    private final PatientAccessService accessService;

    public MedicationReminderController(MedicationReminderService reminderService,
                                        MedicationReminderRepository reminderRepository,
                                        PatientAccessService accessService) {
        this.reminderService = reminderService;
        this.reminderRepository = reminderRepository;
        this.accessService = accessService;
    }

    @PostMapping
    public MedicationReminder create(@RequestBody MedicationReminder reminder) {
        if (reminder.getPatientId() == null || reminder.getPatientId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "patientId is required");
        }
        accessService.requireAccess(reminder.getPatientId());
        return reminderService.createReminder(reminder);
    }

    @GetMapping("/{patientId}")
    public List<MedicationReminder> forPatient(@PathVariable String patientId) {
        accessService.requireAccess(patientId);
        return reminderService.getForPatient(patientId);
    }

    @GetMapping("/pending/all")
    public List<MedicationReminder> pending() {
        Set<String> ids = accessService.accessiblePatientIds();
        return reminderService.getPending().stream()
                .filter(r -> ids.contains(r.getPatientId())).toList();
    }

    @GetMapping("/summary")
    public Map<String, Object> summary() {
        return reminderService.getSummary();
    }

    @GetMapping("/upcoming/all")
    public List<MedicationReminder> upcoming() {
        Set<String> ids = accessService.accessiblePatientIds();
        return reminderService.getUpcoming().stream()
                .filter(r -> ids.contains(r.getPatientId())).toList();
    }

    @GetMapping("/missed/all")
    public List<MedicationReminder> missed() {
        Set<String> ids = accessService.accessiblePatientIds();
        return reminderService.getMissed().stream()
                .filter(r -> ids.contains(r.getPatientId())).toList();
    }

    @PatchMapping("/{id}/complete")
    public MedicationReminder complete(@PathVariable Long id) {
        requireReminderAccess(id);
        return reminderService.markCompleted(id);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        requireReminderAccess(id);
        reminderService.delete(id);
    }

    private void requireReminderAccess(Long id) {
        MedicationReminder reminder = reminderRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "No such reminder: " + id));
        accessService.requireAccess(reminder.getPatientId());
    }
}
