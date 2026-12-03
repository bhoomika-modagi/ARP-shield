package com.arpshield.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;

@Entity
@Table(name = "devices")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Device {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ip_address", nullable = false, length = 45)
    private String ipAddress;

    @Column(name = "mac_address", nullable = false, unique = true, length = 17)
    private String macAddress;

    @Column(length = 255)
    private String hostname;

    @Column(length = 100)
    private String manufacturer;

    @Column(name = "vendor_name", length = 120)
    private String vendorName;

    @Column(name = "is_randomized_mac", nullable = false)
    @Builder.Default
    private boolean isRandomizedMac = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "device_type", nullable = false, length = 20)
    @Builder.Default
    private DeviceType deviceType = DeviceType.UNKNOWN;

    @Enumerated(EnumType.STRING)
    @Column(name = "trust_status", nullable = false, length = 20)
    @Builder.Default
    private TrustStatus trustStatus = TrustStatus.UNKNOWN;

    @Column(name = "risk_score", nullable = false)
    @Builder.Default
    private int riskScore = 0;

    @Column(nullable = false)
    @Builder.Default
    private boolean online = false;

    @Column(name = "is_gateway", nullable = false)
    @Builder.Default
    private boolean isGateway = false;

    @Column(name = "network_segment", length = 50)
    private String networkSegment;

    @Column(name = "baseline_mac", length = 17)
    private String baselineMac;

    @Column(length = 500)
    private String notes;

    @Column(name = "first_seen", nullable = false)
    private Instant firstSeen;

    @Column(name = "last_seen", nullable = false)
    private Instant lastSeen;

    @PrePersist
    protected void onCreate() {
        if (firstSeen == null) firstSeen = Instant.now();
        if (lastSeen == null) lastSeen = Instant.now();
    }
}
