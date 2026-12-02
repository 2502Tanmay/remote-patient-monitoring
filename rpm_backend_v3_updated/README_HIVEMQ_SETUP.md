# HiveMQ + WebSocket setup

The data path is:

**React Simulator -> Spring Boot -> HiveMQ MQTT -> Spring Boot subscriber -> MySQL + WebSocket -> React**

## Configure HiveMQ Cloud
Set these four environment variables before starting Spring Boot:

- `MQTT_HOST` = only the HiveMQ hostname, e.g. `xxxxxxxx.s1.eu.hivemq.cloud`
- `MQTT_PORT` = `8883`
- `MQTT_USERNAME` = your HiveMQ Cloud access username
- `MQTT_PASSWORD` = your HiveMQ Cloud access password

Do not put `https://`, `mqtts://`, `/`, or `:8883` inside `MQTT_HOST`.

### Windows PowerShell
```powershell
$env:MQTT_HOST="xxxxxxxx.s1.eu.hivemq.cloud"
$env:MQTT_PORT="8883"
$env:MQTT_USERNAME="YOUR_HIVEMQ_USERNAME"
$env:MQTT_PASSWORD="YOUR_HIVEMQ_PASSWORD"
.\mvnw.cmd spring-boot:run
```

### IntelliJ IDEA
Run Configuration -> Environment variables -> add the same four variables, then restart Spring Boot.

## Expected backend log
You should see:

```text
Connected to HiveMQ Cloud at xxxxxxxx.s1.eu.hivemq.cloud:8883
Subscribed to MQTT topic rpm/patients/+/vitals
Subscribed to MQTT topic rpm/patients/+/alerts
```

If the connection fails, the backend now retries every 5 seconds and prints the real connection error.

## Topics
- Vitals: `rpm/patients/{patientId}/vitals`
- Alerts: `rpm/patients/{patientId}/alerts`
- Vitals subscription: `rpm/patients/+/vitals`
- Alerts subscription: `rpm/patients/+/alerts`

An alert published in HiveMQ is forwarded to Spring WebSocket `/topic/alerts`, so the React simulator can show it immediately.

Keep HiveMQ credentials in Spring Boot. Do not put them into React/browser code.
