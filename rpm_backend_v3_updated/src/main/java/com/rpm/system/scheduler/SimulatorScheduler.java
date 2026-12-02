package com.rpm.system.scheduler;

import com.rpm.system.service.PatientDeviceSimulatorService;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class SimulatorScheduler {

    private static final Logger log = LoggerFactory.getLogger(SimulatorScheduler.class);

    private final PatientDeviceSimulatorService simulatorService;

    public SimulatorScheduler(PatientDeviceSimulatorService simulatorService) {
        this.simulatorService = simulatorService;
    }

    @Value("${app.simulator.enabled:true}")
    private boolean enabled;

    // "RUNNING", "PAUSED", "STOPPED"
    private volatile String status = "RUNNING";

    @PostConstruct
    public void init() {
        status = enabled ? "RUNNING" : "STOPPED";
    }

    @Scheduled(fixedRateString = "${app.simulator.interval-ms:5000}")
    public void tick() {
        if (!"RUNNING".equals(status)) return;
        try {
            simulatorService.generateForAllPatients();
        } catch (Exception e) {
            // Never let one patient's MQTT/database problem stop the entire
            // background simulation. The service handles normal eligibility
            // checks; this guard keeps the scheduler alive if an unexpected
            // error escapes from a tick.
            log.error("Simulator tick failed; scheduler will continue on the next tick", e);
        }
    }

    public String getStatus() { return status; }

    public void pause() { status = "PAUSED"; }
    public void resume() { status = "RUNNING"; }
    public void stop() { status = "STOPPED"; }
}
