package com.arpshield.controller;

import com.arpshield.dto.ApiResponse;
import com.arpshield.service.TopologyService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/network")
@RequiredArgsConstructor
public class TopologyController {

    private final TopologyService topologyService;

    @GetMapping("/topology")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getTopology() {
        return ResponseEntity.ok(ApiResponse.ok(topologyService.getTopology()));
    }
}
