package com.arpshield.controller;

import com.arpshield.dto.ApiResponse;
import com.arpshield.entity.MonitoringSession;
import com.arpshield.monitoring.MonitoringService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/monitoring")
@RequiredArgsConstructor
public class MonitoringController {

    private final MonitoringService monitoringService;

    @Data
    public static class StartMonitoringRequest {
        private String interfaceName;
    }

    @Data
    public static class InterfaceAuthRequest {
        private String name;
        private boolean authorized;
    }

    @GetMapping("/status")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStatus() {
        return ResponseEntity.ok(ApiResponse.ok(monitoringService.getStatus()));
    }

    @PostMapping("/start")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> startMonitoring(@RequestBody(required = false) StartMonitoringRequest req) {
        String iface = req != null ? req.getInterfaceName() : null;
        return ResponseEntity.ok(ApiResponse.ok(monitoringService.startMonitoring(iface)));
    }

    @PostMapping("/stop")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> stopMonitoring() {
        return ResponseEntity.ok(ApiResponse.ok(monitoringService.stopMonitoring()));
    }

    @GetMapping("/interfaces")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listInterfaces() {
        return ResponseEntity.ok(ApiResponse.ok(monitoringService.listInterfaces()));
    }

    @PutMapping("/interfaces/authorization")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> setAuthorization(@RequestBody InterfaceAuthRequest req) {
        return ResponseEntity.ok(ApiResponse.ok(monitoringService.setInterfaceAuthorization(req.getName(), req.isAuthorized())));
    }

    @GetMapping("/sessions")
    public ResponseEntity<ApiResponse<List<MonitoringSession>>> listSessions() {
        return ResponseEntity.ok(ApiResponse.ok(monitoringService.listSessions()));
    }

    @PostMapping("/demo-event")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> triggerDemoEvent() {
        return ResponseEntity.ok(ApiResponse.ok(monitoringService.createDemoEvent()));
    }
}
