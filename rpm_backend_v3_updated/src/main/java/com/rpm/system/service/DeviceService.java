package com.rpm.system.service;

import com.rpm.system.model.Device;
import com.rpm.system.model.VitalSign;
import com.rpm.system.repository.DeviceRepository;
import com.rpm.system.repository.VitalSignRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class DeviceService {

    private final DeviceRepository deviceRepository;
    private final VitalSignRepository vitalSignRepository;
    private final Random random = new Random();

    // A sensor channel is considered active only if its most recent value
    // arrived within this window - matches how a real wearable would be
    // flagged "lost signal" if it stops transmitting.
    private static final long ACTIVE_WINDOW_MINUTES = 5;

    public DeviceService(DeviceRepository deviceRepository, VitalSignRepository vitalSignRepository) {
        this.deviceRepository = deviceRepository;
        this.vitalSignRepository = vitalSignRepository;
    }

    public Device ensureDeviceForPatient(String patientId) {
        return deviceRepository.findByPatientId(patientId).orElseGet(() -> {
            Device d = Device.builder()
                    .deviceId("DEV-" + patientId)
                    .patientId(patientId)
                    .status("ONLINE")
                    .batteryLevel(80 + random.nextInt(21))
                    .readingsSentToday(0)
                    .lastDataSent(LocalDateTime.now())
                    .build();
            return deviceRepository.save(d);
        });
    }

    public void recordActivity(String patientId) {
        deviceRepository.findByPatientId(patientId).ifPresent(d -> {
            d.setLastDataSent(LocalDateTime.now());
            d.setReadingsSentToday(d.getReadingsSentToday() + 1);
            if (ThreadLocalRandom.current().nextInt(10) == 0 && d.getBatteryLevel() > 5) {
                d.setBatteryLevel(d.getBatteryLevel() - 1);
            }
            if ("OFFLINE".equals(d.getStatus())) {
                d.setStatus("ONLINE");
            }
            deviceRepository.save(d);
        });
    }

    public Device setOffline(String patientId) {
        Device d = deviceRepository.findByPatientId(patientId)
                .orElseThrow(() -> new RuntimeException("No device for patient " + patientId));
        d.setStatus("OFFLINE");
        return deviceRepository.save(d);
    }

    public Device setOnline(String patientId) {
        Device d = deviceRepository.findByPatientId(patientId)
                .orElseThrow(() -> new RuntimeException("No device for patient " + patientId));
        d.setStatus("ONLINE");
        d.setLastDataSent(LocalDateTime.now());
        return deviceRepository.save(d);
    }

    public List<Device> getAll() {
        return deviceRepository.findAll();
    }

    public Map<String, Object> getSummary() {
        List<Device> all = deviceRepository.findAll();
        long total = all.size();
        long online = deviceRepository.countByStatus("ONLINE");
        long offline = deviceRepository.countByStatus("OFFLINE");
        int dataSentToday = all.stream().mapToInt(Device::getReadingsSentToday).sum();

        return Map.of(
                "totalDevices", total,
                "activeDevices", online,
                "offlineDevices", offline,
                "dataSentToday", dataSentToday
        );
    }

    /**
     * Per-vital-sign "sensor channel" status for one patient - lets the UI
     * show Heart Rate / Blood Pressure / SpO2 / Temperature / Respiratory
     * Rate / Glucose as individually active or inactive, rather than only
     * one blanket online/offline flag for the whole device.
     *
     * A channel counts as active when its value is present in the most
     * recent reading, that reading is recent enough (see
     * ACTIVE_WINDOW_MINUTES), the device itself hasn't been explicitly
     * marked OFFLINE (e.g. via the simulator's "Device Offline" event), and
     * an admin hasn't manually switched that specific channel off.
     */
    public List<Map<String, Object>> getSensorStatus(String patientId) {
        VitalSign latest = vitalSignRepository.findFirstByPatientIdOrderByRecordedAtDesc(patientId);
        Device device = deviceRepository.findByPatientId(patientId).orElse(null);

        boolean deviceOffline = device != null && "OFFLINE".equals(device.getStatus());
        boolean recent = !deviceOffline && latest != null && latest.getRecordedAt() != null
                && latest.getRecordedAt().isAfter(LocalDateTime.now().minusMinutes(ACTIVE_WINDOW_MINUTES));
        List<String> disabled = disabledKeys(device);

        List<Map<String, Object>> sensors = new ArrayList<>();
        sensors.add(sensorEntry("Heart Rate", "heartRate", latest == null ? null : latest.getHeartRate(), "bpm", recent, disabled));
        sensors.add(sensorEntry("Blood Pressure", "bloodPressure", latest == null ? null : latest.getBloodPressure(), "mmHg", recent, disabled));
        sensors.add(sensorEntry("SpO2", "oxygenLevel", latest == null ? null : latest.getOxygenLevel(), "%", recent, disabled));
        sensors.add(sensorEntry("Temperature", "temperature", latest == null ? null : latest.getTemperature(), "°F", recent, disabled));
        sensors.add(sensorEntry("Respiratory Rate", "respiratoryRate", latest == null ? null : latest.getRespiratoryRate(), "/min", recent, disabled));
        sensors.add(sensorEntry("Glucose", "bloodGlucose", latest == null ? null : latest.getBloodGlucose(), "mg/dL", recent, disabled));
        return sensors;
    }

    /** Admin turns one specific sensor channel on/off for a patient's device. */
    public Device setSensorEnabled(String patientId, String sensorKey, boolean enabled) {
        Device device = deviceRepository.findByPatientId(patientId)
                .orElseThrow(() -> new RuntimeException("No device for patient " + patientId));

        List<String> disabled = new ArrayList<>(disabledKeys(device));
        if (enabled) {
            disabled.remove(sensorKey);
        } else if (!disabled.contains(sensorKey)) {
            disabled.add(sensorKey);
        }
        device.setDisabledSensors(String.join(",", disabled));
        return deviceRepository.save(device);
    }

    private List<String> disabledKeys(Device device) {
        if (device == null || device.getDisabledSensors() == null || device.getDisabledSensors().isBlank()) {
            return new ArrayList<>();
        }
        List<String> keys = new ArrayList<>();
        for (String k : device.getDisabledSensors().split(",")) {
            if (!k.isBlank()) keys.add(k.trim());
        }
        return keys;
    }

    private Map<String, Object> sensorEntry(String label, String key, Object value, String unit,
                                             boolean recentEnough, List<String> disabledKeys) {
        boolean disabledByAdmin = disabledKeys.contains(key);
        boolean active = recentEnough && value != null && !disabledByAdmin;
        Map<String, Object> m = new HashMap<>();
        m.put("label", label);
        m.put("key", key);
        m.put("value", value);
        m.put("unit", unit);
        m.put("active", active);
        m.put("disabledByAdmin", disabledByAdmin);
        return m;
    }
}
