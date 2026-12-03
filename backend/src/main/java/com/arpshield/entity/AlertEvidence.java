package com.arpshield.entity;

import jakarta.persistence.*;
import lombok.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.Arrays;
import java.util.List;

@Entity
@Table(name = "alert_evidence")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AlertEvidence {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "alert_id", nullable = false, unique = true)
    private SecurityAlert alert;

    @Column(name = "previous_mac", length = 17)
    private String previousMac;

    @Column(name = "arp_event_count", nullable = false)
    @Builder.Default
    private int arpEventCount = 0;

    @Column(name = "frames_per_minute", nullable = false)
    @Builder.Default
    private int framesPerMinute = 0;

    @Column(name = "related_ips", length = 500)
    private String relatedIps;

    @Column(name = "correlated_indicators", length = 500)
    private String correlatedIndicators;

    @JsonProperty("relatedIps")
    public List<String> getRelatedIpsList() {
        if (relatedIps == null || relatedIps.isBlank()) return List.of();
        return Arrays.stream(relatedIps.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
    }

    @JsonProperty("correlatedIndicators")
    public List<String> getCorrelatedIndicatorsList() {
        if (correlatedIndicators == null || correlatedIndicators.isBlank()) return List.of();
        return Arrays.stream(correlatedIndicators.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
    }
}
