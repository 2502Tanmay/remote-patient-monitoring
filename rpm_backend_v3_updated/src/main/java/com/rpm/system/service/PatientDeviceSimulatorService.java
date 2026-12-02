package com.rpm.system.service;

import com.rpm.system.model.Device;
import com.rpm.system.model.Patient;
import com.rpm.system.model.VitalSign;
import com.rpm.system.repository.PatientRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Random;
import java.util.concurrent.ThreadLocalRandom;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class PatientDeviceSimulatorService {

    private final PatientRepository patientRepository;
    private final VitalSignService vitalSignService;
    private final VitalIngestionService vitalIngestionService;
    private final DeviceService deviceService;
    private final AlertEngineService alertEngineService;

    private static final Logger log = LoggerFactory.getLogger(PatientDeviceSimulatorService.class);

    private final Random random = new Random();

    public PatientDeviceSimulatorService(PatientRepository patientRepository,
                                          VitalSignService vitalSignService,
                                          VitalIngestionService vitalIngestionService,
                                          DeviceService deviceService,
                                          AlertEngineService alertEngineService) {
        this.patientRepository = patientRepository;
        this.vitalSignService = vitalSignService;
        this.vitalIngestionService = vitalIngestionService;
        this.deviceService = deviceService;
        this.alertEngineService = alertEngineService;
    }

    public void generateForAllPatients() {
        List<Patient> patients = patientRepository.findAll();
        for (Patient p : patients) {
            if (!Boolean.TRUE.equals(p.getDeviceActive())) continue;
            if (!"ACTIVE".equalsIgnoreCase(p.getStatus())) continue;
            try {
                Device device = deviceService.ensureDeviceForPatient(p.getPatientId());
                if ("OFFLINE".equalsIgnoreCase(device.getStatus())) continue;

                VitalSign reading = generateReadingFor(p.getPatientId(), null, null);
                vitalIngestionService.ingest(reading);
            } catch (Exception e) {
                // One patient must never stop vitals for the other patients.
                logPatientTickFailure(p.getPatientId(), e);
            }
        }
    }

    public VitalSign generateAndSaveFor(String patientId) {
        ensureSimulationDeviceReady(patientId);
        VitalSign reading = generateReadingFor(patientId, null, null);
        return vitalIngestionService.ingest(reading);
    }

    public VitalSign triggerEmergencyEvent(String patientId, String eventType) {
        String type = eventType == null ? "" : eventType.toUpperCase(Locale.ROOT).replace(" ", "_");

        if (type.contains("OFFLINE")) {
            deviceService.setOffline(patientId);
            alertEngineService.deviceOfflineAlert(patientId);
            return null;
        }

        VitalSign reading = generateReadingFor(patientId, type, null);
        return vitalIngestionService.ingest(reading);
    }

    public VitalSign triggerCustomEvent(String patientId, String parameter, double value) {
        VitalSign reading = generateReadingFor(patientId, null, new Object[]{parameter, value});
        return vitalIngestionService.ingest(reading);
    }

    public void reconnectDevice(String patientId) {
        deviceService.setOnline(patientId);
        alertEngineService.deviceReconnectedAlert(patientId);
    }

    private VitalSign generateReadingFor(String patientId, String forcedEvent, Object[] customOverride) {
        VitalSign last = vitalSignService.getLatest(patientId);

        // Baselines are healthy resting values. wanderToward() pulls each
        // reading back toward its baseline every tick instead of drifting
        // freely, so a random spike fades back to normal over the next few
        // readings rather than becoming the new "center" the walk continues
        // from forever - that was why Critical/Warning dominated and Normal
        // almost never showed up.
        int heartRate = wanderToward(last != null ? last.getHeartRate() : 78, 78, 55, 145, 4);
        int systolic = wanderToward(last != null ? parseSystolic(last.getBloodPressure()) : 118, 118, 90, 165, 3);
        int diastolic = wanderToward(last != null ? parseDiastolic(last.getBloodPressure()) : 78, 78, 55, 105, 2);
        double oxygen = wanderDoubleToward(last != null ? last.getOxygenLevel() : 98.0, 98.0, 85.0, 100.0, 0.6);
        double temperature = wanderDoubleToward(last != null ? last.getTemperature() : 98.4, 98.4, 96.5, 103.0, 0.15);
        int respRate = wanderToward(last != null && last.getRespiratoryRate() != null ? last.getRespiratoryRate() : 16, 16, 10, 30, 1);
        double glucose = wanderDoubleToward(last != null && last.getBloodGlucose() != null ? last.getBloodGlucose() : 100.0, 100.0, 70.0, 200.0, 4);

        if (forcedEvent != null) {
            if (forcedEvent.contains("HEART")) heartRate = 128 + random.nextInt(20);
            else if (forcedEvent.contains("OXYGEN")) oxygen = 80 + random.nextInt(8);
            else if (forcedEvent.contains("PRESSURE") || forcedEvent.contains("BP")) systolic = 148 + random.nextInt(20);
            else if (forcedEvent.contains("FEVER") || forcedEvent.contains("TEMP")) temperature = 101.5 + random.nextDouble() * 2;
            else if (forcedEvent.contains("GLUCOSE")) glucose = 210 + random.nextInt(60);
        } else if (ThreadLocalRandom.current().nextInt(100) < 4) {
            // Spontaneous spikes are now rarer (4%, was 8%) since they no
            // longer self-correct on their own via mean-reversion, but this
            // still gives occasional Warning/Critical readings to test with.
            int eventType = ThreadLocalRandom.current().nextInt(5);
            switch (eventType) {
                case 0 -> heartRate = 125 + random.nextInt(20);
                case 1 -> oxygen = 82 + random.nextInt(7);
                case 2 -> systolic = 145 + random.nextInt(20);
                case 3 -> temperature = 101.5 + random.nextDouble() * 2;
                case 4 -> glucose = 210 + random.nextInt(60);
            }
        }

        if (customOverride != null) {
            String param = ((String) customOverride[0]).toLowerCase(Locale.ROOT);
            double value = (Double) customOverride[1];
            if (param.contains("heart")) heartRate = (int) value;
            else if (param.contains("systolic") || param.contains("blood pressure")) systolic = (int) value;
            else if (param.contains("diastolic")) diastolic = (int) value;
            else if (param.contains("oxygen") || param.contains("spo2")) oxygen = value;
            else if (param.contains("temp")) temperature = value;
            else if (param.contains("resp")) respRate = (int) value;
            else if (param.contains("glucose")) glucose = value;
        }

        return VitalSign.builder()
                .patientId(patientId)
                .heartRate(heartRate)
                .bloodPressure(systolic + "/" + diastolic)
                .oxygenLevel(round1(oxygen))
                .temperature(round1(temperature))
                .respiratoryRate(respRate)
                .bloodGlucose(round1(glucose))
                .recordedAt(LocalDateTime.now())
                .build();
    }

    /**
     * A single healthy, comfortably-normal reading for the selected patient -
     * used by the "Fetch Normal Vitals" button when you want to reset a
     * patient back to a clean baseline instead of waiting for the random
     * walk to drift back down on its own.
     */
    public VitalSign generateNormalReadingFor(String patientId) {
        // A preset is a vital-generation action, not a device-control action.
        // Make sure a previous DEVICE_OFFLINE test cannot permanently prevent
        // this patient from receiving future automatic readings.
        ensureSimulationDeviceReady(patientId);
        VitalSign reading = VitalSign.builder()
                .patientId(patientId)
                .heartRate(70 + random.nextInt(15))                       // 70-84 BPM
                .bloodPressure((110 + random.nextInt(11)) + "/" + (70 + random.nextInt(9))) // ~110-120/70-78
                .oxygenLevel(round1(97.0 + random.nextDouble() * 2.5))    // 97-99.5%
                .temperature(round1(97.6 + random.nextDouble() * 1.0))   // 97.6-98.6°F
                .respiratoryRate(14 + random.nextInt(4))                  // 14-17 breaths/min
                .bloodGlucose(round1(85.0 + random.nextDouble() * 25))   // 85-110 mg/dL
                .recordedAt(LocalDateTime.now())
                .build();
        return vitalIngestionService.ingest(reading);
    }

    public VitalSign generateWarningReadingFor(String patientId) {
        // Warning/Critical presets must NOT pause or stop the patient's stream.
        // They only change the values of this one generated reading.
        ensureSimulationDeviceReady(patientId);
        VitalSign reading = VitalSign.builder()
                .patientId(patientId)
                .heartRate(105 + random.nextInt(11))                        // 105-115 BPM
                .bloodPressure((132 + random.nextInt(9)) + "/" + (85 + random.nextInt(8))) // ~132-140/85-92
                .oxygenLevel(round1(91.0 + random.nextDouble() * 2.5))     // 91-93.5%
                .temperature(round1(99.5 + random.nextDouble() * 1.0))    // 99.5-100.5°F
                .respiratoryRate(20 + random.nextInt(4))                    // 20-23 breaths/min
                .bloodGlucose(round1(140.0 + random.nextDouble() * 25))   // 140-165 mg/dL
                .recordedAt(LocalDateTime.now())
                .build();
        return vitalIngestionService.ingest(reading);
    }

    public VitalSign generateCriticalReadingFor(String patientId) {
        // Warning/Critical presets must NOT pause or stop the patient's stream.
        // They only change the values of this one generated reading.
        ensureSimulationDeviceReady(patientId);
        VitalSign reading = VitalSign.builder()
                .patientId(patientId)
                .heartRate(135 + random.nextInt(21))                        // 135-155 BPM
                .bloodPressure((155 + random.nextInt(16)) + "/" + (98 + random.nextInt(13))) // ~155-170/98-110
                .oxygenLevel(round1(82.0 + random.nextDouble() * 5.0))    // 82-87%
                .temperature(round1(102.0 + random.nextDouble() * 1.8))   // 102-103.8°F
                .respiratoryRate(26 + random.nextInt(8))                    // 26-33 breaths/min
                .bloodGlucose(round1(220.0 + random.nextDouble() * 60))   // 220-280 mg/dL
                .recordedAt(LocalDateTime.now())
                .build();
        return vitalIngestionService.ingest(reading);
    }

    private void logPatientTickFailure(String patientId, Exception e) {
        log.error("Automatic vital generation failed for patient {}. Other patients will continue: {}",
                patientId, e.getMessage(), e);
    }

    private void ensureSimulationDeviceReady(String patientId) {
        Patient patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new IllegalArgumentException("Patient not found: " + patientId));
        if (!"ACTIVE".equalsIgnoreCase(patient.getStatus())) {
            throw new IllegalStateException("Patient " + patientId + " is not active");
        }
        patient.setDeviceActive(true);
        patientRepository.save(patient);

        Device device = deviceService.ensureDeviceForPatient(patientId);
        if ("OFFLINE".equalsIgnoreCase(device.getStatus())) {
            deviceService.setOnline(patientId);
        }
    }

    private int wanderToward(int current, int baseline, int min, int max, int maxStep) {
        // Pull ~18% of the way back toward baseline each tick, then add
        // small random noise on top - keeps most readings clustered near
        // "normal" while still looking organic rather than static.
        int pulled = current + (int) Math.round((baseline - current) * 0.18);
        int step = ThreadLocalRandom.current().nextInt(-maxStep, maxStep + 1);
        return clamp(pulled + step, min, max);
    }

    private double wanderDoubleToward(double current, double baseline, double min, double max, double maxStep) {
        double pulled = current + (baseline - current) * 0.18;
        double step = (ThreadLocalRandom.current().nextDouble() * 2 - 1) * maxStep;
        return clampD(pulled + step, min, max);
    }

    private int clamp(int v, int min, int max) {
        return Math.max(min, Math.min(max, v));
    }

    private double clampD(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }

    private double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private int parseSystolic(String bp) {
        try {
            return Integer.parseInt(bp.split("/")[0].trim());
        } catch (Exception e) {
            return 120;
        }
    }

    private int parseDiastolic(String bp) {
        try {
            return Integer.parseInt(bp.split("/")[1].trim());
        } catch (Exception e) {
            return 80;
        }
    }
}
