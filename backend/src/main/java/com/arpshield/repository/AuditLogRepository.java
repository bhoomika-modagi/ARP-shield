package com.arpshield.repository;

import com.arpshield.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    @Query("SELECT a FROM AuditLog a WHERE " +
           "(:action IS NULL OR :action = '' OR a.action = :action) AND " +
           "(:q IS NULL OR :q = '' OR LOWER(a.username) LIKE LOWER(CONCAT('%', :q, '%')) OR LOWER(a.resource) LIKE LOWER(CONCAT('%', :q, '%')) OR a.ipAddress LIKE CONCAT('%', :q, '%')) " +
           "ORDER BY a.occurredAt DESC")
    Page<AuditLog> searchAuditLogs(@Param("action") String action, @Param("q") String q, Pageable pageable);
}
