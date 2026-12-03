package com.arpshield.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;

@Entity
@Table(name = "arp_events")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ArpEventEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_time", nullable = false)
    private Instant eventTime;

    @Column(name = "source_ip", nullable = false, length = 45)
    private String sourceIp;

    @Column(name = "source_mac", nullable = false, length = 17)
    private String sourceMac;

    @Column(name = "destination_ip", nullable = false, length = 45)
    private String destinationIp;

    @Column(name = "destination_mac", length = 17)
    private String destinationMac;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private ArpOperation operation;

    @Column(name = "interface_name", nullable = false, length = 100)
    private String interfaceName;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "device_id")
    private Device device;

    @Column(name = "session_id")
    private Long sessionId;

    @JsonProperty("deviceId")
    public String getDeviceId() {
        return device != null ? String.valueOf(device.getId()) : null;
    }

    @PrePersist
    protected void onCreate() {
        if (eventTime == null) eventTime = Instant.now();
    }
}
