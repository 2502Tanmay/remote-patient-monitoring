package com.rpm.system.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.hivemq.client.mqtt.mqtt5.Mqtt5AsyncClient;

import java.util.concurrent.atomic.AtomicBoolean;

/** Owns the HiveMQ connection lifecycle and retries when the broker is unavailable. */
@Component
public class MqttConnectionManager {

    private static final Logger log = LoggerFactory.getLogger(MqttConnectionManager.class);

    private final Mqtt5AsyncClient client;
    private final MqttSubscriberService subscriberService;
    private final AtomicBoolean connecting = new AtomicBoolean(false);

    @Value("${mqtt.host:}")
    private String host;

    @Value("${mqtt.port:8883}")
    private int port;

    @Value("${mqtt.topic.vitals-subscribe:rpm/patients/+/vitals}")
    private String vitalsTopicFilter;

    @Value("${mqtt.topic.alerts-subscribe:rpm/patients/+/alerts}")
    private String alertsTopicFilter;

    public MqttConnectionManager(Mqtt5AsyncClient client, MqttSubscriberService subscriberService) {
        this.client = client;
        this.subscriberService = subscriberService;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void connectOnStartup() {
        connectIfNeeded();
    }

    @Scheduled(fixedDelayString = "${mqtt.reconnect-interval-ms:5000}", initialDelayString = "${mqtt.reconnect-initial-delay-ms:2000}")
    public void reconnectIfNeeded() {
        connectIfNeeded();
    }

    private void connectIfNeeded() {
        if (host == null || host.isBlank()) {
            return;
        }
        if (client.getState().isConnected() || !connecting.compareAndSet(false, true)) {
            return;
        }

        log.info("Connecting to HiveMQ Cloud at {}:{} ...", host, port);
        client.connectWith()
                .cleanStart(true)
                .send()
                .whenComplete((connAck, throwable) -> {
                    connecting.set(false);
                    if (throwable != null) {
                        log.error("HiveMQ connection failed at {}:{} -> {}", host, port, throwable.getMessage());
                    } else {
                        log.info("Connected to HiveMQ Cloud at {}:{}", host, port);
                        subscriberService.subscribeToVitals(vitalsTopicFilter);
                        subscriberService.subscribeToAlerts(alertsTopicFilter);
                    }
                });
    }
}
