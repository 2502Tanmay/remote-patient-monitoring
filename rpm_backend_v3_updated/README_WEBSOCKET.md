# WebSocket Integration

This version adds Spring WebSocket/STOMP for real-time simulator notifications.

## Endpoint
- WebSocket/STOMP endpoint: `ws://localhost:8080/ws`
- Global alerts: `/topic/alerts`
- Patient alerts: `/topic/alerts/{patientId}`
- Patient vitals: `/topic/vitals/{patientId}`

## Flow
REST/MQTT simulator -> VitalSignService -> AlertEngineService -> MySQL + MQTT + WebSocket -> React simulator.

## Run
1. Start MySQL and configure `application.properties`.
2. Configure HiveMQ if MQTT is required.
3. Start Spring Boot with Java 17 and Maven: `mvn spring-boot:run`.
4. Start the frontend with `npm install` and `npm run dev`.

The frontend uses the browser native WebSocket API with STOMP frames, so no additional WebSocket npm package is required.
