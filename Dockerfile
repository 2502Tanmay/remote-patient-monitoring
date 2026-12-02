# Single deployable image for the whole RPM system: the React build is served
# from the Spring Boot jar, so the UI, the REST API and the STOMP socket all
# live on one origin (no CORS, no separate frontend host to configure).

# ---- 1. Build the React SPA ------------------------------------------------
FROM node:22-alpine AS frontend
WORKDIR /fe
COPY rpm_frontend_v3_updated/package.json rpm_frontend_v3_updated/package-lock.json ./
RUN npm ci
COPY rpm_frontend_v3_updated/ ./
# VITE_API_BASE_URL / VITE_WS_URL stay unset on purpose: the browser then calls
# /api and /ws on the same origin it was served from.
RUN npm run build

# ---- 2. Build the Spring Boot jar with the SPA inside ----------------------
FROM maven:3.9-eclipse-temurin-17 AS backend
WORKDIR /build
COPY rpm_backend_v3_updated/pom.xml ./
COPY rpm_backend_v3_updated/src ./src
COPY --from=frontend /fe/dist ./src/main/resources/static
RUN mvn -B -ntp package -DskipTests

# ---- 3. Runtime -----------------------------------------------------------
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=backend /build/target/*.jar app.jar
USER app
EXPOSE 8080
ENV JAVA_OPTS=""
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
