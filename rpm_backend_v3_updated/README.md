# Remote Patient Monitoring — Backend

Spring Boot + MySQL backend for the RPM system, built to power the
Doctor Dashboard, Nurse (Live Monitoring) Dashboard, and Simulation
Dashboard shown in your reference design.

**MQTT (HiveMQ Cloud) is wired in.** The Simulation Dashboard's "Generate
Vitals" panel and the background auto-tick both publish readings to
`rpm/patients/{patientId}/vitals` on HiveMQ; the backend subscribes to
that topic and does the actual save + alert evaluation when the message
comes back from the broker. Generated alerts are published in turn to
`rpm/patients/{patientId}/alerts`. If HiveMQ isn't configured (or the
connection drops), the app falls back to saving vitals directly so it
still runs without a broker — see `VitalIngestionService`.

## Run it

1. Create a MySQL database (or let it auto-create — see below).
2. Set the MySQL password in the environment — never in `application.properties`:
   ```bash
   export SPRING_DATASOURCE_PASSWORD=your-mysql-password
   # export SPRING_DATASOURCE_USERNAME=root   # optional, defaults to root
   ```
3. Set your HiveMQ Cloud credentials as environment variables (see "MQTT / HiveMQ setup" below). If you skip this step the app still runs fine, just without MQTT.
4. From `backend/`:
   ```
   mvn spring-boot:run
   ```
   Or run backend + frontend together from the repo root: `./dev.sh` / `.\dev.ps1`.
   The app starts on `http://localhost:8080`, auto-creates the `rpm_db`
   schema and tables (`spring.jpa.hibernate.ddl-auto=update`), and seeds
   4 demo patients + devices + a couple of medication reminders on first boot.
5. The simulator starts generating a new vital reading for every patient
   every 5 seconds automatically. Use `/api/simulator/pause` to stop it,
   or drive it manually from the Simulation Dashboard endpoints below.

## MQTT / HiveMQ setup

1. In your HiveMQ Cloud console, grab your cluster's **host** (looks like
   `xxxxxxxx.s1.eu.hivemq.cloud`) and the **username/password** you created
   for it.
2. Set them as environment variables before starting the backend — **do not**
   put real credentials in `application.properties`, they're read from the
   environment on purpose so nothing secret ends up committed:
   ```bash
   export MQTT_HOST=xxxxxxxx.s1.eu.hivemq.cloud
   export MQTT_USERNAME=your-hivemq-username
   export MQTT_PASSWORD=your-hivemq-password
   mvn spring-boot:run
   ```
   (On Windows PowerShell: `$env:MQTT_HOST="..."`, etc.)
3. On startup you'll see one of these in the logs:
   - `Connected to HiveMQ broker at xxxxxxxx.s1.eu.hivemq.cloud` — it worked.
   - `MQTT_HOST is not set - MQTT is disabled for this run...` — no env vars were set, simulator will save directly instead.
   - `Failed to connect to HiveMQ broker...` — host/credentials are wrong, or the cluster isn't reachable from this machine (check firewall/TLS port 8883 outbound).
4. The Simulation Dashboard shows a live "MQTT: connected / not configured"
   badge (`GET /api/simulator/mqtt-status`) so you can see the state without
   digging through logs.

**Topics used:**
| Topic | Direction | Payload |
|---|---|---|
| `rpm/patients/{patientId}/vitals` | Simulator → HiveMQ → Backend | `VitalSign` JSON |
| `rpm/patients/{patientId}/alerts` | Backend → HiveMQ | `Alert` JSON |

Uses TLS on port 8883 (HiveMQ Cloud's required port) with QoS 1
("at least once") and automatic reconnect.

## Project layout

```
model/       JPA entities (Patient, Device, VitalSign, Alert, MedicationReminder, HealthReport)
repository/  Spring Data JPA repositories
service/     Business logic (simulator, alert engine, analytics, dashboard aggregation, MQTT publish/subscribe)
scheduler/   SimulatorScheduler — drives periodic vital generation
controller/  REST endpoints
dto/         Response shapes for dashboard aggregation
config/      CORS, scheduling, demo data seeding, MQTT client setup
```

## API reference

### Patients — Doctor Dashboard "Patients" tab
- `GET /api/patients?search=&status=&risk=` — list/filter (status: Active/Discharged, risk: Normal/Warning/Critical)
- `GET /api/patients/{id}`
- `POST /api/patients` — create (auto-provisions a Device)
- `PUT /api/patients/{id}`
- `DELETE /api/patients/{id}`

### Dashboard — Doctor Dashboard "Overview" + Nurse "Live Monitoring"
- `GET /api/dashboard/summary` — totalPatients, criticalPatients, stablePatients, activeDevices, todaysAlerts, highRiskPatients, avgHeartRate, avgOxygenLevel, avgTemperature, avgBloodPressure
- `GET /api/dashboard/patients` — patient cards with latest vitals + live risk status (bed number, disease type included)
- `GET /api/dashboard/patients/{id}` — single card

### Vitals — "Vitals" / "History" tabs, live charts
- `POST /api/vitals` — ingest a reading (published to HiveMQ when connected, saved directly otherwise — see `VitalIngestionService`)
- `GET /api/vitals/{patientId}` — full history
- `GET /api/vitals/{patientId}/recent` — last 50 (for trend charts)
- `GET /api/vitals/{patientId}/latest`
- `GET /api/vitals/{patientId}/aggregate?hours=24` — hourly averages/min/max, aggregated in SQL
- Rows older than `APP_RETENTION_VITALS_DAYS` (30 by default) are purged nightly by `RetentionService`

### Audit trail
- `GET /api/audit?limit=100` — most recent PHI access entries (admin only). Every authenticated `/api/**` call is recorded with username, role, method, path, resource id, status and client IP.
- Rows are pruned after `APP_RETENTION_AUDIT_DAYS` (365 by default).

### Alerts — "Alerts" tab / Nurse "Alert Monitor"
- `GET /api/alerts?severity=&status=` — severity: CRITICAL/WARNING/INFO, status: New/Acknowledged
- `GET /api/alerts/{patientId}`
- `GET /api/alerts/summary/today` — todaysAlerts, criticalAlerts, unacknowledged
- `PATCH /api/alerts/{id}/acknowledge` — also recomputes the patient's risk level

### Analytics — "Reports" tab
- `GET /api/analytics/{patientId}/trend` — heart-rate trend over 7 days
- `POST /api/analytics/{patientId}/risk-assessment` — generates a HealthReport (risk level + recommendation)
- `GET /api/analytics/{patientId}/reports` — report history

### Medications — "Medications" tab / Nurse "Medication Tracking"
- `POST /api/reminders`
- `GET /api/reminders/{patientId}`
- `GET /api/reminders/summary` — { today, upcoming, completed, missed }
- `GET /api/reminders/upcoming/all`
- `GET /api/reminders/missed/all`
- `PATCH /api/reminders/{id}/complete`
- `DELETE /api/reminders/{id}`

### Simulator — "Simulation Dashboard"
- `GET /api/simulator/status` — RUNNING / PAUSED / STOPPED
- `GET /api/simulator/mqtt-status` — `{ configured, connected, host }` for the MQTT status badge
- `POST /api/simulator/pause` / `/resume` / `/stop`
- `POST /api/simulator/generate-all` — one manual tick for every patient
- `POST /api/simulator/generate/{patientId}` — "Send Vitals" button
- `POST /api/simulator/emergency-event` — body `{ "patientId": "PAT001", "eventType": "HIGH_HEART_RATE" }`
  (eventType: HIGH_HEART_RATE, LOW_OXYGEN, HIGH_BLOOD_PRESSURE, FEVER, HIGH_GLUCOSE, DEVICE_OFFLINE)
- `POST /api/simulator/custom-event` — body `{ "patientId": "PAT001", "parameter": "Heart Rate", "value": 140 }`
- `POST /api/simulator/reconnect/{patientId}` — bring a device back online after DEVICE_OFFLINE

### Devices — Simulation Dashboard "Device Status" panel
- `GET /api/devices`
- `GET /api/devices/summary` — totalDevices, activeDevices, offlineDevices, dataSentToday

## Login accounts

The API is now secured with JWT. `DataSeeder` creates 5 demo accounts on
first startup (passwords are BCrypt-hashed in the DB, plaintext only
below for convenience — change/remove these before any real deployment):

| Role      | Username     | Password  | Notes                          |
|-----------|--------------|-----------|---------------------------------|
| Doctor    | `john.smith` | doctor123 | Cardiologist — owns PAT001/002 |
| Doctor    | `sarah.lee`  | doctor123 | Pulmonologist — owns PAT003/004 |
| Nurse     | `alice`      | nurse123  |                                  |
| Nurse     | `bob`        | nurse123  |                                  |
| Simulator | `simulator`  | sim123    |                                  |

### Auth endpoints
- `POST /api/auth/login` — body `{ "username": "...", "password": "..." }`, returns `{ token, username, fullName, role, specialization }`
- `GET /api/auth/me` — returns the profile for whichever JWT is in the `Authorization: Bearer <token>` header
- `GET /api/users/doctors` / `GET /api/users/nurses` — lists all accounts of that role (name + specialization), useful for an "assigned doctor" picker

### How it's wired
- Every `/api/**` route except `/api/auth/**` requires a valid `Bearer` JWT (`SecurityConfig`).
- `JwtAuthFilter` reads the token and sets a `ROLE_<ADMIN|DOCTOR|NURSE|SIMULATOR>` authority. `SecurityConfig` then applies per-route role rules: admin-only account management/audit/device power control, simulator-only simulator controls, clinical roles for patient/vitals/alerts/analytics/reminders.
- On top of roles, `PatientAccessService` enforces assignment: a doctor only sees patients whose `assignedDoctor` is their full name; a nurse only sees patients assigned to them (or, until a nurse is assigned, patients under the doctor they work under); admin and simulator see everything. Lists are filtered and direct patient access returns 403.
- The WebSocket HTTP upgrade is public, but STOMP `CONNECT` requires the same Bearer token (`StompAuthChannelInterceptor`). Clients that connect without one get a STOMP `ERROR` frame.
- Demo data is seeded only when `APP_DEMO_DATA_ENABLED` is not `false`; demo passwords can be overridden with `APP_DEMO_ADMIN_PASSWORD`, `APP_DEMO_DOCTOR_PASSWORD`, `APP_DEMO_NURSE_PASSWORD` and `APP_DEMO_SIMULATOR_PASSWORD`.
- `Patient.assignedDoctor` is a free-text field populated with the logged-in doctor's `fullName` when a doctor creates a patient from the frontend — it's not a foreign key to `users`, so multiple doctors can each see "their" patients via a simple name match without a schema change.

## Discharge / re-admit / nurse assignment

- `PATCH /api/patients/{id}/discharge` — sets `status=DISCHARGED`, `deviceActive=false`, stamps `dischargedAt`, and takes that patient's `Device` offline. Because `PatientDeviceSimulatorService.generateForAllPatients()` skips any patient with `deviceActive=false`, the scheduler stops generating readings for them immediately — no separate "pause" step needed.
- `PATCH /api/patients/{id}/readmit` — reverses all of the above (`status=ACTIVE`, `deviceActive=true`, device back online, `dischargedAt` cleared).
- `PATCH /api/patients/{id}/assign-nurse` — body `{ "nurseFullName": "Nurse Alice" }`. Same free-text-match pattern as `assignedDoctor`: no foreign key to `users`, just a name match, so it works whether or not the nurse account still exists.
- `DashboardService.getSummary()` and `getPatientCards()` now filter to `status=ACTIVE` only — discharged patients disappear from the live dashboards but are still fully visible/manageable on the Doctor → Patients list (filter by `status=DISCHARGED` there to find them and re-admit).

## MQTT internals

- `MqttConfig` builds the HiveMQ `Mqtt5AsyncClient` bean (TLS + simple auth from `MQTT_HOST`/`MQTT_USERNAME`/`MQTT_PASSWORD`, automatic reconnect). It doesn't connect by itself.
- `MqttConnectionManager` connects once the app is fully up (`ApplicationReadyEvent`) and, on success, subscribes to `rpm/patients/+/vitals`.
- `MqttPublisherService` — outgoing side. `isConnected()` reflects the live client state; `publishVitals(...)`/`publishAlert(...)` serialize with Spring's own `ObjectMapper` and publish at QoS 1. No-ops (with a debug log) when not connected.
- `MqttSubscriberService` — incoming side. Deserializes a `VitalSign` off the wire and calls `VitalSignService.recordVitals(...)`, the same method the old direct-save path used, so alert evaluation/risk scoring/analytics need no changes.
- `VitalIngestionService` — the single decision point both `VitalSignController` (manual "Send Vitals") and `PatientDeviceSimulatorService` (auto-tick, emergency/custom events) call: publish to MQTT if connected, otherwise save directly.
- `Device.deviceId` is already shaped to double as an MQTT client id if you want per-device topics later (`rpm/devices/{deviceId}/vitals` instead of per-patient).
