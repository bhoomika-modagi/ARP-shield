package com.arpshield.service;

import com.arpshield.entity.AlertStatus;
import com.arpshield.entity.Device;
import com.arpshield.entity.ReportEntity;
import com.arpshield.entity.SecurityAlert;
import com.arpshield.repository.DeviceRepository;
import com.arpshield.repository.ReportRepository;
import com.arpshield.repository.SecurityAlertRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final ReportRepository reportRepository;
    private final SecurityAlertRepository alertRepository;
    private final DeviceRepository deviceRepository;
    private final com.arpshield.repository.AuditLogRepository auditLogRepository;
    private final ObjectMapper objectMapper;

    @Transactional
    public Map<String, Object> generateReport(String timeRange, String username) {
        Instant now = Instant.now();
        Instant start = "24H".equals(timeRange) ? now.minus(24, ChronoUnit.HOURS) : now.minus(7, ChronoUnit.DAYS);

        List<SecurityAlert> alerts = alertRepository.findAll();
        List<Device> devices = deviceRepository.findAll();

        long activeThreats = alerts.stream().filter(a -> a.getStatus() != AlertStatus.RESOLVED && a.getStatus() != AlertStatus.DISMISSED).count();
        long resolvedThreats = alerts.stream().filter(a -> a.getStatus() == AlertStatus.RESOLVED).count();

        int score = 100;
        if (activeThreats > 0) score -= (int) (activeThreats * 15);
        score = Math.max(0, Math.min(100, score));

        List<String> topRisks = alerts.stream()
                .filter(a -> a.getStatus() != AlertStatus.RESOLVED && a.getStatus() != AlertStatus.DISMISSED)
                .sorted(Comparator.comparingInt(SecurityAlert::getRiskScore).reversed())
                .limit(5)
                .map(SecurityAlert::getTitle)
                .toList();

        Map<String, Object> reportData = new HashMap<>();
        reportData.put("timeRange", timeRange != null ? timeRange : "7D");
        reportData.put("securityScore", score);
        reportData.put("totalDevicesCount", devices.size());
        reportData.put("activeThreatsCount", (int) activeThreats);
        reportData.put("resolvedThreatsCount", (int) resolvedThreats);
        reportData.put("criticalIncidentsCount", (int) alerts.stream().filter(a -> a.getSeverity().name().equals("CRITICAL")).count());
        reportData.put("summaryText", "Automated Security Audit Report generated from active network state.");
        reportData.put("topRisks", topRisks);
        reportData.put("recommendations", List.of("Investigate suspicious IP-MAC changes", "Verify authorized network gateways"));

        try {
            ReportEntity entity = ReportEntity.builder()
                    .reportType("SECURITY_SUMMARY")
                    .title("Security Report (" + timeRange + ")")
                    .timeRange(timeRange != null ? timeRange : "7D")
                    .rangeStart(start)
                    .rangeEnd(now)
                    .generatedAt(now)
                    .generatedBy(username != null ? username : "SYSTEM")
                    .content(objectMapper.writeValueAsString(reportData))
                    .build();
            reportRepository.save(entity);
            reportData.put("id", String.valueOf(entity.getId()));
        } catch (Exception e) {
            reportData.put("id", "1");
        }

        return reportData;
    }

    @Transactional(readOnly = true)
    public List<ReportEntity> listReports() {
        return reportRepository.findAllByOrderByGeneratedAtDesc();
    }

    @Transactional(readOnly = true)
    public String exportCsv(String type, String timeRange) {
        StringBuilder sb = new StringBuilder();

        if ("DEVICE_REPORT".equalsIgnoreCase(type)) {
            sb.append("ID,IP_ADDRESS,MAC_ADDRESS,HOSTNAME,TRUST_STATUS,RISK_SCORE\n");
            List<Device> devices = deviceRepository.findAll();
            for (Device d : devices) {
                sb.append(escapeCsv(String.valueOf(d.getId()))).append(",")
                  .append(escapeCsv(d.getIpAddress())).append(",")
                  .append(escapeCsv(d.getMacAddress())).append(",")
                  .append(escapeCsv(d.getHostname())).append(",")
                  .append(escapeCsv(d.getTrustStatus() != null ? d.getTrustStatus().name() : "")).append(",")
                  .append(d.getRiskScore()).append("\n");
            }
        } else if ("ALERT_REPORT".equalsIgnoreCase(type) || "THREAT_REPORT".equalsIgnoreCase(type)) {
            sb.append("ID,TYPE,SEVERITY,RISK_SCORE,STATUS,SOURCE_IP,SOURCE_MAC,TITLE\n");
            List<SecurityAlert> alerts = alertRepository.findAll();
            for (SecurityAlert a : alerts) {
                sb.append(escapeCsv(String.valueOf(a.getId()))).append(",")
                  .append(escapeCsv(a.getAlertType() != null ? a.getAlertType().name() : "")).append(",")
                  .append(escapeCsv(a.getSeverity() != null ? a.getSeverity().name() : "")).append(",")
                  .append(a.getRiskScore()).append(",")
                  .append(escapeCsv(a.getStatus() != null ? a.getStatus().name() : "")).append(",")
                  .append(escapeCsv(a.getSourceIp())).append(",")
                  .append(escapeCsv(a.getSourceMac())).append(",")
                  .append(escapeCsv(a.getTitle())).append("\n");
            }
        } else if ("AUDIT_REPORT".equalsIgnoreCase(type)) {
            sb.append("ID,TIMESTAMP,USER,ACTION,RESOURCE,IP_ADDRESS,DETAILS\n");
            List<com.arpshield.entity.AuditLog> auditLogs = auditLogRepository.findAll();
            for (com.arpshield.entity.AuditLog a : auditLogs) {
                sb.append(escapeCsv(String.valueOf(a.getId()))).append(",")
                  .append(escapeCsv(a.getOccurredAt() != null ? a.getOccurredAt().toString() : "")).append(",")
                  .append(escapeCsv(a.getUsername())).append(",")
                  .append(escapeCsv(a.getAction())).append(",")
                  .append(escapeCsv(a.getResource())).append(",")
                  .append(escapeCsv(a.getIpAddress())).append(",")
                  .append(escapeCsv(a.getDetails())).append("\n");
            }
        } else {
            // SECURITY_SUMMARY or general overview
            List<Device> devices = deviceRepository.findAll();
            List<SecurityAlert> alerts = alertRepository.findAll();
            long activeThreats = alerts.stream().filter(a -> a.getStatus() != AlertStatus.RESOLVED && a.getStatus() != AlertStatus.DISMISSED).count();
            long resolvedThreats = alerts.stream().filter(a -> a.getStatus() == AlertStatus.RESOLVED).count();
            long criticalThreats = alerts.stream().filter(a -> a.getSeverity() != null && "CRITICAL".equalsIgnoreCase(a.getSeverity().name())).count();
            int score = 100;
            if (activeThreats > 0) score -= (int) (activeThreats * 15);
            score = Math.max(0, Math.min(100, score));

            sb.append("METRIC,VALUE\n");
            sb.append("Report Type,Security Assessment Summary\n");
            sb.append("Time Window,").append(escapeCsv(timeRange != null ? timeRange : "7D")).append("\n");
            sb.append("Generated At,").append(escapeCsv(Instant.now().toString())).append("\n");
            sb.append("Security Score,").append(score).append("/100\n");
            sb.append("Total Devices Tracked,").append(devices.size()).append("\n");
            sb.append("Unresolved Alerts,").append(activeThreats).append("\n");
            sb.append("Resolved Alerts,").append(resolvedThreats).append("\n");
            sb.append("Critical Alerts,").append(criticalThreats).append("\n");
            sb.append("\n");
            sb.append("ID,TYPE,SEVERITY,RISK_SCORE,STATUS,SOURCE_IP,SOURCE_MAC,TITLE\n");
            for (SecurityAlert a : alerts) {
                sb.append(escapeCsv(String.valueOf(a.getId()))).append(",")
                  .append(escapeCsv(a.getAlertType() != null ? a.getAlertType().name() : "")).append(",")
                  .append(escapeCsv(a.getSeverity() != null ? a.getSeverity().name() : "")).append(",")
                  .append(a.getRiskScore()).append(",")
                  .append(escapeCsv(a.getStatus() != null ? a.getStatus().name() : "")).append(",")
                  .append(escapeCsv(a.getSourceIp())).append(",")
                  .append(escapeCsv(a.getSourceMac())).append(",")
                  .append(escapeCsv(a.getTitle())).append("\n");
            }
        }

        return sb.toString();
    }

    private String escapeCsv(String value) {
        if (value == null) return "";
        // Spreadsheet formula injection mitigation: prefix with apostrophe if it starts with =, +, -, @
        String sanitized = value;
        if (sanitized.startsWith("=") || sanitized.startsWith("+") || sanitized.startsWith("-") || sanitized.startsWith("@")) {
            sanitized = "'" + sanitized;
        }
        if (sanitized.contains(",") || sanitized.contains("\"") || sanitized.contains("\n")) {
            sanitized = "\"" + sanitized.replace("\"", "\"\"") + "\"";
        }
        return sanitized;
    }
}
