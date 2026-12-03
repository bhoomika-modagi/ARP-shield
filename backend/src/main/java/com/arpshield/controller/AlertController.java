package com.arpshield.controller;

import com.arpshield.dto.ApiResponse;
import com.arpshield.entity.AlertStatus;
import com.arpshield.entity.AlertType;
import com.arpshield.entity.SecurityAlert;
import com.arpshield.entity.Severity;
import com.arpshield.service.AlertService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

@RestController
@RequestMapping("/api/alerts")
@RequiredArgsConstructor
public class AlertController {

    private final AlertService alertService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<SecurityAlert>>> listAlerts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Severity severity,
            @RequestParam(required = false) AlertStatus status,
            @RequestParam(required = false) AlertType type,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(defaultValue = "100") int limit) {

        Instant since = from != null ? from.atStartOfDay().toInstant(ZoneOffset.UTC) : null;
        Page<SecurityAlert> page = alertService.listAlerts(q, severity, status, type, since,
                PageRequest.of(0, Math.min(200, limit), Sort.by(Sort.Direction.DESC, "createdAt")));

        return ResponseEntity.ok()
                .header("X-Total-Count", String.valueOf(page.getTotalElements()))
                .body(ApiResponse.ok(page.getContent()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<SecurityAlert>> getAlert(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(alertService.getAlert(id)));
    }

    @PatchMapping("/{id}/acknowledge")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    public ResponseEntity<ApiResponse<SecurityAlert>> acknowledge(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(alertService.transitionStatus(id, AlertStatus.ACKNOWLEDGED)));
    }

    @PatchMapping("/{id}/investigate")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    public ResponseEntity<ApiResponse<SecurityAlert>> investigate(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(alertService.transitionStatus(id, AlertStatus.INVESTIGATING)));
    }

    @PatchMapping("/{id}/resolve")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    public ResponseEntity<ApiResponse<SecurityAlert>> resolve(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(alertService.transitionStatus(id, AlertStatus.RESOLVED)));
    }

    @PatchMapping("/{id}/dismiss")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    public ResponseEntity<ApiResponse<SecurityAlert>> dismiss(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(alertService.transitionStatus(id, AlertStatus.DISMISSED)));
    }
}
