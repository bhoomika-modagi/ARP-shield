package com.arpshield.service;

import com.arpshield.entity.Device;
import com.arpshield.entity.SecurityAlert;
import com.arpshield.entity.Severity;
import com.arpshield.repository.DeviceRepository;
import com.arpshield.repository.SecurityAlertRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final SecurityAlertRepository alertRepository;
    private final DeviceRepository deviceRepository;

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAlertTrend(String range) {
        Instant start = getRangeStart(range);
        List<SecurityAlert> alerts = alertRepository.findByCreatedAtBetween(start, Instant.now());

        Map<String, int[]> buckets = new LinkedHashMap<>();
        int intervals = "24H".equals(range) ? 6 : 7;
        long stepMinutes = Math.max(1, ChronoUnit.MINUTES.between(start, Instant.now()) / intervals);

        for (int i = 0; i < intervals; i++) {
            Instant bucketStart = start.plus(i * stepMinutes, ChronoUnit.MINUTES);
            String label = "T-" + (intervals - i);
            buckets.put(label, new int[4]); // [critical, high, medium, low]
        }

        for (SecurityAlert a : alerts) {
            String label = buckets.keySet().stream().findFirst().orElse("T-1");
            int[] counts = buckets.get(label);
            if (counts != null) {
                switch (a.getSeverity()) {
                    case CRITICAL -> counts[0]++;
                    case HIGH -> counts[1]++;
                    case MEDIUM -> counts[2]++;
                    case LOW -> counts[3]++;
                }
            }
        }

        List<Map<String, Object>> result = new ArrayList<>();
        buckets.forEach((label, counts) -> {
            result.add(Map.of(
                    "label", label,
                    "critical", counts[0],
                    "high", counts[1],
                    "medium", counts[2],
                    "low", counts[3]
            ));
        });
        return result;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getSeverityDistribution() {
        List<SecurityAlert> alerts = alertRepository.findAll();
        Map<Severity, Long> counts = new EnumMap<>(Severity.class);
        for (Severity s : Severity.values()) counts.put(s, 0L);
        for (SecurityAlert a : alerts) {
            counts.put(a.getSeverity(), counts.get(a.getSeverity()) + 1);
        }
        return counts.entrySet().stream()
                .map(e -> Map.<String, Object>of("name", e.getKey().name(), "value", e.getValue()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getEventTypes() {
        List<SecurityAlert> alerts = alertRepository.findAll();
        Map<String, Long> counts = new HashMap<>();
        for (SecurityAlert a : alerts) {
            counts.merge(a.getAlertType().name(), 1L, Long::sum);
        }
        return counts.entrySet().stream()
                .map(e -> Map.<String, Object>of("name", e.getKey(), "value", e.getValue()))
                .toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDeviceRisk() {
        List<Device> devices = deviceRepository.findAll();
        int low = 0, med = 0, high = 0, crit = 0;
        for (Device d : devices) {
            int score = d.getRiskScore();
            if (score >= 75) crit++;
            else if (score >= 50) high++;
            else if (score >= 25) med++;
            else low++;
        }

        List<Map<String, Object>> dist = List.of(
                Map.of("name", "Low (0-24)", "value", low),
                Map.of("name", "Medium (25-49)", "value", med),
                Map.of("name", "High (50-74)", "value", high),
                Map.of("name", "Critical (75-100)", "value", crit)
        );

        List<Map<String, Object>> topRisk = devices.stream()
                .sorted(Comparator.comparingInt(Device::getRiskScore).reversed())
                .limit(5)
                .map(d -> Map.<String, Object>of(
                        "id", String.valueOf(d.getId()),
                        "hostname", d.getHostname() != null ? d.getHostname() : "Unknown",
                        "ip", d.getIpAddress(),
                        "mac", d.getMacAddress(),
                        "trust", d.getTrustStatus().name(),
                        "riskScore", d.getRiskScore()
                ))
                .toList();

        return Map.of("distribution", dist, "topRisk", topRisk);
    }

    private Instant getRangeStart(String range) {
        if ("7D".equalsIgnoreCase(range)) return Instant.now().minus(7, ChronoUnit.DAYS);
        if ("30D".equalsIgnoreCase(range)) return Instant.now().minus(30, ChronoUnit.DAYS);
        if ("90D".equalsIgnoreCase(range)) return Instant.now().minus(90, ChronoUnit.DAYS);
        return Instant.now().minus(24, ChronoUnit.HOURS);
    }
}
