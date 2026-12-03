package com.arpshield.controller;

import com.arpshield.dto.ApiResponse;
import com.arpshield.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    @GetMapping("/alerts")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getAlertsTrend(
            @RequestParam(defaultValue = "7D") String range) {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.getAlertTrend(range)));
    }

    @GetMapping("/severity")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getSeverity() {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.getSeverityDistribution()));
    }

    @GetMapping("/events")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getEvents() {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.getEventTypes()));
    }

    @GetMapping("/devices")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getDevices() {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.getDeviceRisk()));
    }
}
