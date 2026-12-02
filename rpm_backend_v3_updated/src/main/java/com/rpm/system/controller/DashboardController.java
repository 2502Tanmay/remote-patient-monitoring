package com.rpm.system.controller;

import com.rpm.system.dto.DashboardSummaryDto;
import com.rpm.system.dto.PatientDashboardDto;
import com.rpm.system.service.DashboardService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public DashboardSummaryDto summary() {
        return dashboardService.getSummary();
    }

    @GetMapping("/patients")
    public List<PatientDashboardDto> patientCards() {
        return dashboardService.getPatientCards();
    }

    @GetMapping("/patients/{id}")
    public PatientDashboardDto patientCard(@PathVariable String id) {
        return dashboardService.getPatientCard(id);
    }
}
