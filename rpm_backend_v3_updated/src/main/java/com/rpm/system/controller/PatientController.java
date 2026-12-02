package com.rpm.system.controller;

import com.rpm.system.model.Patient;
import com.rpm.system.security.PatientAccessService;
import com.rpm.system.service.PatientService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/patients")
public class PatientController {

    private final PatientService patientService;
    private final PatientAccessService accessService;

    public PatientController(PatientService patientService, PatientAccessService accessService) {
        this.patientService = patientService;
        this.accessService = accessService;
    }

    @GetMapping
    public List<Patient> getAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String risk) {
        List<Patient> patients = (search != null || status != null || risk != null)
                ? patientService.search(search, status, risk)
                : patientService.getAllPatients();
        return accessService.filterAccessible(patients);
    }

    @GetMapping("/discharged")
    public List<Patient> getDischarged() {
        return accessService.filterAccessible(patientService.getDischargedPatients());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Patient> getOne(@PathVariable String id) {
        accessService.requireAccess(id);
        return patientService.getPatient(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Patient create(@RequestBody Patient patient) {
        return patientService.savePatient(patient);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Patient> update(@PathVariable String id, @RequestBody Patient patient) {
        accessService.requireAccess(id);
        patient.setPatientId(id);
        return ResponseEntity.ok(patientService.savePatient(patient));
    }

    @PatchMapping("/{id}/discharge")
    public Patient discharge(@PathVariable String id) {
        accessService.requireAccess(id);
        return patientService.dischargePatient(id);
    }

    @PatchMapping("/{id}/readmit")
    public Patient readmit(@PathVariable String id) {
        accessService.requireAccess(id);
        return patientService.readmitPatient(id);
    }

    public record AssignNurseRequest(String nurseFullName) {}

    @PatchMapping("/{id}/assign-nurse")
    public Patient assignNurse(@PathVariable String id, @RequestBody AssignNurseRequest req) {
        accessService.requireAccess(id);
        return patientService.assignNurse(id, req.nurseFullName());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        accessService.requireAccess(id);
        patientService.deletePatient(id);
        return ResponseEntity.noContent().build();
    }
}
