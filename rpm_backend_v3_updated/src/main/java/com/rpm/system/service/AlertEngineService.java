package com.rpm.system.service;

import com.rpm.system.model.Alert;
import com.rpm.system.model.VitalSign;
import com.rpm.system.repository.AlertRepository;
import com.rpm.system.repository.PatientRepository;
import com.rpm.system.repository.VitalSignRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class AlertEngineService {

    private final AlertRepository alertRepository;
    private final PatientRepository patientRepository;
    private final VitalSignRepository vitalSignRepository;
    private final MqttPublisherService mqttPublisherService;
    private final WebSocketNotificationService webSocketNotificationService;

    public AlertEngineService(AlertRepository alertRepository, PatientRepository patientRepository,
                               VitalSignRepository vitalSignRepository,
                               MqttPublisherService mqttPublisherService,
                               WebSocketNotificationService webSocketNotificationService) {
        this.alertRepository = alertRepository;
        this.patientRepository = patientRepository;
        this.vitalSignRepository = vitalSignRepository;
        this.mqttPublisherService = mqttPublisherService;
        this.webSocketNotificationService = webSocketNotificationService;
    }

    @Value("${app.thresholds.heart-rate-high:120}")
    private int heartRateHigh;

    @Value("${app.thresholds.oxygen-low:90}")
    private int oxygenLow;

    @Value("${app.thresholds.temperature-high:101.0}")
    private double temperatureHigh;

    @Value("${app.thresholds.bp-systolic-high:140}")
    private int bpSystolicHigh;

    @Value("${app.thresholds.bp-diastolic-high:90}")
    private int bpDiastolicHigh;

    @Value("${app.alerts.dedup-window-seconds:300}")
    private long dedupWindowSeconds;

    public List<Alert> evaluate(VitalSign v) {
        List<Alert> generated = new ArrayList<>();

        if (v.getHeartRate() != null && v.getHeartRate() > heartRateHigh) {
            generated.add(buildAlert(v.getPatientId(), "HIGH_HEART_RATE", "CRITICAL",
                    "Patient heart rate elevated: " + v.getHeartRate() + " BPM"));
        }

        if (v.getOxygenLevel() != null && v.getOxygenLevel() < oxygenLow) {
            generated.add(buildAlert(v.getPatientId(), "LOW_OXYGEN", "CRITICAL",
                    "Patient oxygen saturation below safe threshold: " + v.getOxygenLevel() + "%"));
        }

        if (v.getTemperature() != null && v.getTemperature() > temperatureHigh) {
            generated.add(buildAlert(v.getPatientId(), "FEVER", "WARNING",
                    "Patient temperature elevated: " + v.getTemperature() + "°F"));
        }

        if (v.getBloodPressure() != null && v.getBloodPressure().contains("/")) {
            try {
                String[] parts = v.getBloodPressure().split("/");
                int sys = Integer.parseInt(parts[0].trim());
                int dia = Integer.parseInt(parts[1].trim());
                if (sys > bpSystolicHigh || dia > bpDiastolicHigh) {
                    generated.add(buildAlert(v.getPatientId(), "HIGH_BLOOD_PRESSURE", "WARNING",
                            "Patient blood pressure elevated: " + v.getBloodPressure()));
                }
            } catch (NumberFormatException ignored) {
            }
        }

        if (v.getBloodGlucose() != null && (v.getBloodGlucose() > 180 || v.getBloodGlucose() < 70)) {
            generated.add(buildAlert(v.getPatientId(), "ABNORMAL_GLUCOSE", "WARNING",
                    "Patient blood glucose out of range: " + v.getBloodGlucose() + " mg/dL"));
        }

        // Debounce: the simulator emits a reading every few seconds, so without
        // this the same high-heart-rate alert is re-raised on every tick and
        // floods the alert feed. A new alert is only created when this patient
        // has no unacknowledged alert of the same type inside the window.
        List<Alert> fresh = generated.stream().filter(this::notRecentlyAlerted).toList();

        if (!fresh.isEmpty()) {
            alertRepository.saveAll(fresh);
            fresh.forEach(alert -> {
                mqttPublisherService.publishAlert(alert);
                webSocketNotificationService.sendAlert(alert);
            });
        }

        recomputeRisk(v.getPatientId());
        return fresh;
    }

    public Alert deviceOfflineAlert(String patientId) {
        Alert a = buildAlert(patientId, "DEVICE_OFFLINE", "WARNING",
                "Device connectivity lost for patient " + patientId);
        Alert saved = alertRepository.save(a);
        mqttPublisherService.publishAlert(saved);
        webSocketNotificationService.sendAlert(saved);
        return saved;
    }

    public Alert deviceReconnectedAlert(String patientId) {
        Alert a = buildAlert(patientId, "DEVICE_RECONNECTED", "INFO",
                "Device reconnected for patient " + patientId);
        Alert saved = alertRepository.save(a);
        mqttPublisherService.publishAlert(saved);
        webSocketNotificationService.sendAlert(saved);
        return saved;
    }

    public Alert sensorDisabledAlert(String patientId, String sensorLabel) {
        Alert a = buildAlert(patientId, "SENSOR_DISABLED", "WARNING",
                sensorLabel + " sensor turned off by admin for patient " + patientId);
        Alert saved = alertRepository.save(a);
        mqttPublisherService.publishAlert(saved);
        webSocketNotificationService.sendAlert(saved);
        return saved;
    }

    public Alert sensorEnabledAlert(String patientId, String sensorLabel) {
        Alert a = buildAlert(patientId, "SENSOR_ENABLED", "INFO",
                sensorLabel + " sensor turned back on by admin for patient " + patientId);
        Alert saved = alertRepository.save(a);
        mqttPublisherService.publishAlert(saved);
        webSocketNotificationService.sendAlert(saved);
        return saved;
    }

    /**
     * Recomputes a patient's risk level from their MOST RECENT vitals
     * against the same thresholds used to raise alerts.
     *
     * Previously this looked at every unacknowledged alert ever raised for
     * the patient, so a single old spike kept the patient pinned at
     * Critical/Warning forever - even after their vitals fully returned to
     * normal - until someone manually acknowledged that specific alert.
     * That's why the dashboard almost never showed "Normal": alerts pile up
     * faster than anyone acknowledges them. Risk should reflect the current
     * reading, not an ever-growing backlog of past ones.
     */
    public void recomputeRisk(String patientId) {
        VitalSign latest = vitalSignRepository.findFirstByPatientIdOrderByRecordedAtDesc(patientId);
        updateRiskLevel(patientId, latest == null ? "Normal" : classifyRisk(latest));
    }

    private String classifyRisk(VitalSign v) {
        boolean critical = (v.getHeartRate() != null && v.getHeartRate() > heartRateHigh)
                || (v.getOxygenLevel() != null && v.getOxygenLevel() < oxygenLow);
        if (critical) return "Critical";

        boolean warning = v.getTemperature() != null && v.getTemperature() > temperatureHigh;

        if (!warning && v.getBloodPressure() != null && v.getBloodPressure().contains("/")) {
            try {
                String[] parts = v.getBloodPressure().split("/");
                int sys = Integer.parseInt(parts[0].trim());
                int dia = Integer.parseInt(parts[1].trim());
                warning = sys > bpSystolicHigh || dia > bpDiastolicHigh;
            } catch (NumberFormatException ignored) {
            }
        }

        if (!warning && v.getBloodGlucose() != null) {
            warning = v.getBloodGlucose() > 180 || v.getBloodGlucose() < 70;
        }

        return warning ? "Warning" : "Normal";
    }

    private void updateRiskLevel(String patientId, String risk) {
        patientRepository.findById(patientId).ifPresent(p -> {
            if (!risk.equals(p.getRiskLevel())) {
                p.setRiskLevel(risk);
                patientRepository.save(p);
            }
        });
    }

    private boolean notRecentlyAlerted(Alert candidate) {
        if (dedupWindowSeconds <= 0) return true;
        LocalDateTime since = LocalDateTime.now().minusSeconds(dedupWindowSeconds);
        return !alertRepository.existsByPatientIdAndAlertTypeAndAcknowledgedFalseAndCreatedAtAfter(
                candidate.getPatientId(), candidate.getAlertType(), since);
    }

    private Alert buildAlert(String patientId, String type, String severity, String message) {
        return Alert.builder()
                .patientId(patientId)
                .alertType(type)
                .severity(severity)
                .message(message)
                .acknowledged(false)
                .createdAt(LocalDateTime.now())
                .build();
    }
}
