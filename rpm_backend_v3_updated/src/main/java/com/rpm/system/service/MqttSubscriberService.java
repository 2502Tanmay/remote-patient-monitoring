package com.rpm.system.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hivemq.client.mqtt.datatypes.MqttQos;
import com.hivemq.client.mqtt.mqtt5.Mqtt5AsyncClient;
import com.rpm.system.model.VitalSign;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * The receiving side of the MQTT pipeline. When the simulator (or any other
 * publisher) sends a vitals reading to rpm/patients/{id}/vitals, this is what
 * actually persists it and triggers alert evaluation - i.e. the same thing
 * VitalSignService.recordVitals always did, just now reached via the broker
 * instead of a direct method call.
 */
@Service
public class MqttSubscriberService {

    private static final Logger log = LoggerFactory.getLogger(MqttSubscriberService.class);

    private final Mqtt5AsyncClient client;
    private final ObjectMapper objectMapper;
    private final VitalSignService vitalSignService;
    private final DeviceService deviceService;

    public MqttSubscriberService(Mqtt5AsyncClient client,
                                  ObjectMapper objectMapper,
                                  VitalSignService vitalSignService,
                                  DeviceService deviceService) {
        this.client = client;
        this.objectMapper = objectMapper;
        this.vitalSignService = vitalSignService;
        this.deviceService = deviceService;
    }

    public void subscribeToVitals(String topicFilter) {
        client.subscribeWith()
                .topicFilter(topicFilter)
                .qos(MqttQos.AT_LEAST_ONCE)
                .callback(this::handleVitalsMessage)
                .send()
                .whenComplete((subAck, ex) -> {
                    if (ex != null) {
                        log.error("Failed to subscribe to MQTT topic {}: {}", topicFilter, ex.getMessage());
                    } else {
                        log.info("Subscribed to MQTT topic {}", topicFilter);
                    }
                });
    }

    /**
     * Alerts are produced by the backend itself (see MqttPublisherService),
     * so this subscription is observational only - it must not re-persist or
     * re-publish anything, otherwise the broker would feed us our own
     * messages back in a loop.
     */
    public void subscribeToAlerts(String topicFilter) {
        client.subscribeWith()
                .topicFilter(topicFilter)
                .qos(MqttQos.AT_LEAST_ONCE)
                .callback(publish -> log.debug("Alert observed on MQTT topic {}: {}",
                        publish.getTopic(), new String(publish.getPayloadAsBytes(), java.nio.charset.StandardCharsets.UTF_8)))
                .send()
                .whenComplete((subAck, ex) -> {
                    if (ex != null) {
                        log.error("Failed to subscribe to MQTT topic {}: {}", topicFilter, ex.getMessage());
                    } else {
                        log.info("Subscribed to MQTT topic {} (observational)", topicFilter);
                    }
                });
    }

    private void handleVitalsMessage(com.hivemq.client.mqtt.mqtt5.message.publish.Mqtt5Publish publish) {
        try {
            byte[] payload = publish.getPayloadAsBytes();
            VitalSign incoming = objectMapper.readValue(payload, VitalSign.class);

            if (incoming.getPatientId() == null || incoming.getPatientId().isBlank()) {
                log.warn("Ignoring MQTT vitals message with no patientId on topic {}", publish.getTopic());
                return;
            }
            // Always treat an incoming message as a brand new reading, even
            // if a stray id happened to be present in the payload.
            incoming.setId(null);

            VitalSign saved = vitalSignService.recordVitals(incoming);
            deviceService.recordActivity(saved.getPatientId());
            log.debug("Saved vitals for patient {} received via MQTT topic {}", saved.getPatientId(), publish.getTopic());
        } catch (Exception e) {
            log.error("Failed to process incoming MQTT vitals message on topic {}: {}",
                    publish.getTopic(), e.getMessage());
        }
    }
}
