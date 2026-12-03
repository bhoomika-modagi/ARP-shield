package com.arpshield.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;

@Entity
@Table(name = "monitoring_sessions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MonitoringSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "ended_at")
    private Instant endedAt;

    @Column(name = "interface_name", nullable = false, length = 100)
    private String interfaceName;

    @Column(name = "packets_processed", nullable = false)
    @Builder.Default
    private long packetsProcessed = 0;

    @Column(name = "arp_packets", nullable = false)
    @Builder.Default
    private long arpPackets = 0;

    @Column(name = "events_detected", nullable = false)
    @Builder.Default
    private long eventsDetected = 0;

    @Column(name = "alerts_generated", nullable = false)
    @Builder.Default
    private long alertsGenerated = 0;

    @Column(nullable = false, length = 20)
    private String status;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "started_by")
    private User startedBy;

    @Column(nullable = false)
    @Builder.Default
    private boolean demo = false;

    @PrePersist
    protected void onCreate() {
        if (startedAt == null) startedAt = Instant.now();
    }
}
