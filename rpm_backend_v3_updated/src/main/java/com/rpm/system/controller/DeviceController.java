package com.rpm.system.controller;

import com.rpm.system.model.Device;
import com.rpm.system.security.PatientAccessService;
import com.rpm.system.service.AlertEngineService;
import com.rpm.system.service.DeviceService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/devices")
public class DeviceController {

    private static final Map<String, String> SENSOR_LABELS = Map.of(
            "heartRate", "Heart Rate",
            "bloodPressure", "Blood Pressure",
            "oxygenLevel", "SpO2",
            "temperature", "Temperature",
            "respiratoryRate", "Respiratory Rate",
            "bloodGlucose", "Glucose"
    );

    private final DeviceService deviceService;
    private final AlertEngineService alertEngineService;
    private final PatientAccessService accessService;

    public DeviceController(DeviceService deviceService, AlertEngineService alertEngineService,
                            PatientAccessService accessService) {
        this.deviceService = deviceService;
        this.alertEngineService = alertEngineService;
        this.accessService = accessService;
    }

    @GetMapping
    public List<Device> getAll() {
        if (accessService.hasFullAccess()) return deviceService.getAll();
        var visibleIds = accessService.accessiblePatientIds();
        return deviceService.getAll().stream()
                .filter(d -> visibleIds.contains(d.getPatientId()))
                .toList();
    }

    @GetMapping("/summary")
    public Map<String, Object> summary() {
        return deviceService.getSummary();
    }

    /** Per-vital-sign sensor status (Heart Rate, BP, SpO2, Temp, Resp Rate, Glucose) for one patient. */
    @GetMapping("/{patientId}/sensors")
    public List<Map<String, Object>> sensors(@PathVariable String patientId) {
        accessService.requireAccess(patientId);
        return deviceService.getSensorStatus(patientId);
    }

    /**
     * Admin-only device power control. Turning a device off/on also raises
     * a DEVICE_OFFLINE/DEVICE_RECONNECTED alert, which is what notifies the
     * Nurse dashboard in real time via the existing WebSocket alert feed -
     * see AlertEngineService.deviceOfflineAlert/deviceReconnectedAlert.
     */
    @PatchMapping("/{patientId}/status")
    public Device setStatus(@PathVariable String patientId, @RequestBody Map<String, String> body) {
        String status = body.getOrDefault("status", "").toUpperCase();
        Device updated;
        if (status.equals("OFFLINE")) {
            updated = deviceService.setOffline(patientId);
            alertEngineService.deviceOfflineAlert(patientId);
        } else if (status.equals("ONLINE")) {
            updated = deviceService.setOnline(patientId);
            alertEngineService.deviceReconnectedAlert(patientId);
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "status must be ONLINE or OFFLINE");
        }
        return updated;
    }

    /**
     * Admin-only per-sensor power control - e.g. turn off just the Heart
     * Rate channel for one patient while leaving the rest of the device
     * active. Also raises a SENSOR_DISABLED/SENSOR_ENABLED alert so the
     * assigned nurse is notified in real time, same mechanism as the
     * whole-device toggle above.
     */
    @PatchMapping("/{patientId}/sensors/{sensorKey}/status")
    public List<Map<String, Object>> setSensorStatus(@PathVariable String patientId, @PathVariable String sensorKey,
                                                       @RequestBody Map<String, Boolean> body) {
        if (!SENSOR_LABELS.containsKey(sensorKey)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown sensor: " + sensorKey);
        }
        boolean enabled = Boolean.TRUE.equals(body.get("enabled"));
        deviceService.setSensorEnabled(patientId, sensorKey, enabled);

        String label = SENSOR_LABELS.get(sensorKey);
        if (enabled) {
            alertEngineService.sensorEnabledAlert(patientId, label);
        } else {
            alertEngineService.sensorDisabledAlert(patientId, label);
        }
        return deviceService.getSensorStatus(patientId);
    }
}
