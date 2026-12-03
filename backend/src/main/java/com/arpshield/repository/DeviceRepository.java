package com.arpshield.repository;

import com.arpshield.entity.Device;
import com.arpshield.entity.DeviceType;
import com.arpshield.entity.TrustStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DeviceRepository extends JpaRepository<Device, Long> {
    Optional<Device> findByMacAddress(String macAddress);
    Optional<Device> findByIpAddress(String ipAddress);
    Optional<Device> findFirstByIsGatewayTrue();
    List<Device> findByOnlineTrue();

    @Query("SELECT d FROM Device d WHERE " +
           "(:q IS NULL OR :q = '' OR LOWER(d.hostname) LIKE LOWER(CONCAT('%', :q, '%')) OR d.ipAddress LIKE CONCAT('%', :q, '%') OR LOWER(d.macAddress) LIKE LOWER(CONCAT('%', :q, '%'))) AND " +
           "(:trust IS NULL OR d.trustStatus = :trust) AND " +
           "(:deviceType IS NULL OR d.deviceType = :deviceType) AND " +
           "(:online IS NULL OR d.online = :online) AND " +
           "(:minRisk IS NULL OR d.riskScore >= :minRisk)")
    Page<Device> searchDevices(@Param("q") String q,
                              @Param("trust") TrustStatus trust,
                              @Param("deviceType") DeviceType deviceType,
                              @Param("online") Boolean online,
                              @Param("minRisk") Integer minRisk,
                              Pageable pageable);
}
