package com.arpshield.entity;

import jakarta.persistence.*;
import lombok.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "security_alerts")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SecurityAlert {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "alert_type", nullable = false, length = 40)
    private AlertType alertType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Severity severity;

    @Column(name = "risk_score", nullable = false)
    private int riskScore;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private AlertStatus status = AlertStatus.NEW;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(name = "source_ip", nullable = false, length = 45)
    private String sourceIp;

    @Column(name = "source_mac", nullable = false, length = 17)
    private String sourceMac;

    @Column(name = "expected_mac", length = 17)
    private String expectedMac;

    @Column(name = "observed_mac", nullable = false, length = 17)
    private String observedMac;

    @Column(name = "expected_vendor", length = 100)
    private String expectedVendor;

    @Column(name = "observed_vendor", length = 100)
    private String observedVendor;

    @Column(length = 1000)
    private String description;

    @Column(name = "detection_rule", nullable = false, length = 60)
    private String detectionRule;

    @Column(name = "gateway_related", nullable = false)
    @Builder.Default
    private boolean gatewayRelated = false;

    @Column(nullable = false)
    @Builder.Default
    private boolean demo = false;

    @Column(name = "device_id", insertable = false, updatable = false)
    private Long deviceId;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "device_id", nullable = false)
    private Device device;

    @Column(name = "session_id")
    private Long sessionId;

    @Column(name = "occurrence_count", nullable = false)
    @Builder.Default
    private int occurrenceCount = 1;

    @Column(name = "last_occurrence_at", nullable = false)
    private Instant lastOccurrenceAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    @Column(name = "resolved_by", length = 255)
    private String resolvedBy;

    @Version
    @Column(nullable = false)
    @Builder.Default
    private Long version = 0L;

    @OneToOne(mappedBy = "alert", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private AlertEvidence evidence;

    @OneToMany(mappedBy = "alert", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @Builder.Default
    private List<AlertTimelineEntry> timeline = new ArrayList<>();

    @JsonProperty("deviceId")
    public String getDeviceId() {
        return deviceId != null ? String.valueOf(deviceId) : "";
    }

    @JsonProperty("deviceName")
    public String getDeviceName() {
        return sourceIp != null ? sourceIp : "Device";
    }

    @JsonProperty("detectedAt")
    public Instant getDetectedAt() {
        return createdAt != null ? createdAt : lastOccurrenceAt;
    }

    @JsonProperty("isGatewayRelated")
    public boolean isGatewayRelated() {
        return gatewayRelated;
    }

    @JsonProperty("isDemo")
    public boolean isDemo() {
        return demo;
    }

    public void setEvidence(AlertEvidence evidence) {
        this.evidence = evidence;
        if (evidence != null) {
            evidence.setAlert(this);
        }
    }

    public void addTimelineEntry(AlertTimelineEntry entry) {
        if (timeline == null) timeline = new ArrayList<>();
        timeline.add(entry);
        entry.setAlert(this);
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
        if (updatedAt == null) updatedAt = Instant.now();
        if (lastOccurrenceAt == null) lastOccurrenceAt = Instant.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }
}
