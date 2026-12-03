# ---- build ----
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B -Dmaven.test.skip=true package

# ---- run ----
FROM eclipse-temurin:21-jre
# libpcap is needed by Pcap4J for passive ARP capture. curl is used by the health check.
RUN apt-get update \
 && apt-get install -y --no-install-recommends libpcap0.8 curl \
 && rm -rf /var/lib/apt/lists/* \
 && useradd --system --uid 10001 --no-create-home arpshield
WORKDIR /app
COPY --from=build /build/target/arp-shield-backend-*.jar app.jar
# Runs unprivileged by default. Packet capture additionally needs the capture override
# (see docker-compose.capture.yml), which adds only NET_RAW and NET_ADMIN.
USER arpshield
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --retries=5 \
  CMD curl -fsS http://localhost:8080/actuator/health || exit 1
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
