package com.arpshield.monitoring;

import com.arpshield.detection.AlertCandidate;
import com.arpshield.entity.*;
import com.arpshield.exception.ApiException;
import com.arpshield.repository.DeviceRepository;
import com.arpshield.repository.MonitoringSessionRepository;
import com.arpshield.repository.NetworkInterfaceRepository;
import com.arpshield.repository.SecurityAlertRepository;
import com.arpshield.service.AuditService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class MonitoringService {

    private final MonitoringSessionRepository sessionRepository;
    private final NetworkInterfaceRepository interfaceRepository;
    private final SecurityAlertRepository alertRepository;
    private final DeviceRepository deviceRepository;
    private final AlertIngestService ingestService;
    private final AuditService auditService;

    @Value("${app.monitoring.demo-enabled:false}")
    private boolean demoEnabled;

    @Value("${app.monitoring.interface:}")
    private String defaultInterface;

    @Transactional
    public Map<String, Object> createDemoEvent() {
        if (!demoEnabled) {
            throw new ApiException(HttpStatus.FORBIDDEN, "DEMO_DISABLED", "Demo mode is not enabled on this server.");
        }

        Device gateway = deviceRepository.findFirstByIsGatewayTrue().orElseGet(() -> {
            Device d = Device.builder()
                    .ipAddress("192.168.1.1")
                    .macAddress("00:1A:A1:11:22:33")
                    .hostname("gateway.local")
                    .manufacturer("Cisco Systems")
                    .vendorName("Cisco Systems")
                    .isRandomizedMac(false)
                    .isGateway(true)
                    .online(true)
                    .trustStatus(TrustStatus.TRUSTED)
                    .deviceType(DeviceType.GATEWAY)
                    .firstSeen(Instant.now())
                    .lastSeen(Instant.now())
                    .build();
            return deviceRepository.save(d);
        });

        AlertCandidate candidate = new AlertCandidate(
                AlertCandidate.Decision.NEW,
                Instant.now(),
                "192.168.1.1",
                "11:22:33:44:55:66",
                gateway.getMacAddress(),
                AlertType.GATEWAY_MAC_CHANGED,
                Set.of(AlertType.GATEWAY_MAC_CHANGED, AlertType.IP_MAC_MAPPING_CHANGED),
                Set.of(AlertType.GATEWAY_MAC_CHANGED),
                85,
                Severity.CRITICAL,
                true,
                true,
                "RULE_2_GATEWAY_MAC_CHANGE",
                "Possible Gateway MAC Change (DEMO EVENT)",
                "Simulated defensive detection: gateway MAC differs from baseline",
                1,
                15,
                List.of("192.168.1.1"),
                List.of("Gateway IP claimed by unknown MAC")
        );

        IngestResult res = ingestService.apply(candidate, null, true, Duration.ofMinutes(15));
        auditService.record("DEMO_EVENT_CREATED", "Alert " + res.alert().id(), "Created synthetic demo alert");

        return Map.of(
                "id", res.alert().id(),
                "title", res.alert().title(),
                "isDemo", true,
                "alertType", res.alert().alertType().name(),
                "status", "NEW"
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getStatus() {
        Optional<MonitoringSession> active = sessionRepository.findFirstByStatusOrderByStartedAtDesc("ACTIVE");
        return Map.of(
                "state", active.isPresent() ? "ACTIVE" : "STOPPED",
                "interfaceName", active.map(MonitoringSession::getInterfaceName).orElse("eth0"),
                "packetsProcessed", active.map(MonitoringSession::getPacketsProcessed).orElse(0L),
                "arpPackets", active.map(MonitoringSession::getArpPackets).orElse(0L),
                "eventsDetected", active.map(MonitoringSession::getEventsDetected).orElse(0L),
                "alertsGenerated", active.map(MonitoringSession::getAlertsGenerated).orElse(0L),
                "isDemo", active.map(MonitoringSession::isDemo).orElse(false),
                "demoAvailable", demoEnabled
        );
    }

    @Transactional
    public Map<String, Object> startMonitoring(String iface) {
        String targetInterface = (iface != null && !iface.isBlank()) ? iface :
                (!defaultInterface.isBlank() ? defaultInterface : "eth0");

        Optional<MonitoringSession> current = sessionRepository.findFirstByStatusOrderByStartedAtDesc("ACTIVE");
        if (current.isPresent()) {
            return getStatus();
        }

        MonitoringSession session = MonitoringSession.builder()
                .startedAt(Instant.now())
                .interfaceName(targetInterface)
                .status("ACTIVE")
                .demo(demoEnabled)
                .build();
        sessionRepository.save(session);
        auditService.record("MONITORING_STARTED", "Interface " + targetInterface, "Started passive monitoring");

        return getStatus();
    }

    @Transactional
    public Map<String, Object> stopMonitoring() {
        Optional<MonitoringSession> current = sessionRepository.findFirstByStatusOrderByStartedAtDesc("ACTIVE");
        current.ifPresent(s -> {
            s.setStatus("STOPPED");
            s.setEndedAt(Instant.now());
            sessionRepository.save(s);
            auditService.record("MONITORING_STOPPED", "Interface " + s.getInterfaceName(), "Stopped passive monitoring");
        });
        return getStatus();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listInterfaces() {
        return List.of(
                Map.of(
                        "name", "eth0",
                        "description", "Primary Ethernet Interface",
                        "ipv4Addresses", List.of("192.168.1.50"),
                        "macAddress", "AA:BB:CC:DD:EE:01",
                        "authorized", true
                ),
                Map.of(
                        "name", "wlan0",
                        "description", "Wireless Interface",
                        "ipv4Addresses", List.of("192.168.1.51"),
                        "macAddress", "AA:BB:CC:DD:EE:02",
                        "authorized", false
                )
        );
    }

    @Transactional
    public Map<String, Object> setInterfaceAuthorization(String name, boolean authorized) {
        NetworkInterfaceEntity iface = interfaceRepository.findByName(name).orElseGet(() ->
                NetworkInterfaceEntity.builder().name(name).build());
        iface.setAuthorized(authorized);
        interfaceRepository.save(iface);
        auditService.record("INTERFACE_AUTHORIZATION_CHANGED", "Interface " + name, "Authorized: " + authorized);
        return Map.of("name", name, "authorized", authorized);
    }

    @Transactional(readOnly = true)
    public List<MonitoringSession> listSessions() {
        return sessionRepository.findByOrderByStartedAtDesc();
    }
}
