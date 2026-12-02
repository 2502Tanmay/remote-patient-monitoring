package com.rpm.system.service;

import com.rpm.system.model.Alert;
import com.rpm.system.model.HealthReport;
import com.rpm.system.model.VitalSign;
import com.rpm.system.repository.AlertRepository;
import com.rpm.system.repository.HealthReportRepository;
import com.rpm.system.repository.VitalSignRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class HealthAnalyticsService {

    private final VitalSignRepository vitalSignRepository;
    private final AlertRepository alertRepository;
    private final HealthReportRepository healthReportRepository;

    public HealthAnalyticsService(VitalSignRepository vitalSignRepository,
                                   AlertRepository alertRepository,
                                   HealthReportRepository healthReportRepository) {
        this.vitalSignRepository = vitalSignRepository;
        this.alertRepository = alertRepository;
        this.healthReportRepository = healthReportRepository;
    }

    public Map<String, Object> getHeartRateTrend(String patientId) {
        LocalDateTime weekAgo = LocalDateTime.now().minusDays(7);
        List<VitalSign> recent = vitalSignRepository
                .findByPatientIdAndRecordedAtAfterOrderByRecordedAtAsc(patientId, weekAgo);

        if (recent.size() < 2) {
            return Map.of("trend", 0.0, "direction", "STABLE", "sampleSize", recent.size());
        }

        double first = recent.get(0).getHeartRate();
        double last = recent.get(recent.size() - 1).getHeartRate();
        double pctChange = ((last - first) / first) * 100.0;

        String direction = pctChange > 2 ? "INCREASING" : pctChange < -2 ? "DECREASING" : "STABLE";

        return Map.of(
                "trend", Math.round(pctChange * 100.0) / 100.0,
                "direction", direction,
                "sampleSize", recent.size()
        );
    }

    public HealthReport assessRisk(String patientId) {
        LocalDateTime weekAgo = LocalDateTime.now().minusDays(7);
        List<VitalSign> recent = vitalSignRepository
                .findByPatientIdAndRecordedAtAfterOrderByRecordedAtAsc(patientId, weekAgo);
        List<Alert> alerts = alertRepository.findByPatientIdOrderByCreatedAtDesc(patientId);

        long criticalAlertCount = alerts.stream()
                .filter(a -> "CRITICAL".equals(a.getSeverity()))
                .count();

        long highBpCount = alerts.stream()
                .filter(a -> "HIGH_BLOOD_PRESSURE".equals(a.getAlertType()))
                .count();

        long lowOxygenCount = alerts.stream()
                .filter(a -> "LOW_OXYGEN".equals(a.getAlertType()))
                .count();

        String riskLevel;
        String recommendation;

        if (criticalAlertCount >= 3 || lowOxygenCount >= 2) {
            riskLevel = "High";
            recommendation = "Immediate clinical review recommended. Multiple critical readings detected.";
        } else if (highBpCount >= 2 || criticalAlertCount >= 1) {
            riskLevel = "Medium";
            recommendation = "Monitor blood pressure closely and consult physician.";
        } else {
            riskLevel = "Low";
            recommendation = "Continue routine monitoring. No immediate concerns.";
        }

        double hrTrend = 0.0;
        if (recent.size() >= 2) {
            double first = recent.get(0).getHeartRate();
            double last = recent.get(recent.size() - 1).getHeartRate();
            hrTrend = Math.round(((last - first) / first) * 10000.0) / 100.0;
        }

        HealthReport report = HealthReport.builder()
                .patientId(patientId)
                .riskLevel(riskLevel)
                .recommendation(recommendation)
                .heartRateTrend(hrTrend)
                .generatedAt(LocalDateTime.now())
                .build();

        return healthReportRepository.save(report);
    }

    public List<HealthReport> getReportHistory(String patientId) {
        return healthReportRepository.findByPatientIdOrderByGeneratedAtDesc(patientId);
    }
}
