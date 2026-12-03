package com.arpshield.repository;

import com.arpshield.entity.AlertStatus;
import com.arpshield.entity.AlertType;
import com.arpshield.entity.SecurityAlert;
import com.arpshield.entity.Severity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

@Repository
public interface SecurityAlertRepository extends JpaRepository<SecurityAlert, Long> {

    @Query("SELECT a FROM SecurityAlert a WHERE a.sourceIp = :sourceIp AND a.observedMac = :observedMac AND a.alertType IN :alertTypes AND a.lastOccurrenceAt >= :since AND a.status IN ('NEW', 'ACKNOWLEDGED', 'INVESTIGATING') ORDER BY a.lastOccurrenceAt DESC")
    List<SecurityAlert> findOpenIncident(@Param("sourceIp") String sourceIp,
                                         @Param("observedMac") String observedMac,
                                         @Param("alertTypes") Collection<AlertType> alertTypes,
                                         @Param("since") Instant since,
                                         Pageable pageable);

    List<SecurityAlert> findByStatusIn(Collection<AlertStatus> statuses);

    long countByStatusIn(Collection<AlertStatus> statuses);

    long countBySeverityAndStatusIn(Severity severity, Collection<AlertStatus> statuses);

    List<SecurityAlert> findTop10ByOrderByCreatedAtDesc();

    List<SecurityAlert> findByCreatedAtBetween(Instant start, Instant end);

    @Query("SELECT a FROM SecurityAlert a WHERE " +
           "(:q IS NULL OR :q = '' OR LOWER(a.title) LIKE LOWER(CONCAT('%', :q, '%')) OR a.sourceIp LIKE CONCAT('%', :q, '%') OR LOWER(a.sourceMac) LIKE LOWER(CONCAT('%', :q, '%'))) AND " +
           "(:severity IS NULL OR a.severity = :severity) AND " +
           "(:status IS NULL OR a.status = :status) AND " +
           "(:alertType IS NULL OR a.alertType = :alertType) AND " +
           "(:since IS NULL OR a.createdAt >= :since)")
    Page<SecurityAlert> searchAlerts(@Param("q") String q,
                                    @Param("severity") Severity severity,
                                    @Param("status") AlertStatus status,
                                    @Param("alertType") AlertType alertType,
                                    @Param("since") Instant since,
                                    Pageable pageable);
}
