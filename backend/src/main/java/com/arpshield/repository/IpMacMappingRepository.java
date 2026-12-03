package com.arpshield.repository;

import com.arpshield.entity.IpMacMapping;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface IpMacMappingRepository extends JpaRepository<IpMacMapping, Long> {
    List<IpMacMapping> findByDeviceIdOrderByLastSeenDesc(Long deviceId);
    List<IpMacMapping> findByIpAddress(String ipAddress);
    Optional<IpMacMapping> findByIpAddressAndMacAddress(String ipAddress, String macAddress);
    Optional<IpMacMapping> findByIpAddressAndIsCurrentTrue(String ipAddress);
}
