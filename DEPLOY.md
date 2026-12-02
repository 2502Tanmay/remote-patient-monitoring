# Publishing the RPM system

The app ships as **one container**: the React build is packaged into the Spring
Boot jar, so the UI, the REST API and the STOMP WebSocket are served from a
single origin. You need two things to go live:

1. a place that runs Docker (or a Java 17 process),
2. a MySQL 8 database.

## Why not a static-only host

Freebuff Sites / Cloudflare Workers can host the React frontend, but this
backend is a long-running JVM with MySQL, STOMP WebSockets and PDF generation.
Workers cannot run it, so the frontend would have no API to talk to. Ship the
whole thing from `Dockerfile` instead.

## Option A — Render (fastest)

1. Push this folder to a GitHub repository.
2. Create a MySQL 8 database and note its host, port, database name, user and
   password. Render's managed MySQL is a paid add-on; Aiven and TiDB Cloud have
   free MySQL-compatible tiers if you just want a demo.
3. On <https://render.com> choose **New → Blueprint**, pick the repo (it reads
   `render.yaml`) and fill in the prompted values:
   - `SPRING_DATASOURCE_URL` — `jdbc:mysql://HOST:PORT/DBNAME?createDatabaseIfNotExist=true&useSSL=true&serverTimezone=UTC`
   - `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`
   - `APP_CORS_ALLOWED_ORIGINS` — the service URL Render gives you, e.g.
     `https://rpm-system.onrender.com` (no trailing slash)
4. Deploy. First build takes a few minutes (npm + Maven).

Without a blueprint: **New → Web Service**, connect the repo, set
**Runtime: Docker**, **Dockerfile path: `./Dockerfile`**, then add the same
environment variables under **Environment**.

> The Render free plan sleeps after ~15 minutes idle. The first request after
> that takes ~30–60 s, and the WebSocket reconnects on its own.

## Option B — any Docker host / VPS

```bash
cp .env.example .env      # set MYSQL_ROOT_PASSWORD, APP_JWT_SECRET, APP_CORS_ALLOWED_ORIGINS
docker compose up -d --build
```

The stack is `app` (port 8080) + `db` (MySQL 8, data in the `mysql_data`
volume). Behind a reverse proxy, terminate TLS there and keep
`APP_CORS_ALLOWED_ORIGINS` set to the public HTTPS URL so the WebSocket
handshake is accepted.

## Option C — plain Java, no Docker

Build the SPA into the backend once, then run the jar:

```bash
cd rpm_frontend_v3_updated && npm ci && npm run build
rm -rf ../rpm_backend_v3_updated/src/main/resources/static
cp -r dist ../rpm_backend_v3_updated/src/main/resources/static
cd ../rpm_backend_v3_updated && mvn -B package -DskipTests
SPRING_DATASOURCE_URL='jdbc:mysql://HOST:3306/rpm_db' \
SPRING_DATASOURCE_USERNAME=... SPRING_DATASOURCE_PASSWORD=... \
APP_JWT_SECRET=... APP_CORS_ALLOWED_ORIGINS=https://your-host \
java -jar target/system-1.0.0.jar
```

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `SPRING_DATASOURCE_URL` | yes | JDBC URL of the MySQL 8 database |
| `SPRING_DATASOURCE_USERNAME` / `SPRING_DATASOURCE_PASSWORD` | yes | DB credentials |
| `APP_JWT_SECRET` | yes | signing key for login tokens; long random string |
| `APP_CORS_ALLOWED_ORIGINS` | yes | the app's public origin (scheme + host). The browser's WebSocket handshake is rejected unless this matches |
| `APP_DEMO_DATA_ENABLED` | no | `true` seeds demo accounts and keeps live vitals flowing (default `true`) |
| `APP_DEMO_*_PASSWORD` | no | override the seeded demo passwords |
| `SPRING_JPA_SHOW_SQL` | no | set `false` in production to stop logging every query |
| `MQTT_HOST` / `MQTT_USERNAME` / `MQTT_PASSWORD` | no | HiveMQ broker; omitted means the simulator saves readings directly |
| `PORT` | no | HTTP port; injected by Render/Railway/Fly, defaults to 8080 |
| `APP_ALERT_DEDUP_SECONDS`, `APP_RETENTION_*` | no | alert debounce and data retention |

Never commit real values: `.env` is git-ignored, `.env.example` documents the
names only.

## Before you call it published

- `GET /` returns the login screen (not a JSON 404).
- Log in as `john.smith` / `doctor123` (or your `APP_DEMO_*_PASSWORD` override)
  and confirm the doctor overview loads real patient cards.
- Refresh on a deep link such as `/doctor/patients` — it must reload, not 404.
- Check the browser console: the WebSocket should reach `CONNECTED` and live
  vitals/alerts should update without a page reload.
- For a real deployment set `APP_DEMO_DATA_ENABLED=false` and change the seeded
  passwords, or the demo accounts are public knowledge.
