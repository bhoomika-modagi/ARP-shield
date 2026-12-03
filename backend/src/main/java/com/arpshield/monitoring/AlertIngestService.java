package com.arpshield.monitoring;

import com.arpshield.detection.AlertCandidate;
import com.arpshield.entity.*;
import com.arpshield.repository.DeviceRepository;
import com.arpshield.repository.MonitoringSessionRepository;
import com.arpshield.repository.SecurityAlertRepository;
import com.arpshield.service.AuditService;
import com.arpshield.service.HostnameResolverService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AlertIngestService {

    private final SecurityAlertRepository alerts;
    private final DeviceRepository devices;
    private final MonitoringSessionRepository sessions;
    private final NotificationService notifications;
    private final AuditService audit;
    private final ApplicationEventPublisher events;
    private final HostnameResolverService hostnameResolver;
    private final com.arpshield.service.MacVendorResolverService macVendorResolver;

    @Transactional
    public IngestResult apply(AlertCandidate candidate, Long sessionId, boolean demo, Duration window) {
        Instant since = Instant.now().minus(window != null ? window : Duration.ofMinutes(15));
        Set<AlertType> indicators = candidate.indicators() != null ? candidate.indicators() : Set.of(candidate.primaryType());

        List<SecurityAlert> openIncidents = alerts.findOpenIncident(
                candidate.sourceIp(),
                candidate.sourceMac(),
                indicators,
                since,
                PageRequest.of(0, 1)
        );

        if (!openIncidents.isEmpty()) {
            return updateExistingIncident(openIncidents.get(0), candidate, demo);
        } else {
            return createNewIncident(candidate, sessionId, demo);
        }
    }

    private IngestResult updateExistingIncident(SecurityAlert existing, AlertCandidate candidate, boolean demo) {
        Severity oldSeverity = existing.getSeverity();
        int oldScore = existing.getRiskScore();

        existing.setRiskScore(candidate.riskScore());
        existing.setSeverity(candidate.severity());
        existing.setOccurrenceCount(candidate.occurrenceCount());
        existing.setLastOccurrenceAt(Instant.now());

        // Upgrade alert type if primary has higher weight/severity
        if (candidate.primaryType() != null) {
            existing.setAlertType(candidate.primaryType());
        }

        AlertEvidence ev = existing.getEvidence();
        if (ev != null) {
            Set<String> allIndicators = new TreeSet<>();
            if (ev.getCorrelatedIndicators() != null && !ev.getCorrelatedIndicators().isBlank()) {
                allIndicators.addAll(Arrays.asList(ev.getCorrelatedIndicators().split(",")));
            }
            if (candidate.indicators() != null) {
                allIndicators.addAll(candidate.indicators().stream().map(Enum::name).toList());
            }
            ev.setCorrelatedIndicators(String.join(",", allIndicators));
            ev.setArpEventCount(candidate.occurrenceCount());
            ev.setFramesPerMinute(candidate.framesPerMinute());
        }

        boolean escalated = candidate.severity().ordinal() > oldSeverity.ordinal()
                || candidate.riskScore() > oldScore;

        if (escalated) {
            notifications.notifyAlert(existing, false);
        }

        SecurityAlert saved = alerts.save(existing);
        events.publishEvent(new AlertChangedEvent(saved, true));

        IngestResult.AlertView view = new IngestResult.AlertView(
                String.valueOf(saved.getId()),
                saved.getAlertType(),
                saved.isDemo(),
                saved.getTitle(),
                saved.getTimeline() != null ? saved.getTimeline() : List.of()
        );
        return new IngestResult(false, escalated, view);
    }

    private IngestResult createNewIncident(AlertCandidate candidate, Long sessionId, boolean demo) {
        Device device = devices.findByMacAddress(candidate.sourceMac()).orElseGet(() -> {
            String resolvedHostname = hostnameResolver.resolve(candidate.sourceIp());
            String vendor = macVendorResolver.resolve(candidate.sourceMac());
            boolean isRandomized = macVendorResolver.isRandomizedMac(candidate.sourceMac());
            Device newDev = Device.builder()
                    .ipAddress(candidate.sourceIp())
                    .macAddress(candidate.sourceMac())
                    .hostname(resolvedHostname)
                    .manufacturer(vendor)
                    .vendorName(vendor)
                    .isRandomizedMac(isRandomized)
                    .trustStatus(TrustStatus.UNKNOWN)
                    .deviceType(DeviceType.UNKNOWN)
                    .firstSeen(Instant.now())
                    .lastSeen(Instant.now())
                    .online(true)
                    .build();
            return devices.save(newDev);
        });

        String title = candidate.title();
        if (demo && (title == null || !title.contains("(DEMO EVENT)"))) {
            title = (title != null ? title : "Simulated Detection") + " (DEMO EVENT)";
        }

        String observedVendor = macVendorResolver.resolve(candidate.sourceMac());
        String expectedVendor = candidate.expectedMac() != null ? macVendorResolver.resolve(candidate.expectedMac()) : null;

        SecurityAlert alert = SecurityAlert.builder()
                .alertType(candidate.primaryType())
                .severity(candidate.severity())
                .riskScore(candidate.riskScore())
                .status(AlertStatus.NEW)
                .title(title)
                .sourceIp(candidate.sourceIp())
                .sourceMac(candidate.sourceMac())
                .observedMac(candidate.sourceMac())
                .expectedMac(candidate.expectedMac())
                .expectedVendor(expectedVendor)
                .observedVendor(observedVendor)
                .detectionRule(candidate.detectionRule())
                .gatewayRelated(candidate.gatewayRelated())
                .demo(demo)
                .device(device)
                .sessionId(sessionId)
                .occurrenceCount(candidate.occurrenceCount())
                .lastOccurrenceAt(Instant.now())
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .description(candidate.description())
                .timeline(new ArrayList<>())
                .build();

        AlertEvidence evidence = AlertEvidence.builder()
                .alert(alert)
                .previousMac(candidate.expectedMac())
                .arpEventCount(candidate.occurrenceCount())
                .framesPerMinute(candidate.framesPerMinute())
                .relatedIps(candidate.relatedIps() != null ? String.join(",", candidate.relatedIps()) : null)
                .correlatedIndicators(candidate.indicators() != null ?
                        candidate.indicators().stream().map(Enum::name).collect(Collectors.joining(",")) : null)
                .build();
        alert.setEvidence(evidence);

        // One entry per indicator rule plus 'Alert generated'
        if (candidate.indicators() != null) {
            for (AlertType ind : candidate.indicators()) {
                AlertTimelineEntry entry = AlertTimelineEntry.builder()
                        .alert(alert)
                        .occurredAt(Instant.now())
                        .label("Rule triggered: " + ind.name())
                        .actor("SYSTEM")
                        .build();
                alert.addTimelineEntry(entry);
            }
        }
        AlertTimelineEntry genEntry = AlertTimelineEntry.builder()
                .alert(alert)
                .occurredAt(Instant.now())
                .label("Alert generated")
                .actor("SYSTEM")
                .build();
        alert.addTimelineEntry(genEntry);

        SecurityAlert saved = alerts.save(alert);
        audit.record("ALERT_GENERATED", "Alert " + saved.getId(), saved.getTitle());
        notifications.notifyAlert(saved, false);
        events.publishEvent(new AlertChangedEvent(saved, false));

        IngestResult.AlertView view = new IngestResult.AlertView(
                String.valueOf(saved.getId()),
                saved.getAlertType(),
                saved.isDemo(),
                saved.getTitle(),
                saved.getTimeline()
        );
        return new IngestResult(true, false, view);
    }
}
