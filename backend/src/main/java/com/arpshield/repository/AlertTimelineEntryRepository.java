package com.arpshield.repository;

import com.arpshield.entity.AlertTimelineEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AlertTimelineEntryRepository extends JpaRepository<AlertTimelineEntry, Long> {
    List<AlertTimelineEntry> findByAlertIdOrderByOccurredAtAsc(Long alertId);
}
