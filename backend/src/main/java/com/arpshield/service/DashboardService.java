package com.arpshield.service;

import com.arpshield.entity.*;
import com.arpshield.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final DeviceRepository deviceRepository;
    private final SecurityAlertRepository alertRepository;
    private final ArpEventRepository arpEventRepository;
    private final MonitoringSessionRepository sessionRepository;

    @Transactional(readOnly = true)
    public Map<String, Object> getSummary() {
        List<Device> allDevices = deviceRepository.findAll();
        int totalDevices = allDevices.size();
        int onlineDevices = (int) allDevices.stream().filter(Device::isOnline).count();
        int trustedDevices = (int) allDevices.stream().filter(d -> d.getTrustStatus() == TrustStatus.TRUSTED).count();
        int unknownDevices = (int) allDevices.stream().filter(d -> d.getTrustStatus() == TrustStatus.UNKNOWN).count();
        int suspiciousDevices = (int) allDevices.stream().filter(d -> d.getTrustStatus() == TrustStatus.SUSPICIOUS || d.getTrustStatus() == TrustStatus.BLOCKED).count();
        int highRiskDevices = (int) allDevices.stream().filter(d -> d.getRiskScore() >= 50).count();

        List<AlertStatus> openStatuses = List.of(AlertStatus.NEW, AlertStatus.ACKNOWLEDGED, AlertStatus.INVESTIGATING);
        long openAlerts = alertRepository.countByStatusIn(openStatuses);
        long criticalAlerts = alertRepository.countBySeverityAndStatusIn(Severity.CRITICAL, openStatuses);
        long highAlerts = alertRepository.countBySeverityAndStatusIn(Severity.HIGH, openStatuses);

        Instant oneDayAgo = Instant.now().minus(24, ChronoUnit.HOURS);
        long arpEvents24h = arpEventRepository.countByEventTimeAfter(oneDayAgo);

        // Security score calculation (100 is best)
        int score = 100;
        List<String> reasons = new ArrayList<>();
        if (criticalAlerts > 0) {
            score -= (int) (criticalAlerts * 25);
            reasons.add(criticalAlerts + " active critical alert(s) detected");
        }
        if (highAlerts > 0) {
            score -= (int) (highAlerts * 15);
            reasons.add(highAlerts + " active high severity alert(s)");
        }
        if (suspiciousDevices > 0) {
            score -= suspiciousDevices * 10;
            reasons.add(suspiciousDevices + " suspicious/blocked device(s) on network");
        }
        score = Math.max(0, Math.min(100, score));

        String health;
        if (score >= 80) health = "Healthy";
        else if (score >= 50) health = "Warning";
        else health = "Critical";

        // Gateway
        Optional<Device> gw = deviceRepository.findFirstByIsGatewayTrue();
        Map<String, Object> gatewayMap = null;
        if (gw.isPresent()) {
            Device g = gw.get();
            gatewayMap = Map.of(
                    "ip", g.getIpAddress(),
                    "mac", g.getMacAddress(),
                    "hostname", g.getHostname() != null ? g.getHostname() : "gateway.local",
                    "vendor", g.getManufacturer() != null ? g.getManufacturer() : "Unknown",
                    "online", g.isOnline(),
                    "trust", g.getTrustStatus().name()
            );
        }

        // Monitoring status
        Optional<MonitoringSession> activeSession = sessionRepository.findFirstByStatusOrderByStartedAtDesc("ACTIVE");
        Map<String, Object> monitoringMap = Map.of(
                "state", activeSession.isPresent() ? "ACTIVE" : "STOPPED",
                "interfaceName", activeSession.map(MonitoringSession::getInterfaceName).orElse("none"),
                "packetsProcessed", activeSession.map(MonitoringSession::getPacketsProcessed).orElse(0L),
                "arpPackets", activeSession.map(MonitoringSession::getArpPackets).orElse(0L),
                "eventsDetected", activeSession.map(MonitoringSession::getEventsDetected).orElse(0L),
                "isDemo", activeSession.map(MonitoringSession::isDemo).orElse(false),
                "demoAvailable", true
        );

        // Recent alerts
        List<SecurityAlert> recentAlerts = alertRepository.findTop10ByOrderByCreatedAtDesc();
        List<Map<String, Object>> recentActivity = recentAlerts.stream().map(a -> {
            Map<String, Object> item = new HashMap<>();
            item.put("alertId", String.valueOf(a.getId()));
            item.put("time", a.getCreatedAt().toString());
            item.put("title", a.getTitle());
            item.put("target", a.getSourceIp());
            item.put("severity", a.getSeverity().name());
            item.put("riskScore", a.getRiskScore());
            item.put("status", a.getStatus().name());
            item.put("demo", a.isDemo());
            return item;
        }).toList();

        Map<String, Object> result = new HashMap<>();
        result.put("securityScore", score);
        result.put("health", health);
        result.put("scoreReasons", reasons);
        result.put("totalDevices", totalDevices);
        result.put("onlineDevices", onlineDevices);
        result.put("trustedDevices", trustedDevices);
        result.put("unknownDevices", unknownDevices);
        result.put("suspiciousDevices", suspiciousDevices);
        result.put("highRiskDevices", highRiskDevices);
        result.put("openAlerts", openAlerts);
        result.put("criticalAlerts", criticalAlerts);
        result.put("arpEvents24h", arpEvents24h);
        result.put("monitoring", monitoringMap);
        if (gatewayMap != null) result.put("gateway", gatewayMap);
        result.put("recentActivity", recentActivity);
        result.put("generatedAt", Instant.now().toString());

        return result;
    }
}
