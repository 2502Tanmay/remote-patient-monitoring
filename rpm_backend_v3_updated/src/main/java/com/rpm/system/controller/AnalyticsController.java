package com.rpm.system.controller;

import com.rpm.system.model.HealthReport;
import com.rpm.system.security.PatientAccessService;
import com.rpm.system.service.HealthAnalyticsService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final HealthAnalyticsService analyticsService;
    private final PatientAccessService accessService;

    public AnalyticsController(HealthAnalyticsService analyticsService,
                               PatientAccessService accessService) {
        this.analyticsService = analyticsService;
        this.accessService = accessService;
    }

    @GetMapping("/{patientId}/trend")
    public Map<String, Object> heartRateTrend(@PathVariable String patientId) {
        accessService.requireAccess(patientId);
        return analyticsService.getHeartRateTrend(patientId);
    }

    @PostMapping("/{patientId}/risk-assessment")
    public HealthReport assessRisk(@PathVariable String patientId) {
        accessService.requireAccess(patientId);
        return analyticsService.assessRisk(patientId);
    }

    @GetMapping("/{patientId}/reports")
    public List<HealthReport> reportHistory(@PathVariable String patientId) {
        accessService.requireAccess(patientId);
        return analyticsService.getReportHistory(patientId);
    }
}
