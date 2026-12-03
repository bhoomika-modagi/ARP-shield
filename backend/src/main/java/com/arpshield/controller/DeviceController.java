package com.arpshield.controller;

import com.arpshield.dto.ApiResponse;
import com.arpshield.entity.Device;
import com.arpshield.entity.DeviceType;
import com.arpshield.entity.IpMacMapping;
import com.arpshield.entity.TrustStatus;
import com.arpshield.service.DeviceService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/devices")
@RequiredArgsConstructor
public class DeviceController {

    private final DeviceService deviceService;

    @Data
    public static class TrustUpdateRequest {
        private TrustStatus trustStatus;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Device>>> listDevices(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) TrustStatus trust,
            @RequestParam(required = false) DeviceType type,
            @RequestParam(required = false) Boolean online,
            @RequestParam(required = false) Integer minRisk,
            @RequestParam(defaultValue = "100") int limit) {

        Page<Device> page = deviceService.listDevices(q, trust, type, online, minRisk,
                PageRequest.of(0, Math.min(200, limit), Sort.by(Sort.Direction.DESC, "lastSeen")));

        return ResponseEntity.ok()
                .header("X-Total-Count", String.valueOf(page.getTotalElements()))
                .body(ApiResponse.ok(page.getContent()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Device>> getDevice(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(deviceService.getDevice(id)));
    }

    @GetMapping("/{id}/history")
    public ResponseEntity<ApiResponse<List<IpMacMapping>>> getHistory(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(deviceService.getDeviceHistory(id)));
    }

    @PatchMapping("/{id}/trust")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    public ResponseEntity<ApiResponse<Device>> updateTrust(@PathVariable Long id, @RequestBody TrustUpdateRequest req) {
        Device updated = deviceService.updateTrust(id, req.getTrustStatus());
        return ResponseEntity.ok(ApiResponse.ok(updated));
    }

    /**
     * Triggers a live DNS reverse-lookup for the device's IP and persists the
     * resolved hostname. Safe to call repeatedly — it only updates when a
     * result is actually found.
     */
    @PostMapping("/{id}/resolve-hostname")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> resolveHostname(@PathVariable Long id) {
        Device updated = deviceService.resolveHostname(id);
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "id", updated.getId(),
                "ipAddress", updated.getIpAddress(),
                "hostname", updated.getHostname() != null ? updated.getHostname() : ""
        )));
    }
}
