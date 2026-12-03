package com.arpshield.monitoring;

import com.arpshield.entity.AlertTimelineEntry;
import com.arpshield.entity.AlertType;

import java.util.List;

public record IngestResult(boolean created, boolean escalated, AlertView alert) {

    public record AlertView(
            String id,
            AlertType alertType,
            boolean isDemo,
            String title,
            List<AlertTimelineEntry> timeline
    ) {}
}
