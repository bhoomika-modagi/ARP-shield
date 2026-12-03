package com.arpshield.repository;

import com.arpshield.entity.MonitoringSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MonitoringSessionRepository extends JpaRepository<MonitoringSession, Long> {
    Optional<MonitoringSession> findFirstByStatusOrderByStartedAtDesc(String status);
    List<MonitoringSession> findByOrderByStartedAtDesc();
}
