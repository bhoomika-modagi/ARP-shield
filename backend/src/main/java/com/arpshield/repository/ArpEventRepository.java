package com.arpshield.repository;

import com.arpshield.entity.ArpEventEntity;
import com.arpshield.entity.ArpOperation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;

@Repository
public interface ArpEventRepository extends JpaRepository<ArpEventEntity, Long> {
    long countByEventTimeAfter(Instant since);

    @Query("SELECT e FROM ArpEventEntity e WHERE " +
           "(:q IS NULL OR :q = '' OR e.sourceIp LIKE CONCAT('%', :q, '%') OR e.destinationIp LIKE CONCAT('%', :q, '%') OR LOWER(e.sourceMac) LIKE LOWER(CONCAT('%', :q, '%'))) AND " +
           "(:op IS NULL OR e.operation = :op) " +
           "ORDER BY e.eventTime DESC")
    Page<ArpEventEntity> searchEvents(@Param("q") String q, @Param("op") ArpOperation op, Pageable pageable);
}
