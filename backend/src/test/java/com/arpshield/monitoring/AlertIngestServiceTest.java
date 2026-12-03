package com.arpshield.monitoring;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

import com.arpshield.detection.AlertCandidate;
import com.arpshield.detection.DetectionConfig;
import com.arpshield.detection.RiskEngine;
import com.arpshield.entity.*;
import com.arpshield.repository.DeviceRepository;
import com.arpshield.repository.MonitoringSessionRepository;
import com.arpshield.repository.SecurityAlertRepository;
import com.arpshield.service.AuditService;
import java.time.Duration;
import java.time.Instant;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Pageable;

@ExtendWith(MockitoExtension.class)
class AlertIngestServiceTest {
    private static final Duration WINDOW = Duration.ofMinutes(15);

    @Mock SecurityAlertRepository alerts;
    @Mock DeviceRepository devices;
    @Mock MonitoringSessionRepository sessions;
    @Mock NotificationService notifications;
    @Mock AuditService audit;
    @Mock ApplicationEventPublisher events;

    AlertIngestService service;
    final RiskEngine risk = new RiskEngine(DetectionConfig.defaults("192.168.1.1"));

    @BeforeEach
    void setUp() {
        service = new AlertIngestService(alerts, devices, sessions, notifications, audit, events);
    }

    private Device device() {
        Device d = new Device();
        d.setId(5L);
        d.setIpAddress("192.168.1.1");
        d.setMacAddress("BB:BB:BB:BB:BB:BB");
        d.setTrustStatus(TrustStatus.UNKNOWN);
        return d;
    }

    private AlertCandidate candidate(AlertCandidate.Decision decision, Set<AlertType> indicators, AlertType primary, int count) {
        RiskEngine.RiskResult r = risk.score(indicators);
        return new AlertCandidate(decision, Instant.parse("2026-01-01T10:00:00Z"), "192.168.1.1", "BB:BB:BB:BB:BB:BB",
                "AA:BB:CC:11:22:33", primary, indicators, indicators, r.score(), r.severity(), r.multipleIndicators(), true,
                "RULE_X", "Possible Gateway MAC Change", "desc", count, 12, List.of(), List.of());
    }

    @Test
    void newIncidentCreatesAnAlertWithEvidenceTimelineAuditAndNotification() {
        when(devices.findByMacAddress("BB:BB:BB:BB:BB:BB")).thenReturn(Optional.of(device()));
        when(alerts.findOpenIncident(anyString(), anyString(), anyCollection(), any(Instant.class), any(Pageable.class))).thenReturn(List.of());
        when(alerts.save(any(SecurityAlert.class))).thenAnswer(inv -> {
            SecurityAlert a = inv.getArgument(0);
            a.setId(42L);
            a.setCreatedAt(Instant.now());
            a.setUpdatedAt(Instant.now());
            return a;
        });
        Set<AlertType> ind = EnumSet.of(AlertType.IP_MAC_MAPPING_CHANGED, AlertType.GATEWAY_MAC_CHANGED);

        IngestResult r = service.apply(candidate(AlertCandidate.Decision.NEW, ind, AlertType.GATEWAY_MAC_CHANGED, 1), 7L, false, WINDOW);

        assertTrue(r.created());
        assertEquals("42", r.alert().id());
        assertEquals(AlertType.GATEWAY_MAC_CHANGED, r.alert().alertType());
        assertFalse(r.alert().isDemo());
        assertEquals(3, r.alert().timeline().size(), "one entry per rule plus 'Alert generated'");
        verify(audit).record(eq("ALERT_GENERATED"), eq("Alert 42"), anyString());
        verify(notifications).notifyAlert(any(SecurityAlert.class), eq(false));
        verify(events).publishEvent(any(AlertChangedEvent.class));
    }

    @Test
    void demoAlertsAreLabelledAndFlagged() {
        when(devices.findByMacAddress("BB:BB:BB:BB:BB:BB")).thenReturn(Optional.of(device()));
        when(alerts.findOpenIncident(anyString(), anyString(), anyCollection(), any(Instant.class), any(Pageable.class))).thenReturn(List.of());
        when(alerts.save(any(SecurityAlert.class))).thenAnswer(inv -> {
            SecurityAlert a = inv.getArgument(0);
            a.setId(1L);
            a.setCreatedAt(Instant.now());
            a.setUpdatedAt(Instant.now());
            return a;
        });

        IngestResult r = service.apply(candidate(AlertCandidate.Decision.NEW, EnumSet.of(AlertType.GATEWAY_MAC_CHANGED),
                AlertType.GATEWAY_MAC_CHANGED, 1), null, true, WINDOW);

        assertTrue(r.alert().isDemo());
        assertTrue(r.alert().title().endsWith("(DEMO EVENT)"));
    }

    @Test
    void sameIncidentWithinTheWindowUpdatesTheExistingAlertInsteadOfCreatingAnother() {
        SecurityAlert existing = new SecurityAlert();
        existing.setId(9L);
        existing.setAlertType(AlertType.IP_MAC_MAPPING_CHANGED);
        existing.setSeverity(Severity.MEDIUM);
        existing.setRiskScore(25);
        existing.setStatus(AlertStatus.ACKNOWLEDGED);
        existing.setTitle("Suspicious IP-MAC Mapping Change");
        existing.setSourceIp("192.168.1.1");
        existing.setSourceMac("BB:BB:BB:BB:BB:BB");
        existing.setObservedMac("BB:BB:BB:BB:BB:BB");
        existing.setDetectionRule("RULE_1");
        existing.setDevice(device());
        existing.setOccurrenceCount(3);
        AlertEvidence ev = new AlertEvidence();
        ev.setCorrelatedIndicators("IP_MAC_MAPPING_CHANGED");
        existing.setEvidence(ev);
        when(alerts.findOpenIncident(anyString(), anyString(), anyCollection(), any(Instant.class), any(Pageable.class))).thenReturn(List.of(existing));
        when(alerts.save(any(SecurityAlert.class))).thenAnswer(inv -> inv.getArgument(0));

        Set<AlertType> ind = EnumSet.of(AlertType.IP_MAC_MAPPING_CHANGED, AlertType.GATEWAY_MAC_CHANGED);
        IngestResult r = service.apply(candidate(AlertCandidate.Decision.UPDATE, ind, AlertType.GATEWAY_MAC_CHANGED, 40), 7L, false, WINDOW);

        assertFalse(r.created());
        assertTrue(r.escalated());
        assertEquals(AlertStatus.ACKNOWLEDGED, existing.getStatus(), "analyst's status is preserved");
        assertEquals(AlertType.GATEWAY_MAC_CHANGED, existing.getAlertType(), "headline type upgraded to the higher-priority indicator");
        assertEquals(65, existing.getRiskScore());
        assertEquals(Severity.HIGH, existing.getSeverity());
        assertEquals(40, existing.getOccurrenceCount());
        assertTrue(ev.getCorrelatedIndicators().contains("GATEWAY_MAC_CHANGED"));
        verify(notifications).notifyAlert(any(SecurityAlert.class), eq(false)); // severity rose MEDIUM -> HIGH
        ArgumentCaptor<AlertChangedEvent> cap = ArgumentCaptor.forClass(AlertChangedEvent.class);
        verify(events).publishEvent(cap.capture());
        assertTrue(cap.getValue().update());
        verify(alerts, times(1)).save(any(SecurityAlert.class));
    }
}
