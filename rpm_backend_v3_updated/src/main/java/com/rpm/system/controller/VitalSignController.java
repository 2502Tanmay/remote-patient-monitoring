package com.rpm.system.controller;

import com.rpm.system.model.VitalSign;
import com.rpm.system.security.PatientAccessService;
import com.rpm.system.service.VitalIngestionService;
import com.rpm.system.service.VitalSignService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/vitals")
public class VitalSignController {

    private final VitalSignService vitalSignService;
    private final VitalIngestionService vitalIngestionService;
    private final PatientAccessService accessService;

    public VitalSignController(VitalSignService vitalSignService,
                               VitalIngestionService vitalIngestionService,
                               PatientAccessService accessService) {
        this.vitalSignService = vitalSignService;
        this.vitalIngestionService = vitalIngestionService;
        this.accessService = accessService;
    }

    @PostMapping
    public VitalSign record(@RequestBody VitalSign vitals) {
        // Goes through HiveMQ when connected (publish -> subscriber saves it),
        // falls back to a direct save otherwise. See VitalIngestionService.
        return vitalIngestionService.ingest(vitals);
    }

    @GetMapping("/{patientId}")
    public List<VitalSign> history(@PathVariable String patientId) {
        accessService.requireAccess(patientId);
        return vitalSignService.getHistory(patientId);
    }

    @GetMapping("/{patientId}/recent")
    public List<VitalSign> recent(@PathVariable String patientId) {
        accessService.requireAccess(patientId);
        return vitalSignService.getRecent(patientId, 50);
    }

    @GetMapping("/{patientId}/latest")
    public VitalSign latest(@PathVariable String patientId) {
        accessService.requireAccess(patientId);
        return vitalSignService.getLatest(patientId);
    }

    /** Hourly averages for long-range charts, aggregated in the database. */
    @GetMapping("/{patientId}/aggregate")
    public List<Map<String, Object>> aggregate(@PathVariable String patientId,
                                               @RequestParam(defaultValue = "24") int hours) {
        accessService.requireAccess(patientId);
        return vitalSignService.getHourlyAggregate(patientId, hours);
    }
}
