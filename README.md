# Remote Patient Monitoring

A clinical monitoring platform where MQTT device telemetry becomes a doctor's live view.

- **Backend:** Spring Boot REST + STOMP WebSockets, JWT auth with doctor / nurse / admin roles and an audit trail
- **Data:** MySQL
- **Simulator:** MQTT device publisher streaming patient vitals
- **Frontend:** React (Vite) dashboard
- **Ops:** Dockerfile, docker-compose, GitHub Actions CI

## Documentation

| Doc | Contents |
| :-- | :-- |
| [`rpm_backend_v3_updated/README.md`](rpm_backend_v3_updated/README.md) | Backend setup and API |
| [`rpm_backend_v3_updated/README_HIVEMQ_SETUP.md`](rpm_backend_v3_updated/README_HIVEMQ_SETUP.md) | MQTT broker setup |
| [`rpm_backend_v3_updated/README_WEBSOCKET.md`](rpm_backend_v3_updated/README_WEBSOCKET.md) | Live updates |
| [`DEPLOY.md`](DEPLOY.md) | Deployment |
