package com.arpshield.service;

import com.arpshield.entity.AlertStatus;
import com.arpshield.entity.Device;
import com.arpshield.entity.SecurityAlert;
import com.arpshield.repository.DeviceRepository;
import com.arpshield.repository.SecurityAlertRepository;
import com.lowagie.text.*;
import com.lowagie.text.pdf.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class PdfReportService {

    private final SecurityAlertRepository alertRepository;
    private final DeviceRepository deviceRepository;

    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter
            .ofPattern("yyyy-MM-dd HH:mm:ss z")
            .withZone(ZoneId.systemDefault());

    private static final Color COLOR_PRIMARY = new Color(15, 23, 42);       // #0F172A
    private static final Color COLOR_CYAN = new Color(8, 145, 178);         // #0891B2
    private static final Color COLOR_BG_LIGHT = new Color(248, 250, 252);   // #F8FAFC
    private static final Color COLOR_BORDER = new Color(226, 232, 240);     // #E2E8F0
    private static final Color COLOR_TEXT_MUTED = new Color(100, 116, 139); // #64748B
    private static final Color COLOR_CRITICAL = new Color(220, 38, 38);     // #DC2626
    private static final Color COLOR_HIGH = new Color(234, 88, 12);         // #EA580C
    private static final Color COLOR_MEDIUM = new Color(217, 119, 6);       // #D97706
    private static final Color COLOR_LOW = new Color(37, 99, 235);          // #2563EB
    private static final Color COLOR_SUCCESS = new Color(22, 163, 74);      // #16A34A

    public byte[] generateThreatSummaryPdf(String timeRange, String requestedBy) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document document = new Document(PageSize.A4, 36, 36, 50, 45);
            PdfWriter writer = PdfWriter.getInstance(document, out);
            writer.setPageEvent(new HeaderFooterPageEvent());

            document.open();

            // Fetch live data
            List<SecurityAlert> alerts = alertRepository.findAll();
            List<Device> devices = deviceRepository.findAll();

            long activeThreats = alerts.stream()
                    .filter(a -> a.getStatus() != AlertStatus.RESOLVED && a.getStatus() != AlertStatus.DISMISSED)
                    .count();
            long resolvedThreats = alerts.stream()
                    .filter(a -> a.getStatus() == AlertStatus.RESOLVED)
                    .count();
            long criticalThreats = alerts.stream()
                    .filter(a -> "CRITICAL".equalsIgnoreCase(a.getSeverity().name())
                            && a.getStatus() != AlertStatus.RESOLVED
                            && a.getStatus() != AlertStatus.DISMISSED)
                    .count();

            int securityScore = 100;
            if (activeThreats > 0) {
                securityScore -= (int) (activeThreats * 15);
            }
            securityScore = Math.max(0, Math.min(100, securityScore));

            // Document Title Banner
            addTitleBanner(document, requestedBy);

            // Executive Summary KPIs
            addExecutiveSummary(document, securityScore, devices.size(), (int) activeThreats, (int) resolvedThreats, (int) criticalThreats);

            document.add(Chunk.NEWLINE);

            // Active Security Threats Section
            addThreatsTable(document, alerts);

            document.add(Chunk.NEWLINE);

            // Device Posture Section
            addDeviceSummaryTable(document, devices);

            document.add(Chunk.NEWLINE);

            // Recommended Action Items
            addRecommendations(document, activeThreats > 0, criticalThreats > 0);

            document.close();
            return out.toByteArray();
        } catch (Exception e) {
            log.error("Failed to generate threat summary PDF: {}", e.getMessage(), e);
            throw new RuntimeException("Error generating PDF threat report: " + e.getMessage(), e);
        }
    }

    private void addTitleBanner(Document doc, String requestedBy) throws DocumentException {
        PdfPTable headerTable = new PdfPTable(2);
        headerTable.setWidthPercentage(100);
        headerTable.setWidths(new float[]{65f, 35f});

        // Left cell: Title & Subtitle
        PdfPCell leftCell = new PdfPCell();
        leftCell.setBorder(Rectangle.NO_BORDER);
        leftCell.setPadding(0);

        Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, COLOR_PRIMARY);
        Paragraph title = new Paragraph("ARP-SHIELD SECURITY INTELLIGENCE", titleFont);
        title.setSpacingAfter(3);
        leftCell.addElement(title);

        Font subtitleFont = FontFactory.getFont(FontFactory.HELVETICA, 10, COLOR_CYAN);
        Paragraph subtitle = new Paragraph("Automated Threat Assessment & Security Posture Report", subtitleFont);
        leftCell.addElement(subtitle);

        // Right cell: Metadata
        PdfPCell rightCell = new PdfPCell();
        rightCell.setBorder(Rectangle.NO_BORDER);
        rightCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        rightCell.setPadding(0);

        Font metaFont = FontFactory.getFont(FontFactory.HELVETICA, 8, COLOR_TEXT_MUTED);
        Paragraph meta = new Paragraph();
        meta.setAlignment(Element.ALIGN_RIGHT);
        meta.add(new Phrase("Generated: " + DATE_FORMAT.format(Instant.now()) + "\n", metaFont));
        meta.add(new Phrase("Operator: " + (requestedBy != null ? requestedBy : "SYSTEM") + "\n", metaFont));
        meta.add(new Phrase("Classification: CONFIDENTIAL / INTERNAL\n", metaFont));
        rightCell.addElement(meta);

        headerTable.addCell(leftCell);
        headerTable.addCell(rightCell);
        doc.add(headerTable);

        // Divider rule
        PdfPTable divider = new PdfPTable(1);
        divider.setWidthPercentage(100);
        divider.setSpacingBefore(8);
        divider.setSpacingAfter(14);
        PdfPCell divCell = new PdfPCell();
        divCell.setBorder(Rectangle.BOTTOM);
        divCell.setBorderColorBottom(COLOR_CYAN);
        divCell.setBorderWidthBottom(2f);
        divCell.setPadding(0);
        divCell.setFixedHeight(2f);
        divider.addCell(divCell);
        doc.add(divider);
    }

    private void addExecutiveSummary(Document doc, int score, int deviceCount, int active, int resolved, int critical) throws DocumentException {
        Font secTitleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, COLOR_PRIMARY);
        Paragraph secTitle = new Paragraph("1. EXECUTIVE SUMMARY & POSTURE OVERVIEW", secTitleFont);
        secTitle.setSpacingAfter(8);
        doc.add(secTitle);

        PdfPTable kpiTable = new PdfPTable(4);
        kpiTable.setWidthPercentage(100);
        kpiTable.setWidths(new float[]{25f, 25f, 25f, 25f});

        Color scoreColor = score >= 80 ? COLOR_SUCCESS : score >= 50 ? COLOR_MEDIUM : COLOR_CRITICAL;
        String postureLabel = score >= 80 ? "HEALTHY" : score >= 50 ? "WARNING" : "CRITICAL";

        addKpiBox(kpiTable, "SECURITY SCORE", score + " / 100 (" + postureLabel + ")", scoreColor);
        addKpiBox(kpiTable, "MONITORED DEVICES", String.valueOf(deviceCount), COLOR_PRIMARY);
        addKpiBox(kpiTable, "ACTIVE THREATS", String.valueOf(active), active > 0 ? COLOR_CRITICAL : COLOR_SUCCESS);
        addKpiBox(kpiTable, "CRITICAL INCIDENTS", String.valueOf(critical), critical > 0 ? COLOR_CRITICAL : COLOR_TEXT_MUTED);

        doc.add(kpiTable);
    }

    private void addKpiBox(PdfPTable table, String label, String value, Color valueColor) {
        PdfPCell cell = new PdfPCell();
        cell.setBackgroundColor(COLOR_BG_LIGHT);
        cell.setBorderColor(COLOR_BORDER);
        cell.setBorderWidth(1f);
        cell.setPadding(8);

        Font labelFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 7, COLOR_TEXT_MUTED);
        Paragraph pLabel = new Paragraph(label, labelFont);
        cell.addElement(pLabel);

        Font valFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, valueColor);
        Paragraph pVal = new Paragraph(value, valFont);
        pVal.setSpacingBefore(3);
        cell.addElement(pVal);

        table.addCell(cell);
    }

    private void addThreatsTable(Document doc, List<SecurityAlert> alerts) throws DocumentException {
        Font secTitleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, COLOR_PRIMARY);
        Paragraph secTitle = new Paragraph("2. RECENT DETECTED THREATS & INCIDENTS", secTitleFont);
        secTitle.setSpacingAfter(8);
        doc.add(secTitle);

        List<SecurityAlert> activeOrRecent = alerts.stream()
                .sorted(Comparator.comparing(SecurityAlert::getCreatedAt).reversed())
                .limit(10)
                .toList();

        if (activeOrRecent.isEmpty()) {
            Font emptyFont = FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 9, COLOR_SUCCESS);
            Paragraph empty = new Paragraph("✓ No security alerts or ARP spoofing incidents recorded. Network baseline is normal.", emptyFont);
            doc.add(empty);
            return;
        }

        PdfPTable table = new PdfPTable(6);
        table.setWidthPercentage(100);
        table.setWidths(new float[]{14f, 26f, 16f, 16f, 16f, 12f});

        addHeaderCell(table, "Severity");
        addHeaderCell(table, "Alert / Attack Vector");
        addHeaderCell(table, "Target IP");
        addHeaderCell(table, "Observed MAC");
        addHeaderCell(table, "Expected MAC");
        addHeaderCell(table, "Status");

        for (SecurityAlert alert : activeOrRecent) {
            Color sevColor = getSeverityColor(alert.getSeverity().name());

            // Severity Cell
            PdfPCell sevCell = new PdfPCell(new Phrase(alert.getSeverity().name(), FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8, sevColor)));
            sevCell.setBackgroundColor(COLOR_BG_LIGHT);
            sevCell.setBorderColor(COLOR_BORDER);
            sevCell.setPadding(5);
            table.addCell(sevCell);

            // Title
            addBodyCell(table, alert.getTitle());

            // Target IP
            addBodyCell(table, alert.getSourceIp() != null ? alert.getSourceIp() : "-");

            // Observed MAC
            addBodyCell(table, alert.getObservedMac() != null ? alert.getObservedMac() : "-");

            // Expected MAC
            addBodyCell(table, alert.getExpectedMac() != null ? alert.getExpectedMac() : "-");

            // Status
            Color statusColor = alert.getStatus() == AlertStatus.RESOLVED ? COLOR_SUCCESS : COLOR_CRITICAL;
            PdfPCell stCell = new PdfPCell(new Phrase(alert.getStatus().name(), FontFactory.getFont(FontFactory.HELVETICA, 8, statusColor)));
            stCell.setBackgroundColor(COLOR_BG_LIGHT);
            stCell.setBorderColor(COLOR_BORDER);
            stCell.setPadding(5);
            table.addCell(stCell);
        }

        doc.add(table);
    }

    private void addDeviceSummaryTable(Document doc, List<Device> devices) throws DocumentException {
        Font secTitleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, COLOR_PRIMARY);
        Paragraph secTitle = new Paragraph("3. MONITORED NETWORK DEVICES INVENTORY", secTitleFont);
        secTitle.setSpacingAfter(8);
        doc.add(secTitle);

        PdfPTable table = new PdfPTable(6);
        table.setWidthPercentage(100);
        table.setWidths(new float[]{20f, 22f, 22f, 14f, 12f, 10f});

        addHeaderCell(table, "IP Address");
        addHeaderCell(table, "MAC Address");
        addHeaderCell(table, "Hostname / Label");
        addHeaderCell(table, "Trust Status");
        addHeaderCell(table, "State");
        addHeaderCell(table, "Risk Score");

        List<Device> displayList = devices.stream()
                .sorted(Comparator.comparingInt(Device::getRiskScore).reversed())
                .limit(10)
                .toList();

        for (Device d : displayList) {
            String ip = d.isGateway() ? d.getIpAddress() + " (GW)" : d.getIpAddress();
            addBodyCell(table, ip);
            addBodyCell(table, d.getMacAddress());
            addBodyCell(table, d.getHostname() != null && !d.getHostname().isBlank() ? d.getHostname() : "-");
            addBodyCell(table, d.getTrustStatus().name());
            addBodyCell(table, d.isOnline() ? "ONLINE" : "OFFLINE");
            addBodyCell(table, String.valueOf(d.getRiskScore()));
        }

        doc.add(table);
    }

    private void addRecommendations(Document doc, boolean hasThreats, boolean hasCritical) throws DocumentException {
        Font secTitleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, COLOR_PRIMARY);
        Paragraph secTitle = new Paragraph("4. REMEDIATION & HARDENING RECOMMENDATIONS", secTitleFont);
        secTitle.setSpacingAfter(6);
        doc.add(secTitle);

        Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 8, COLOR_PRIMARY);

        if (hasCritical) {
            Paragraph r1 = new Paragraph("• CRITICAL: Rogue MAC spoofing active gateway detected. Immediately inspect the switch port corresponding to the rogue MAC address and isolate or quarantine the offending host.", bodyFont);
            r1.setSpacingAfter(3);
            doc.add(r1);
        }

        if (hasThreats) {
            Paragraph r2 = new Paragraph("• Configure Static ARP entries for critical network infrastructure (default gateway, DNS, domain controller) on end devices to eliminate spoofing vectors.", bodyFont);
            r2.setSpacingAfter(3);
            doc.add(r2);
            Paragraph r3 = new Paragraph("• Enable Dynamic ARP Inspection (DAI) and DHCP Snooping on managed network switches to validate ARP packets against DHCP bindings.", bodyFont);
            r3.setSpacingAfter(3);
            doc.add(r3);
        } else {
            Paragraph rOk = new Paragraph("• Network security baseline is healthy. Continue continuous ARP monitoring and review any newly introduced network endpoints.", bodyFont);
            rOk.setSpacingAfter(3);
            doc.add(rOk);
        }

        Paragraph rGeneral = new Paragraph("• Regularly export and archive audit reports for compliance with ISO 27001 / NIST SP 800-53 security controls.", bodyFont);
        doc.add(rGeneral);
    }

    private void addHeaderCell(PdfPTable table, String text) {
        PdfPCell cell = new PdfPCell(new Phrase(text, FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8, Color.WHITE)));
        cell.setBackgroundColor(COLOR_PRIMARY);
        cell.setBorderColor(COLOR_PRIMARY);
        cell.setPadding(5);
        table.addCell(cell);
    }

    private void addBodyCell(PdfPTable table, String text) {
        PdfPCell cell = new PdfPCell(new Phrase(text != null ? text : "", FontFactory.getFont(FontFactory.HELVETICA, 8, COLOR_PRIMARY)));
        cell.setBackgroundColor(COLOR_BG_LIGHT);
        cell.setBorderColor(COLOR_BORDER);
        cell.setPadding(5);
        table.addCell(cell);
    }

    private Color getSeverityColor(String severity) {
        if ("CRITICAL".equalsIgnoreCase(severity)) return COLOR_CRITICAL;
        if ("HIGH".equalsIgnoreCase(severity)) return COLOR_HIGH;
        if ("MEDIUM".equalsIgnoreCase(severity)) return COLOR_MEDIUM;
        return COLOR_LOW;
    }

    private static class HeaderFooterPageEvent extends PdfPageEventHelper {
        @Override
        public void onEndPage(PdfWriter writer, Document document) {
            PdfPTable footer = new PdfPTable(2);
            footer.setTotalWidth(document.right() - document.left());
            footer.setWidths(new float[]{70f, 30f});

            Font footerFont = FontFactory.getFont(FontFactory.HELVETICA, 7, COLOR_TEXT_MUTED);

            PdfPCell left = new PdfPCell(new Phrase("ARP-SHIELD Confidential - Automated Threat Intelligence Report", footerFont));
            left.setBorder(Rectangle.TOP);
            left.setBorderColor(COLOR_BORDER);
            left.setPaddingTop(4);

            PdfPCell right = new PdfPCell(new Phrase("Page " + writer.getPageNumber(), footerFont));
            right.setHorizontalAlignment(Element.ALIGN_RIGHT);
            right.setBorder(Rectangle.TOP);
            right.setBorderColor(COLOR_BORDER);
            right.setPaddingTop(4);

            footer.addCell(left);
            footer.addCell(right);
            footer.writeSelectedRows(0, -1, document.left(), document.bottom() - 10, writer.getDirectContent());
        }
    }
}
