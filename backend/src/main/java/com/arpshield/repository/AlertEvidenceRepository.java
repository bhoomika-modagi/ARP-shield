package com.arpshield.repository;

import com.arpshield.entity.AlertEvidence;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AlertEvidenceRepository extends JpaRepository<AlertEvidence, Long> {
    Optional<AlertEvidence> findByAlertId(Long alertId);
}
