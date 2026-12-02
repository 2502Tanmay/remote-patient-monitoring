package com.rpm.system.config;

import com.hivemq.client.mqtt.mqtt5.Mqtt5Client;
import com.hivemq.client.mqtt.mqtt5.Mqtt5ClientBuilder;
import com.hivemq.client.mqtt.mqtt5.Mqtt5AsyncClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

/**
 * Wires up a HiveMQ MQTT 5 async client for the app.
 *
 * This only *builds* the client - it does not connect. Connecting happens in
 * {@link com.rpm.system.service.MqttConnectionManager} once the whole Spring
 * context is up, and only if mqtt.host is actually configured. That keeps the
 * app fully runnable without a broker (see VitalIngestionService's fallback).
 */
@Configuration
public class MqttConfig {

    private static final Logger log = LoggerFactory.getLogger(MqttConfig.class);

    @Value("${mqtt.host:}")
    private String host;

    @Value("${mqtt.port:8883}")
    private int port;

    @Value("${mqtt.username:}")
    private String username;

    @Value("${mqtt.password:}")
    private String password;

    @Value("${mqtt.client-id-prefix:rpm-backend}")
    private String clientIdPrefix;

    @Bean
    public Mqtt5AsyncClient mqttClient() {
        String clientId = clientIdPrefix + "-" + UUID.randomUUID().toString().substring(0, 8);

        Mqtt5ClientBuilder builder = Mqtt5Client.builder()
                .identifier(clientId)
                .automaticReconnectWithDefaultConfig();

        String cleanHost = sanitizeHost(host);
        String effectiveHost = (cleanHost == null || cleanHost.isBlank()) ? "localhost" : cleanHost;
        builder = builder.serverHost(effectiveHost).serverPort(port);

        if (cleanHost != null && !cleanHost.isBlank()) {
            log.info("MQTT client configured for {}:{} (raw MQTT_HOST was '{}')", cleanHost, port, host);

            // HiveMQ Cloud always requires TLS on 8883.
            builder = builder.sslWithDefaultConfig();

            if (username != null && !username.isBlank()) {
                builder = builder.simpleAuth()
                        .username(username)
                        .password(password == null ? new byte[0] : password.getBytes(StandardCharsets.UTF_8))
                        .applySimpleAuth();
            } else {
                log.warn("mqtt.host is set but mqtt.username is empty - HiveMQ Cloud requires credentials, " +
                        "connection will likely fail until MQTT_USERNAME/MQTT_PASSWORD are set.");
            }
        }

        return builder.buildAsync();
    }

    /**
     * MQTT_HOST should be JUST the hostname (e.g. xxxxx.s1.eu.hivemq.cloud).
     * The single most common way this breaks is pasting the full URL from
     * the HiveMQ console instead - this strips the scheme, any trailing
     * path/slash, and an accidentally-included ":port" so a copy-paste
     * mistake like "https://xxxxx.s1.eu.hivemq.cloud:8883/" still works
     * instead of silently failing to resolve.
     */
    private String sanitizeHost(String raw) {
        if (raw == null) return null;
        String h = raw.trim();
        if (h.isEmpty()) return h;
        h = h.replaceFirst("^[a-zA-Z][a-zA-Z0-9+.-]*://", ""); // strip scheme://
        h = h.split("/")[0];                                    // strip any path
        h = h.split(":")[0];                                    // strip an embedded :port
        if (!h.equals(raw.trim())) {
            log.warn("MQTT_HOST looked like a URL ('{}') - using just the hostname '{}' instead. " +
                    "Set MQTT_HOST to only the hostname next time (no scheme, path, or port).", raw, h);
        }
        return h;
    }
}
