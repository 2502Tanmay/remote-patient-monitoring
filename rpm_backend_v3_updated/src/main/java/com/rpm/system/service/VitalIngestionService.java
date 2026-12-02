package com.rpm.system.service;

import com.rpm.system.model.VitalSign;
import org.springframework.stereotype.Service;

/**
 * Entry point for any freshly-generated (not-yet-persisted) vitals reading,
 * whether it came from the "Generate Vitals" panel, the background
 * auto-simulation tick, or an emergency/custom event button.
 *
 * When HiveMQ is connected, the reading is published to
 * rpm/patients/{patientId}/vitals and MqttSubscriberService performs the
 * actual save + alert evaluation once it round-trips back from the broker -
 * that's the real MQTT pipeline. When the broker isn't connected (no
 * MQTT_HOST configured, or a connection drop), we fall back to saving
 * directly so the app keeps working without HiveMQ set up.
 */
@Service
public class VitalIngestionService {

    private final MqttPublisherService mqttPublisherService;
    private final VitalSignService vitalSignService;
    private final DeviceService deviceService;

    public VitalIngestionService(MqttPublisherService mqttPublisherService,
                                  VitalSignService vitalSignService,
                                  DeviceService deviceService) {
        this.mqttPublisherService = mqttPublisherService;
        this.vitalSignService = vitalSignService;
        this.deviceService = deviceService;
    }

    /**
     * @return the persisted VitalSign when saved directly, or the original
     *         (not-yet-persisted, id-less) reading when it was handed off to
     *         MQTT - the authoritative saved row shows up moments later via
     *         the normal GET endpoints once the subscriber processes it.
     */
    public VitalSign ingest(VitalSign reading) {
        if (mqttPublisherService.isConnected()) {
            mqttPublisherService.publishVitals(reading);
            return reading;
        }
        VitalSign saved = vitalSignService.recordVitals(reading);
        deviceService.recordActivity(reading.getPatientId());
        return saved;
    }

    public boolean isMqttActive() {
        return mqttPublisherService.isConnected();
    }
}
