package com.arpshield.repository;

import com.arpshield.entity.NetworkInterfaceEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface NetworkInterfaceRepository extends JpaRepository<NetworkInterfaceEntity, Long> {
    Optional<NetworkInterfaceEntity> findByName(String name);
}
