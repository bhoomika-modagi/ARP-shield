package com.arpshield.service;

import com.arpshield.entity.Device;
import com.arpshield.entity.DeviceType;
import com.arpshield.entity.IpMacMapping;
import com.arpshield.entity.TrustStatus;
import com.arpshield.exception.ApiException;
import com.arpshield.repository.DeviceRepository;
import com.arpshield.repository.IpMacMappingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class DeviceService {

    private final DeviceRepository deviceRepository;
    private final IpMacMappingRepository mappingRepository;
    private final AuditService auditService;
    private final HostnameResolverService hostnameResolver;

    @Transactional(readOnly = true)
    public Page<Device> listDevices(String q, TrustStatus trust, DeviceType type, Boolean online, Integer minRisk, Pageable pageable) {
        return deviceRepository.searchDevices(q, trust, type, online, minRisk, pageable);
    }

    @Transactional(readOnly = true)
    public Device getDevice(Long id) {
        return deviceRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "DEVICE_NOT_FOUND", "Device with id " + id + " not found."));
    }

    @Transactional(readOnly = true)
    public List<IpMacMapping> getDeviceHistory(Long deviceId) {
        getDevice(deviceId); // verify exists
        return mappingRepository.findByDeviceIdOrderByLastSeenDesc(deviceId);
    }

    @Transactional
    public Device updateTrust(Long id, TrustStatus trustStatus) {
        Device device = getDevice(id);
        device.setTrustStatus(trustStatus);
        Device saved = deviceRepository.save(device);
        auditService.record("DEVICE_TRUST_UPDATED", "Device " + id, "Trust status updated to " + trustStatus);
        return saved;
    }

    /**
     * Performs a live DNS reverse-lookup for the device's current IP and
     * persists the result. Returns the updated Device entity.
     */
    @Transactional
    public Device resolveHostname(Long id) {
        Device device = getDevice(id);
        String resolved = hostnameResolver.resolve(device.getIpAddress());
        if (resolved != null && !resolved.isBlank()) {
            device.setHostname(resolved);
            device = deviceRepository.save(device);
            log.info("Resolved hostname for {} -> {}", device.getIpAddress(), resolved);
            auditService.record("HOSTNAME_RESOLVED", "Device " + id,
                    "Hostname resolved to " + resolved + " for IP " + device.getIpAddress());
        } else {
            log.debug("No hostname resolved for {}", device.getIpAddress());
        }
        return device;
    }
}
