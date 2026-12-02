package com.rpm.system.service;

import com.rpm.system.model.VitalSign;
import com.rpm.system.repository.VitalSignRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class VitalSignService {

    private final VitalSignRepository vitalSignRepository;
    private final AlertEngineService alertEngineService;
    private final WebSocketNotificationService webSocketNotificationService;

    public VitalSignService(VitalSignRepository vitalSignRepository,
                            AlertEngineService alertEngineService,
                            WebSocketNotificationService webSocketNotificationService) {
        this.vitalSignRepository = vitalSignRepository;
        this.alertEngineService = alertEngineService;
        this.webSocketNotificationService = webSocketNotificationService;
    }

    public VitalSign recordVitals(VitalSign vitals) {
        if (vitals.getRecordedAt() == null) {
            vitals.setRecordedAt(LocalDateTime.now());
        }
        VitalSign saved = vitalSignRepository.save(vitals);

        // Push every newly saved reading to the live React UI.
        webSocketNotificationService.sendVital(saved);

        // AlertEngineService will push any generated alerts.
        alertEngineService.evaluate(saved);
        return saved;
    }

    public List<VitalSign> getHistory(String patientId) {
        return vitalSignRepository.findByPatientIdOrderByRecordedAtDesc(patientId);
    }

    public List<VitalSign> getRecent(String patientId, int limit) {
        return vitalSignRepository.findTop50ByPatientIdOrderByRecordedAtDesc(patientId);
    }

    public VitalSign getLatest(String patientId) {
        return vitalSignRepository.findFirstByPatientIdOrderByRecordedAtDesc(patientId);
    }

    public List<VitalSign> getSince(String patientId, LocalDateTime since) {
        return vitalSignRepository.findByPatientIdAndRecordedAtAfterOrderByRecordedAtAsc(patientId, since);
    }

    /**
     * Hourly averages for a patient, newest data within {@code hours}.
     * Aggregated in SQL so the response stays small for long ranges.
     */
    public List<Map<String, Object>> getHourlyAggregate(String patientId, int hours) {
        int safeHours = Math.max(1, Math.min(hours, 24 * 90));
        LocalDateTime since = LocalDateTime.now().minusHours(safeHours);
        List<Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : vitalSignRepository.aggregateHourly(patientId, since)) {
            Map<String, Object> bucket = new LinkedHashMap<>();
            bucket.put("bucket", row[0]);
            bucket.put("avgHeartRate", round(row[1]));
            bucket.put("minHeartRate", row[2]);
            bucket.put("maxHeartRate", row[3]);
            bucket.put("avgOxygenLevel", round(row[4]));
            bucket.put("avgTemperature", round(row[5]));
            result.add(bucket);
        }
        return result;
    }

    private Double round(Object value) {
        if (value == null) return null;
        if (value instanceof Number number) {
            return Math.round(number.doubleValue() * 10.0) / 10.0;
        }
        return null;
    }
}
