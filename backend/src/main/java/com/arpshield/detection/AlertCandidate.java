package com.arpshield.detection;

import com.arpshield.entity.AlertType;
import com.arpshield.entity.Severity;

import java.time.Instant;
import java.util.List;
import java.util.Set;

public record AlertCandidate(
        Decision decision,
        Instant timestamp,
        String sourceIp,
        String sourceMac,
        String expectedMac,
        AlertType primaryType,
        Set<AlertType> indicators,
        Set<AlertType> rawIndicators,
        int riskScore,
        Severity severity,
        boolean multipleIndicators,
        boolean gatewayRelated,
        String detectionRule,
        String title,
        String description,
        int occurrenceCount,
        int framesPerMinute,
        List<String> relatedIps,
        List<String> evidenceList
) {
    public enum Decision {
        NEW,
        UPDATE,
        NONE
    }
}
