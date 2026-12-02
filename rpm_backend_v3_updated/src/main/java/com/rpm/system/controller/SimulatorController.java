package com.rpm.system.controller;

import com.rpm.system.model.VitalSign;
import com.rpm.system.scheduler.SimulatorScheduler;
import com.rpm.system.service.MqttPublisherService;
import com.rpm.system.service.PatientDeviceSimulatorService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/simulator")
public class SimulatorController {

    private final PatientDeviceSimulatorService simulatorService;
    private final SimulatorScheduler scheduler;
    private final MqttPublisherService mqttPublisherService;

    @Value("${mqtt.host:}")
    private String mqttHost;

    public SimulatorController(PatientDeviceSimulatorService simulatorService, SimulatorScheduler scheduler,
                                MqttPublisherService mqttPublisherService) {
        this.simulatorService = simulatorService;
        this.scheduler = scheduler;
        this.mqttPublisherService = mqttPublisherService;
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        return Map.of("status", scheduler.getStatus());
    }

    @GetMapping("/mqtt-status")
    public Map<String, Object> mqttStatus() {
        boolean configured = mqttHost != null && !mqttHost.isBlank();
        return Map.of(
                "configured", configured,
                "connected", mqttPublisherService.isConnected(),
                "host", configured ? mqttHost : "not set"
        );
    }

    @PostMapping("/pause")
    public Map<String, Object> pause() {
        scheduler.pause();
        return status();
    }

    @PostMapping("/resume")
    public Map<String, Object> resume() {
        scheduler.resume();
        return status();
    }

    @PostMapping("/stop")
    public Map<String, Object> stop() {
        scheduler.stop();
        return status();
    }

    @PostMapping("/generate-all")
    public void generateAll() {
        simulatorService.generateForAllPatients();
    }

    @PostMapping("/generate/{patientId}")
    public VitalSign generateOne(@PathVariable String patientId) {
        return simulatorService.generateAndSaveFor(patientId);
    }

    @PostMapping("/normal/{patientId}")
    public VitalSign generateNormal(@PathVariable String patientId) {
        return simulatorService.generateNormalReadingFor(patientId);
    }

    @PostMapping("/warning/{patientId}")
    public VitalSign generateWarning(@PathVariable String patientId) {
        return simulatorService.generateWarningReadingFor(patientId);
    }

    @PostMapping("/critical/{patientId}")
    public VitalSign generateCritical(@PathVariable String patientId) {
        return simulatorService.generateCriticalReadingFor(patientId);
    }

    public record EmergencyEventRequest(String patientId, String eventType) {}

    @PostMapping("/emergency-event")
    public VitalSign emergencyEvent(@RequestBody EmergencyEventRequest req) {
        return simulatorService.triggerEmergencyEvent(req.patientId(), req.eventType());
    }

    public record CustomEventRequest(String patientId, String parameter, double value) {}

    @PostMapping("/custom-event")
    public VitalSign customEvent(@RequestBody CustomEventRequest req) {
        return simulatorService.triggerCustomEvent(req.patientId(), req.parameter(), req.value());
    }

    @PostMapping("/reconnect/{patientId}")
    public void reconnect(@PathVariable String patientId) {
        simulatorService.reconnectDevice(patientId);
    }
}
