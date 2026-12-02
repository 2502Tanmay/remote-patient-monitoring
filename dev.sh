#!/usr/bin/env bash
# Run the whole RPM project with one command.
#
#   SPRING_DATASOURCE_PASSWORD='your-mysql-password' ./dev.sh
#
# The backend reads its DB password and JWT secret from the environment
# (see application.properties), so nothing secret lives in the repo.
set -euo pipefail

if [ -z "${SPRING_DATASOURCE_PASSWORD:-}" ]; then
  echo "SPRING_DATASOURCE_PASSWORD is not set." >&2
  echo "Usage: SPRING_DATASOURCE_PASSWORD='your-mysql-password' ./dev.sh" >&2
  exit 1
fi

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

cleanup() {
  [ -n "${BACK_PID:-}" ] && kill "$BACK_PID" 2>/dev/null || true
  [ -n "${FRONT_PID:-}" ] && kill "$FRONT_PID" 2>/dev/null || true
}
trap cleanup INT TERM EXIT

echo "Starting backend on http://localhost:8080 ..."
(cd "$ROOT/rpm_backend_v3_updated" && mvn -q spring-boot:run) &
BACK_PID=$!

echo "Starting frontend on http://localhost:5173 ..."
(cd "$ROOT/rpm_frontend_v3_updated" && npm run dev -- --host localhost --port 5173) &
FRONT_PID=$!

wait
