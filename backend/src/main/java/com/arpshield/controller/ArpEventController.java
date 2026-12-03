package com.arpshield.controller;

import com.arpshield.dto.ApiResponse;
import com.arpshield.entity.ArpEventEntity;
import com.arpshield.entity.ArpOperation;
import com.arpshield.repository.ArpEventRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/arp-events")
@RequiredArgsConstructor
public class ArpEventController {

    private final ArpEventRepository arpEventRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<ArpEventEntity>>> listEvents(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) ArpOperation operation,
            @RequestParam(defaultValue = "100") int limit) {

        Page<ArpEventEntity> page = arpEventRepository.searchEvents(q, operation, PageRequest.of(0, Math.min(200, limit)));
        return ResponseEntity.ok()
                .header("X-Total-Count", String.valueOf(page.getTotalElements()))
                .body(ApiResponse.ok(page.getContent()));
    }
}
