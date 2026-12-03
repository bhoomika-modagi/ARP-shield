package com.arpshield.service;

import com.arpshield.entity.*;
import com.arpshield.exception.ApiException;
import com.arpshield.repository.AlertTimelineEntryRepository;
import com.arpshield.repository.SecurityAlertRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.EnumSet;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AlertService {

    private final SecurityAlertRepository alertRepository;
    private final AlertTimelineEntryRepository timelineRepository;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public Page<SecurityAlert> listAlerts(String q, Severity severity, AlertStatus status, AlertType alertType, Instant since, Pageable pageable) {
        return alertRepository.searchAlerts(q, severity, status, alertType, since, pageable);
    }

    @Transactional(readOnly = true)
    public SecurityAlert getAlert(Long id) {
        return alertRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ALERT_NOT_FOUND", "Alert " + id + " not found."));
    }

    @Transactional
    public SecurityAlert transitionStatus(Long id, AlertStatus targetStatus) {
        SecurityAlert alert = getAlert(id);
        AlertStatus current = alert.getStatus();

        validateTransition(current, targetStatus);

        alert.setStatus(targetStatus);
        if (targetStatus == AlertStatus.RESOLVED) {
            alert.setResolvedAt(Instant.now());
            alert.setResolvedBy(getCurrentUsername());
        }

        String actor = getCurrentUsername();
        String label = switch (targetStatus) {
            case ACKNOWLEDGED -> "Alert acknowledged";
            case INVESTIGATING -> "Investigation started";
            case RESOLVED -> "Alert resolved";
            case DISMISSED -> "Alert dismissed";
            default -> "Status changed to " + targetStatus;
        };

        AlertTimelineEntry entry = AlertTimelineEntry.builder()
                .alert(alert)
                .occurredAt(Instant.now())
                .label(label)
                .actor(actor)
                .build();
        alert.addTimelineEntry(entry);

        SecurityAlert saved = alertRepository.save(alert);
        auditService.record("ALERT_" + targetStatus.name(), "Alert " + id, "Transitioned to " + targetStatus);

        return saved;
    }

    private void validateTransition(AlertStatus from, AlertStatus to) {
        if (from == to) return;

        Set<AlertStatus> allowed = switch (from) {
            case NEW -> EnumSet.of(AlertStatus.ACKNOWLEDGED, AlertStatus.INVESTIGATING, AlertStatus.DISMISSED);
            case ACKNOWLEDGED -> EnumSet.of(AlertStatus.INVESTIGATING, AlertStatus.RESOLVED, AlertStatus.DISMISSED);
            case INVESTIGATING -> EnumSet.of(AlertStatus.RESOLVED, AlertStatus.DISMISSED);
            case RESOLVED, DISMISSED -> EnumSet.noneOf(AlertStatus.class);
        };

        if (!allowed.contains(to)) {
            throw new ApiException(HttpStatus.CONFLICT, "INVALID_STATUS_TRANSITION",
                    "Cannot transition alert from " + from + " to " + to);
        }
    }

    private String getCurrentUsername() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        return (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getName()))
                ? auth.getName() : "SYSTEM";
    }
}
