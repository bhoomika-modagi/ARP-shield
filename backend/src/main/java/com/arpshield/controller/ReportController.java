package com.arpshield.controller;

import com.arpshield.dto.ApiResponse;
import com.arpshield.entity.ReportEntity;
import com.arpshield.exception.ApiException;
import com.arpshield.service.ReportService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;
    private final com.arpshield.service.PdfReportService pdfReportService;

    @Data
    public static class GenerateReportRequest {
        private String timeRange;
    }

    @Data
    public static class ExportReportRequest {
        private String type;
        private String timeRange;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ReportEntity>>> listReports() {
        return ResponseEntity.ok(ApiResponse.ok(reportService.listReports()));
    }

    @PostMapping("/generate")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> generateReport(
            @RequestBody(required = false) GenerateReportRequest req,
            Authentication auth) {
        String timeRange = req != null && req.getTimeRange() != null ? req.getTimeRange() : "7D";
        String username = auth != null ? auth.getName() : "SYSTEM";
        return ResponseEntity.ok(ApiResponse.ok(reportService.generateReport(timeRange, username)));
    }

    @PostMapping("/export")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    public ResponseEntity<String> exportReport(
            @RequestBody ExportReportRequest req,
            Authentication auth) {

        if ("AUDIT_REPORT".equalsIgnoreCase(req.getType())) {
            boolean isAdmin = auth.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN") || a.getAuthority().equals("ADMIN"));
            if (!isAdmin) {
                throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Only administrators can export audit reports.");
            }
        }

        String csv = reportService.exportCsv(req.getType(), req.getTimeRange());
        String filename = "arpshield-" + (req.getType() != null ? req.getType().toLowerCase() : "report") + ".csv";

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(csv);
    }

    @GetMapping("/pdf")
    @PreAuthorize("hasAnyRole('ADMIN', 'ANALYST')")
    public ResponseEntity<byte[]> downloadPdfReport(
            @RequestParam(value = "timeRange", defaultValue = "7D") String timeRange,
            Authentication auth) {
        String username = auth != null ? auth.getName() : "SYSTEM";
        byte[] pdfBytes = pdfReportService.generateThreatSummaryPdf(timeRange, username);
        String filename = "arpshield-threat-summary-" + System.currentTimeMillis() + ".pdf";

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdfBytes);
    }
}
