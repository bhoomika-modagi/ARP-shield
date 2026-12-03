package com.arpshield.controller;

import com.arpshield.dto.ApiResponse;
import com.arpshield.service.SimulationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/simulation")
@RequiredArgsConstructor
@Tag(name = "Simulation", description = "Attack simulation endpoints for presentation and demonstration")
public class SimulationController {

    private final SimulationService simulationService;

    @GetMapping("/scenarios")
    @Operation(summary = "List all attack simulation scenarios available")
    public ResponseEntity<ApiResponse<List<Map<String, String>>>> listScenarios() {
        return ResponseEntity.ok(ApiResponse.ok(List.of(
                Map.of(
                        "id", "mitm",
                        "name", "MitM / Gateway Spoof",
                        "description", "Fake an attacker broadcasting ARP replies claiming the default gateway's MAC address.",
                        "severity", "CRITICAL",
                        "riskScore", "95"
                ),
                Map.of(
                        "id", "ip-conflict",
                        "name", "IP Conflict",
                        "description", "Fake two distinct devices concurrently claiming the same IP address.",
                        "severity", "HIGH",
                        "riskScore", "75"
                ),
                Map.of(
                        "id", "arp-storm",
                        "name", "ARP Storm",
                        "description", "Fake a high-frequency burst of ARP broadcast traffic exceeding safe thresholds.",
                        "severity", "HIGH",
                        "riskScore", "80"
                ),
                Map.of(
                        "id", "mac-hopper",
                        "name", "MAC Hopper",
                        "description", "Fake a single rogue hardware address rapidly hopping across multiple IP addresses.",
                        "severity", "HIGH",
                        "riskScore", "85"
                )
        )));
    }

    @PostMapping("/mitm")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    @Operation(summary = "Trigger MitM / Gateway Spoof attack simulation")
    public ResponseEntity<ApiResponse<Map<String, Object>>> triggerMitm() {
        return ResponseEntity.ok(ApiResponse.ok(simulationService.simulateMitmGatewaySpoof()));
    }

    @PostMapping("/ip-conflict")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    @Operation(summary = "Trigger IP Address Conflict simulation")
    public ResponseEntity<ApiResponse<Map<String, Object>>> triggerIpConflict() {
        return ResponseEntity.ok(ApiResponse.ok(simulationService.simulateIpConflict()));
    }

    @PostMapping("/arp-storm")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    @Operation(summary = "Trigger ARP Storm flood simulation")
    public ResponseEntity<ApiResponse<Map<String, Object>>> triggerArpStorm() {
        return ResponseEntity.ok(ApiResponse.ok(simulationService.simulateArpStorm()));
    }

    @PostMapping("/mac-hopper")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    @Operation(summary = "Trigger MAC Hopping simulation")
    public ResponseEntity<ApiResponse<Map<String, Object>>> triggerMacHopper() {
        return ResponseEntity.ok(ApiResponse.ok(simulationService.simulateMacHopper()));
    }

    @PostMapping("/trigger/{scenario}")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    @Operation(summary = "Trigger a simulation scenario by identifier")
    public ResponseEntity<ApiResponse<Map<String, Object>>> triggerScenario(@PathVariable String scenario) {
        return ResponseEntity.ok(ApiResponse.ok(simulationService.simulateScenario(scenario)));
    }
}
