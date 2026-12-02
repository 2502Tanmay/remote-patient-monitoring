package com.rpm.system.controller;

import com.rpm.system.model.Alert;
import com.rpm.system.repository.AlertRepository;
import com.rpm.system.security.PatientAccessService;
import com.rpm.system.service.AlertEngineService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/alerts")
public class AlertController {

    private final AlertRepository alertRepository;
    private final AlertEngineService alertEngineService;
    private final PatientAccessService accessService;

    public AlertController(AlertRepository alertRepository, AlertEngineService alertEngineService,
                           PatientAccessService accessService) {
        this.alertRepository = alertRepository;
        this.alertEngineService = alertEngineService;
        this.accessService = accessService;
    }

    @GetMapping
    public List<Alert> getAll(
            @RequestParam(required = false) String severity,
            @RequestParam(required = false) String status) {
        Set<String> visibleIds = accessService.accessiblePatientIds();
        return alertRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(a -> visibleIds.contains(a.getPatientId()))
                .filter(a -> severity == null || severity.isBlank() || "All".equalsIgnoreCase(severity)
                        || severity.equalsIgnoreCase(a.getSeverity()))
                .filter(a -> {
                    if (status == null || status.isBlank() || "All".equalsIgnoreCase(status)) return true;
                    boolean wantAck = "Acknowledged".equalsIgnoreCase(status);
                    return wantAck == Boolean.TRUE.equals(a.getAcknowledged());
                })
                .toList();
    }

    @GetMapping("/{patientId}")
    public List<Alert> getForPatient(@PathVariable String patientId) {
        accessService.requireAccess(patientId);
        return alertRepository.findByPatientIdOrderByCreatedAtDesc(patientId);
    }

    @GetMapping("/summary/today")
    public Map<String, Object> todaySummary() {
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        Set<String> visibleIds = accessService.accessiblePatientIds();
        List<Alert> all = alertRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(a -> visibleIds.contains(a.getPatientId()))
                .toList();
        long today = all.stream().filter(a -> a.getCreatedAt() != null && a.getCreatedAt().isAfter(startOfDay)).count();
        long critical = all.stream().filter(a -> "CRITICAL".equals(a.getSeverity())
                && !Boolean.TRUE.equals(a.getAcknowledged())).count();
        long unacknowledged = all.stream().filter(a -> !Boolean.TRUE.equals(a.getAcknowledged())).count();
        return Map.of(
                "todaysAlerts", today,
                "criticalAlerts", critical,
                "unacknowledged", unacknowledged
        );
    }

    @PatchMapping("/{id}/acknowledge")
    public ResponseEntity<Alert> acknowledge(@PathVariable Long id) {
        return alertRepository.findById(id).map(a -> {
            accessService.requireAccess(a.getPatientId());
            a.setAcknowledged(true);
            Alert saved = alertRepository.save(a);
            alertEngineService.recomputeRisk(a.getPatientId());
            return ResponseEntity.ok(saved);
        }).orElse(ResponseEntity.notFound().build());
    }
}
