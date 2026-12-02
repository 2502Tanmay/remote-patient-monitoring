# Remote Patient Monitoring — Frontend

React + Vite app implementing the three dashboards: Doctor, Nurse
(Live Monitoring), and Simulation.

The browser calls `/api` and `/ws` on its own origin; `vite.config.js`
proxies both to the Spring Boot backend on `http://localhost:8080`. That
means there is no CORS setup to get wrong and `localhost` vs `127.0.0.1`
no longer matters. To point at a remote backend instead, set
`VITE_API_BASE_URL` and `VITE_WS_URL`.

## Run it

```
npm install
npm run dev
```

Opens at `http://localhost:5173`. Start the backend first with its DB
password in the environment:

```
SPRING_DATASOURCE_PASSWORD='your-mysql-password' mvn spring-boot:run
```

Or run both with one command from the repo root: `./dev.sh`
(`.\dev.ps1` on Windows). Live vitals and alerts arrive over the
authenticated WebSocket; polling is only a slow safety net.

## Structure

```
src/
├── api/client.js          — every backend call, one file
├── utils/format.js        — status pill classes, date/time helpers
├── components/
│   ├── StatCard.jsx        — small metric tile (used on all 3 dashboards)
│   ├── VitalTrendChart.jsx — recharts line chart for a single vital over time
│   └── RoleSwitcher.jsx    — floating top-right nav to jump between dashboards
├── layouts/
│   ├── DoctorLayout.jsx    — blue sidebar (Overview, Patients)
│   ├── NurseLayout.jsx     — green sidebar (Live Monitoring, Alerts, Medications)
│   └── SimulatorLayout.jsx — navy sidebar (single-page Simulation Dashboard)
└── pages/
    ├── doctor/
    │   ├── DoctorOverview.jsx       — summary stats + all-patients table
    │   ├── DoctorPatients.jsx       — search/filter/add patient
    │   └── DoctorPatientDetail.jsx  — 6 tabs: Overview/Vitals/History/Alerts/Reports/Medications
    ├── nurse/
    │   ├── NurseLiveMonitoring.jsx  — bed cards + critical table + live trend charts
    │   ├── NurseAlerts.jsx          — Alert Monitor with severity/status filters
    │   └── NurseMedications.jsx     — Today/Upcoming/Completed/Missed buckets
    └── simulator/
        └── SimulatorDashboard.jsx   — Create/Select Patient, slider-driven vitals,
                                        Auto Simulation controls, Emergency Event
                                        Generator + Custom Event, Device Status
```

## Login

The app now opens at `/login` — a role-picker (Doctor / Nurse / Simulator),
each leading to a themed login form. See the backend README for the 5
demo accounts (2 doctors, 2 nurses, 1 simulator).

```
src/
├── auth/
│   ├── AuthContext.jsx    — logged-in user + JWT, persisted to localStorage
│   └── ProtectedRoute.jsx — redirects to the right /login/:role if not
│                             authenticated, or authenticated as the wrong role
├── pages/auth/
│   ├── RoleSelect.jsx     — the 3-card landing page at /login
│   └── LoginPage.jsx      — themed per-role form at /login/:role
```

- `api/client.js` attaches the JWT to every request automatically and,
  on a 401, clears the stored session and bounces to `/login`.
- Each dashboard route (`/doctor`, `/nurse`, `/simulator`) is wrapped in
  `<ProtectedRoute role="...">` — visiting the wrong dashboard while
  logged in as a different role sends you to that role's login page
  instead of silently failing.
- Doctor → Patients now auto-tags new patients with the logged-in
  doctor's name (`assignedDoctor`) and has an "Only my patients" filter
  so Dr. Smith and Dr. Lee each see their own list by default.

## Notes

- **No MQTT.** Every "send" action (sliders → Send Vitals, emergency
  event buttons, custom event) hits a plain REST endpoint on the backend.
  The backend's `PatientDeviceSimulatorService` also auto-generates a
  reading for every patient every 5 seconds on its own — you don't have
  to manually trigger anything for the dashboards to show live data.
- **Risk level (Normal/Warning/Critical)** shown everywhere is computed
  server-side from unacknowledged alerts, so it's always in sync across
  all three dashboards — acknowledge an alert in Nurse → Alert Monitor
  and the patient's risk badge updates on Doctor → Overview too.
- The role switcher (top-right pill nav) isn't in your reference design
  but exists so one person can explore all three dashboards without
  three separate logins — remove `<RoleSwitcher />` from each layout if
  you want to lock each dashboard to its own route only.
