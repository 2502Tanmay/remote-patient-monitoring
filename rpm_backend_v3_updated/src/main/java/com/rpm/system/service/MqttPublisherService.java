package com.rpm.system.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hivemq.client.mqtt.datatypes.MqttQos;
import com.hivemq.client.mqtt.mqtt5.Mqtt5AsyncClient;
import com.rpm.system.model.Alert;
import com.rpm.system.model.VitalSign;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Thin wrapper around the HiveMQ client for outgoing messages. Deliberately
 * has no dependency on VitalSignService/AlertEngineService/DeviceService -
 * it only knows how to serialize and publish. Callers (VitalIngestionService,
 * AlertEngineService) decide what to do if MQTT isn't connected.
 */
@Service
public class MqttPublisherService {

    private static final Logger log = LoggerFactory.getLogger(MqttPublisherService.class);

    private final Mqtt5AsyncClient client;
    private final ObjectMapper objectMapper;

    @Value("${mqtt.topic.vitals-publish-template:rpm/patients/%s/vitals}")
    private String vitalsTopicTemplate;

    @Value("${mqtt.topic.alerts-publish-template:rpm/patients/%s/alerts}")
    private String alertsTopicTemplate;

    public MqttPublisherService(Mqtt5AsyncClient client, ObjectMapper objectMapper) {
        this.client = client;
        this.objectMapper = objectMapper;
    }

    /** True only while the client currently holds an open connection to the broker. */
    public boolean isConnected() {
        return client.getState().isConnected();
    }

    public void publishVitals(VitalSign vitals) {
        publish(String.format(vitalsTopicTemplate, vitals.getPatientId()), vitals);
    }

    public void publishAlert(Alert alert) {
        publish(String.format(alertsTopicTemplate, alert.getPatientId()), alert);
    }

    private void publish(String topic, Object payload) {
        if (!isConnected()) {
            log.debug("MQTT not connected - skipping publish to {}", topic);
            return;
        }
        try {
            byte[] json = objectMapper.writeValueAsBytes(payload);
            client.publishWith()
                    .topic(topic)
                    .qos(MqttQos.AT_LEAST_ONCE)
                    .payload(json)
                    .send()
                    .whenComplete((pub, ex) -> {
                        if (ex != null) {
                            log.warn("MQTT publish to {} failed: {}", topic, ex.getMessage());
                        } else {
                            log.debug("Published to {}", topic);
                        }
                    });
        } catch (Exception e) {
            log.warn("Failed to serialize/publish MQTT message to {}: {}", topic, e.getMessage());
        }
    }
}
