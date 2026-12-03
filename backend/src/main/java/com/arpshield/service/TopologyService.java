package com.arpshield.service;

import com.arpshield.entity.AlertStatus;
import com.arpshield.entity.Device;
import com.arpshield.entity.SecurityAlert;
import com.arpshield.entity.TrustStatus;
import com.arpshield.repository.DeviceRepository;
import com.arpshield.repository.SecurityAlertRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
public class TopologyService {

    private final DeviceRepository deviceRepository;
    private final SecurityAlertRepository alertRepository;

    @Transactional(readOnly = true)
    public Map<String, Object> getTopology() {
        List<Device> devices = deviceRepository.findAll();
        Optional<Device> gateway = deviceRepository.findFirstByIsGatewayTrue();

        List<SecurityAlert> openAlerts = alertRepository.findByStatusIn(
                List.of(AlertStatus.NEW, AlertStatus.ACKNOWLEDGED, AlertStatus.INVESTIGATING));

        Set<String> alertedMacs = new HashSet<>();
        for (SecurityAlert a : openAlerts) {
            if (a.getObservedMac() != null) alertedMacs.add(a.getObservedMac().toUpperCase());
            if (a.getSourceMac() != null) alertedMacs.add(a.getSourceMac().toUpperCase());
        }

        String gatewayId = gateway.map(d -> String.valueOf(d.getId())).orElse(null);

        List<Map<String, Object>> nodes = new ArrayList<>();
        List<Map<String, Object>> links = new ArrayList<>();
        Map<String, String> macToId = new HashMap<>();

        for (Device d : devices) {
            String idStr = String.valueOf(d.getId());
            if (d.getMacAddress() != null) {
                macToId.put(d.getMacAddress().toUpperCase(), idStr);
            }

            boolean isAlerted = d.getMacAddress() != null && alertedMacs.contains(d.getMacAddress().toUpperCase());
            boolean isSuspicious = d.getTrustStatus() == TrustStatus.SUSPICIOUS
                    || d.getTrustStatus() == TrustStatus.BLOCKED
                    || d.getRiskScore() >= 50
                    || isAlerted;

            int effectiveRisk = d.getRiskScore();
            if (isAlerted && effectiveRisk < 50) {
                effectiveRisk = 75;
            }

            Map<String, Object> node = new HashMap<>();
            node.put("id", idStr);
            node.put("label", d.getHostname() != null ? d.getHostname() : d.getIpAddress());
            node.put("ip", d.getIpAddress());
            node.put("mac", d.getMacAddress());
            node.put("type", d.getDeviceType().name());
            node.put("vendor", d.getManufacturer() != null ? d.getManufacturer() : "Unknown");
            node.put("trust", d.getTrustStatus().name());
            node.put("online", d.isOnline());
            node.put("riskScore", effectiveRisk);
            node.put("gateway", d.isGateway());
            node.put("suspicious", isSuspicious);
            nodes.add(node);

            if (!d.isGateway() && gatewayId != null) {
                links.add(Map.of(
                        "from", gatewayId,
                        "to", idStr,
                        "kind", isSuspicious ? "SUSPECT" : "LAN"
                ));
            }
        }

        // Add explicit red dashed threat links from attacker node to target victim or gateway
        Set<String> addedLinks = new HashSet<>();
        for (SecurityAlert a : openAlerts) {
            String obsId = a.getObservedMac() != null ? macToId.get(a.getObservedMac().toUpperCase()) : null;
            if (obsId == null && a.getSourceMac() != null) {
                obsId = macToId.get(a.getSourceMac().toUpperCase());
            }
            if (obsId == null) continue;

            String targetId = null;
            if (a.getExpectedMac() != null) {
                targetId = macToId.get(a.getExpectedMac().toUpperCase());
            }
            if (targetId == null && a.isGatewayRelated() && gatewayId != null) {
                targetId = gatewayId;
            }

            if (targetId != null && !targetId.equals(obsId)) {
                String linkKey = obsId + "->" + targetId;
                if (!addedLinks.contains(linkKey)) {
                    addedLinks.add(linkKey);
                    links.add(Map.of(
                            "from", obsId,
                            "to", targetId,
                            "kind", "SUSPECT"
                    ));
                }
            }
        }

        return Map.of(
                "gatewayId", gatewayId != null ? gatewayId : "",
                "nodes", nodes,
                "links", links
        );
    }
}
