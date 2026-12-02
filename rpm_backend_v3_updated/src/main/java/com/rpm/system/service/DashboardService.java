package com.rpm.system.service;

import com.rpm.system.dto.DashboardSummaryDto;
import com.rpm.system.dto.PatientDashboardDto;
import com.rpm.system.dto.VitalSignDto;
import com.rpm.system.model.Patient;
import com.rpm.system.model.VitalSign;
import com.rpm.system.repository.AlertRepository;
import com.rpm.system.repository.DeviceRepository;
import com.rpm.system.repository.PatientRepository;
import com.rpm.system.repository.VitalSignRepository;
import com.rpm.system.security.PatientAccessService;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class DashboardService {

    private final PatientRepository patientRepository;
    private final VitalSignRepository vitalSignRepository;
    private final AlertRepository alertRepository;
    private final DeviceRepository deviceRepository;
    private final PatientAccessService accessService;

    public DashboardService(PatientRepository patientRepository,
                             VitalSignRepository vitalSignRepository,
                             AlertRepository alertRepository,
                             DeviceRepository deviceRepository,
                             PatientAccessService accessService) {
        this.patientRepository = patientRepository;
        this.vitalSignRepository = vitalSignRepository;
        this.alertRepository = alertRepository;
        this.deviceRepository = deviceRepository;
        this.accessService = accessService;
    }

    public DashboardSummaryDto getSummary() {
        List<Patient> patients = accessService.filterAccessible(patientRepository.findAll()).stream()
                .filter(p -> "ACTIVE".equalsIgnoreCase(p.getStatus()))
                .toList();
        Set<String> visibleIds = patients.stream()
                .map(Patient::getPatientId)
                .collect(Collectors.toSet());
        long total = patients.size();
        long critical = patients.stream().filter(p -> "Critical".equalsIgnoreCase(p.getRiskLevel())).count();
        long highRisk = critical;
        long stable = patients.stream().filter(p -> "Normal".equalsIgnoreCase(p.getRiskLevel())).count();
        long activeDevices = accessService.hasFullAccess()
                ? deviceRepository.countByStatus("ONLINE")
                : deviceRepository.findByStatus("ONLINE").stream()
                        .filter(d -> visibleIds.contains(d.getPatientId()))
                        .count();

        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        long todaysAlerts = alertRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(a -> visibleIds.contains(a.getPatientId()))
                .filter(a -> a.getCreatedAt() != null && a.getCreatedAt().isAfter(startOfDay))
                .count();

        double avgHr = 0, avgO2 = 0, avgTemp = 0, avgSys = 0, avgDia = 0;
        int count = 0;

        for (Patient p : patients) {
            VitalSign v = vitalSignRepository.findFirstByPatientIdOrderByRecordedAtDesc(p.getPatientId());
            if (v != null) {
                avgHr += nz(v.getHeartRate());
                avgO2 += nz(v.getOxygenLevel());
                avgTemp += nz(v.getTemperature());
                int[] bp = parseBp(v.getBloodPressure());
                avgSys += bp[0];
                avgDia += bp[1];
                count++;
            }
        }

        if (count > 0) {
            avgHr /= count; avgO2 /= count; avgTemp /= count; avgSys /= count; avgDia /= count;
        }

        return DashboardSummaryDto.builder()
                .totalPatients(total)
                .criticalPatients(critical)
                .stablePatients(stable)
                .activeDevices(activeDevices)
                .todaysAlerts(todaysAlerts)
                .highRiskPatients(highRisk)
                .avgHeartRate(round1(avgHr))
                .avgOxygenLevel(round1(avgO2))
                .avgTemperature(round1(avgTemp))
                .avgBloodPressure(Math.round(avgSys) + "/" + Math.round(avgDia))
                .build();
    }

    /** Feeds the Doctor Overview table and Nurse Live Monitoring bed grid - active patients only. */
    public List<PatientDashboardDto> getPatientCards() {
        List<Patient> patients = accessService.filterAccessible(patientRepository.findAll()).stream()
                .filter(p -> "ACTIVE".equalsIgnoreCase(p.getStatus()))
                .toList();
        return patients.stream().map(this::toDashboardDto).toList();
    }

    public PatientDashboardDto getPatientCard(String patientId) {
        accessService.requireAccess(patientId);
        return patientRepository.findById(patientId).map(this::toDashboardDto).orElse(null);
    }

    private PatientDashboardDto toDashboardDto(Patient p) {
        VitalSign v = vitalSignRepository.findFirstByPatientIdOrderByRecordedAtDesc(p.getPatientId());
        long activeAlerts = alertRepository.findByPatientIdOrderByCreatedAtDesc(p.getPatientId())
                .stream().filter(a -> !Boolean.TRUE.equals(a.getAcknowledged())).count();

        VitalSignDto vDto = v == null ? null : VitalSignDto.builder()
                .patientId(v.getPatientId())
                .heartRate(v.getHeartRate())
                .bloodPressure(v.getBloodPressure())
                .oxygenLevel(v.getOxygenLevel())
                .temperature(v.getTemperature())
                .respiratoryRate(v.getRespiratoryRate())
                .bloodGlucose(v.getBloodGlucose())
                .recordedAt(v.getRecordedAt())
                .build();

        return PatientDashboardDto.builder()
                .patientId(p.getPatientId())
                .patientName(p.getPatientName())
                .age(p.getAge())
                .gender(p.getGender())
                .bedNumber(p.getBedNumber())
                .diseaseType(p.getDiseaseType())
                .activityStatus(p.getActivityStatus())
                .deviceActive(p.getDeviceActive())
                .latestVitals(vDto)
                .healthStatus(p.getRiskLevel())
                .activeAlertCount(activeAlerts)
                .assignedDoctor(p.getAssignedDoctor())
                .assignedNurse(p.getAssignedNurse())
                .status(p.getStatus())
                .build();
    }

    private double nz(Double d) { return d == null ? 0 : d; }
    private double nz(Integer i) { return i == null ? 0 : i; }

    private int[] parseBp(String bp) {
        try {
            String[] parts = bp.split("/");
            return new int[]{Integer.parseInt(parts[0].trim()), Integer.parseInt(parts[1].trim())};
        } catch (Exception e) {
            return new int[]{0, 0};
        }
    }

    private double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
