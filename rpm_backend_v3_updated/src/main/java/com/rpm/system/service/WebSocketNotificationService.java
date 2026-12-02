package com.rpm.system.service;

import com.rpm.system.model.Alert;
import com.rpm.system.model.VitalSign;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

/** Publishes server-side events to connected React clients. */
@Service
public class WebSocketNotificationService {

    private final SimpMessagingTemplate messagingTemplate;

    public WebSocketNotificationService(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void sendVital(VitalSign vital) {
        messagingTemplate.convertAndSend(
                "/topic/vitals/" + vital.getPatientId(),
                vital
        );
    }

    public void sendAlert(Alert alert) {
        messagingTemplate.convertAndSend("/topic/alerts", alert);

        if (alert.getPatientId() != null && !alert.getPatientId().isBlank()) {
            messagingTemplate.convertAndSend(
                    "/topic/alerts/" + alert.getPatientId(),
                    alert
            );
        }
    }
}
