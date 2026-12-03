package com.arpshield.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;

@Entity
@Table(name = "reports")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReportEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "report_type", nullable = false, length = 30)
    private String reportType;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(name = "time_range", nullable = false, length = 20)
    private String timeRange;

    @Column(name = "range_start", nullable = false)
    private Instant rangeStart;

    @Column(name = "range_end", nullable = false)
    private Instant rangeEnd;

    @Column(name = "generated_at", nullable = false)
    private Instant generatedAt;

    @Column(name = "generated_by", nullable = false, length = 255)
    private String generatedBy;

    @Column(nullable = false, length = 4000)
    private String content;

    @PrePersist
    protected void onCreate() {
        if (generatedAt == null) generatedAt = Instant.now();
    }
}
