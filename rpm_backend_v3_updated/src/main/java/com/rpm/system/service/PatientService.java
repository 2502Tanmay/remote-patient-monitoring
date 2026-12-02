package com.rpm.system.service;

import com.rpm.system.model.Patient;
import com.rpm.system.repository.PatientRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class PatientService {

    private final PatientRepository patientRepository;
    private final DeviceService deviceService;

    public PatientService(PatientRepository patientRepository, DeviceService deviceService) {
        this.patientRepository = patientRepository;
        this.deviceService = deviceService;
    }

    public List<Patient> getAllPatients() {
        return patientRepository.findAll();
    }

    /** Returns the complete discharge history, newest discharge first. */
    public List<Patient> getDischargedPatients() {
        return patientRepository.findByStatusOrderByDischargedAtDesc("DISCHARGED");
    }

    public List<Patient> search(String name, String status, String risk) {
        List<Patient> all = patientRepository.findAll();
        return all.stream()
                .filter(p -> name == null || name.isBlank() ||
                        p.getPatientName().toLowerCase().contains(name.toLowerCase()))
                .filter(p -> status == null || status.isBlank() || "All".equalsIgnoreCase(status) ||
                        status.equalsIgnoreCase(p.getStatus()))
                .filter(p -> risk == null || risk.isBlank() || "All".equalsIgnoreCase(risk) ||
                        risk.equalsIgnoreCase(p.getRiskLevel()))
                .toList();
    }

    public Optional<Patient> getPatient(String patientId) {
        return patientRepository.findById(patientId);
    }

    public Patient savePatient(Patient patient) {
        if (patient.getPatientId() == null || patient.getPatientId().isBlank()) {
            patient.setPatientId(generateNextPatientId());
        }
        if (patient.getStatus() == null) patient.setStatus("ACTIVE");
        if (patient.getRiskLevel() == null) patient.setRiskLevel("Normal");
        if (patient.getDeviceActive() == null) patient.setDeviceActive(true);
        if (patient.getAdmittedAt() == null) patient.setAdmittedAt(LocalDateTime.now());

        Patient saved = patientRepository.save(patient);
        deviceService.ensureDeviceForPatient(saved.getPatientId());
        return saved;
    }

    /**
     * Generates the next sequential PATnnn id and guards against collisions
     * (e.g. if a patient was manually created with a higher-numbered id).
     */
    private String generateNextPatientId() {
        long count = patientRepository.count();
        String candidate;
        long next = count + 1;
        do {
            candidate = String.format("PAT%03d", next);
            next++;
        } while (patientRepository.existsById(candidate));
        return candidate;
    }

    public Patient updateRiskLevel(String patientId, String riskLevel) {
        Patient p = patientRepository.findById(patientId)
                .orElseThrow(() -> new RuntimeException("Patient not found: " + patientId));
        p.setRiskLevel(riskLevel);
        return patientRepository.save(p);
    }

    /**
     * Discharges a patient: flips status to DISCHARGED, turns off their
     * simulated device (so the scheduler stops generating readings for
     * them - see PatientDeviceSimulatorService.generateForAllPatients,
     * which skips anyone with deviceActive=false), and takes the device
     * itself offline so the Simulation Dashboard reflects it too.
     */
    public Patient dischargePatient(String patientId) {
        Patient p = patientRepository.findById(patientId)
                .orElseThrow(() -> new RuntimeException("Patient not found: " + patientId));
        p.setStatus("DISCHARGED");
        p.setDeviceActive(false);
        p.setDischargedAt(LocalDateTime.now());
        Patient saved = patientRepository.save(p);
        try {
            deviceService.setOffline(patientId);
        } catch (Exception ignored) {
            // no device record yet - nothing to take offline
        }
        return saved;
    }

    /** Re-admits a previously discharged patient and brings their device back online. */
    public Patient readmitPatient(String patientId) {
        Patient p = patientRepository.findById(patientId)
                .orElseThrow(() -> new RuntimeException("Patient not found: " + patientId));
        p.setStatus("ACTIVE");
        p.setDeviceActive(true);
        p.setDischargedAt(null);
        Patient saved = patientRepository.save(p);
        deviceService.ensureDeviceForPatient(patientId);
        deviceService.setOnline(patientId);
        return saved;
    }

    /** Doctor assigns (or reassigns) which nurse attends this patient. */
    public Patient assignNurse(String patientId, String nurseFullName) {
        Patient p = patientRepository.findById(patientId)
                .orElseThrow(() -> new RuntimeException("Patient not found: " + patientId));
        p.setAssignedNurse(nurseFullName);
        return patientRepository.save(p);
    }

    public void deletePatient(String patientId) {
        patientRepository.deleteById(patientId);
    }

    public long countActiveDevices() {
        return patientRepository.findAll().stream()
                .filter(p -> Boolean.TRUE.equals(p.getDeviceActive()))
                .count();
    }
}
