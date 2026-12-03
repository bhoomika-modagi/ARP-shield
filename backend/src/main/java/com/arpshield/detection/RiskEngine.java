package com.arpshield.detection;

import com.arpshield.entity.AlertType;
import com.arpshield.entity.Severity;
import lombok.RequiredArgsConstructor;

import java.util.Set;

@RequiredArgsConstructor
public class RiskEngine {

    private final DetectionConfig config;

    public record RiskResult(int score, Severity severity, boolean multipleIndicators) {}

    public RiskResult score(Set<AlertType> indicators) {
        if (indicators == null || indicators.isEmpty()) {
            return new RiskResult(0, Severity.LOW, false);
        }

        int total = 0;
        for (AlertType type : indicators) {
            switch (type) {
                case IP_MAC_MAPPING_CHANGED -> total += config.getIpMacChangeWeight();
                case GATEWAY_MAC_CHANGED -> total += config.getGatewayMacChangeWeight();
                case UNKNOWN_DEVICE_DETECTED -> total += config.getUnknownDeviceWeight();
                case ARP_FREQUENCY_ANOMALY -> total += config.getArpFrequencyWeight();
                case RAPID_MAPPING_CHANGE -> total += config.getRepeatedMappingWeight();
                case DUPLICATE_IP_DETECTED -> total += config.getDuplicateIpWeight();
            }
        }

        boolean multiple = indicators.size() > 1;
        int clamped = Math.min(100, Math.max(0, total));

        Severity sev;
        if (clamped >= config.getCriticalMin()) {
            sev = Severity.CRITICAL;
        } else if (clamped >= config.getHighMin()) {
            sev = Severity.HIGH;
        } else if (clamped >= config.getMediumMin()) {
            sev = Severity.MEDIUM;
        } else {
            sev = Severity.LOW;
        }

        return new RiskResult(clamped, sev, multiple);
    }
}
