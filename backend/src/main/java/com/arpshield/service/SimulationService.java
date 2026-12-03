package com.arpshield.service;

import com.arpshield.detection.AlertCandidate;
import com.arpshield.entity.*;
import com.arpshield.monitoring.AlertIngestService;
import com.arpshield.monitoring.IngestResult;
import com.arpshield.repository.ArpEventRepository;
import com.arpshield.repository.DeviceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class SimulationService {

    private final AlertIngestService ingestService;
    private final DeviceRepository deviceRepository;
    private final ArpEventRepository arpEventRepository;
    private final AuditService auditService;
    private final MacVendorResolverService macVendorResolver;

    /**
     * Scenario 1: MitM / Gateway Spoof
     * An attacker device broadcasts fake ARP replies claiming the router's IP.
     */
    @Transactional
    public Map<String, Object> simulateMitmGatewaySpoof() {
        log.info("Simulating Attack: MitM / Gateway Spoof");

        // 1. Ensure genuine Gateway device exists
        Device gateway = deviceRepository.findFirstByIsGatewayTrue().orElseGet(() -> {
            Device d = Device.builder()
                    .ipAddress("192.168.1.1")
                    .macAddress("00:11:22:33:44:01")
                    .hostname("router.local")
                    .manufacturer("Cisco Systems")
                    .vendorName("Cisco Systems")
                    .isRandomizedMac(false)
                    .isGateway(true)
                    .online(true)
                    .trustStatus(TrustStatus.TRUSTED)
                    .deviceType(DeviceType.GATEWAY)
                    .riskScore(0)
                    .firstSeen(Instant.now().minus(Duration.ofDays(7)))
                    .lastSeen(Instant.now())
                    .build();
            return deviceRepository.save(d);
        });

        // 2. Ensure or register Rogue Attacker device
        String attackerMac = "DE:AD:BE:EF:00:01";
        Device attacker = deviceRepository.findByMacAddress(attackerMac).orElseGet(() -> {
            Device d = Device.builder()
                    .ipAddress("192.168.1.189")
                    .macAddress(attackerMac)
                    .hostname("kali-attacker.local")
                    .manufacturer(macVendorResolver.resolve(attackerMac))
                    .vendorName(macVendorResolver.resolve(attackerMac))
                    .isRandomizedMac(macVendorResolver.isRandomizedMac(attackerMac))
                    .isGateway(false)
                    .online(true)
                    .trustStatus(TrustStatus.SUSPICIOUS)
                    .deviceType(DeviceType.WORKSTATION)
                    .riskScore(95)
                    .firstSeen(Instant.now())
                    .lastSeen(Instant.now())
                    .build();
            return deviceRepository.save(d);
        });
        attacker.setTrustStatus(TrustStatus.SUSPICIOUS);
        attacker.setRiskScore(95);
        attacker.setOnline(true);
        deviceRepository.save(attacker);

        // 3. Inject simulated ARP poison packet events
        for (int i = 0; i < 3; i++) {
            ArpEventEntity event = ArpEventEntity.builder()
                    .eventTime(Instant.now().minusSeconds(3 - i))
                    .sourceIp(gateway.getIpAddress()) // Attacker falsely claims gateway IP
                    .sourceMac(attackerMac)
                    .destinationIp("192.168.1.100")
                    .destinationMac("FF:FF:FF:FF:FF:FF")
                    .operation(ArpOperation.REPLY)
                    .interfaceName("eth0")
                    .device(attacker)
                    .build();
            arpEventRepository.save(event);
        }

        // 4. Construct AlertCandidate
        AlertCandidate candidate = new AlertCandidate(
                AlertCandidate.Decision.NEW,
                Instant.now(),
                gateway.getIpAddress(),
                attackerMac,
                gateway.getMacAddress(),
                AlertType.GATEWAY_MAC_CHANGED,
                Set.of(AlertType.GATEWAY_MAC_CHANGED, AlertType.IP_MAC_MAPPING_CHANGED),
                Set.of(AlertType.GATEWAY_MAC_CHANGED),
                95,
                Severity.CRITICAL,
                true,
                true,
                "RULE_2_GATEWAY_MAC_CHANGE",
                "Gateway MAC Spoofing / MitM Attack (DEMO EVENT)",
                "Simulated MitM Attack: Rogue device (" + attackerMac + ") broadcast ARP replies claiming Gateway IP "
                        + gateway.getIpAddress() + " previously associated with " + gateway.getMacAddress() + ".",
                6,
                42,
                List.of(gateway.getIpAddress()),
                List.of("Gateway IP claimed by rogue MAC " + attackerMac,
                        "Legitimate Gateway MAC: " + gateway.getMacAddress())
        );

        IngestResult result = ingestService.apply(candidate, null, true, Duration.ofMinutes(15));
        auditService.record("ATTACK_SIMULATION", "MitM Gateway Spoof", "Triggered simulated Gateway Spoof / MitM attack");

        return Map.of(
                "scenario", "mitm-gateway-spoof",
                "alertId", result.alert().id(),
                "title", result.alert().title(),
                "severity", Severity.CRITICAL.name(),
                "riskScore", 95,
                "attackerMac", attackerMac,
                "targetIp", gateway.getIpAddress()
        );
    }

    /**
     * Scenario 2: IP Conflict
     * Two distinct devices claim the exact same IPv4 address.
     */
    @Transactional
    public Map<String, Object> simulateIpConflict() {
        log.info("Simulating Attack: IP Conflict");

        String conflictIp = "192.168.1.105";
        String legitimateMac = "00:1A:2B:3C:4D:5E";
        String rogueMac = "00:99:88:77:66:55";

        // Legitimate device
        Device legitDev = deviceRepository.findByMacAddress(legitimateMac).orElseGet(() -> {
            Device d = Device.builder()
                    .ipAddress(conflictIp)
                    .macAddress(legitimateMac)
                    .hostname("finance-workstation.local")
                    .manufacturer(macVendorResolver.resolve(legitimateMac))
                    .vendorName(macVendorResolver.resolve(legitimateMac))
                    .isRandomizedMac(macVendorResolver.isRandomizedMac(legitimateMac))
                    .isGateway(false)
                    .online(true)
                    .trustStatus(TrustStatus.TRUSTED)
                    .deviceType(DeviceType.WORKSTATION)
                    .riskScore(10)
                    .firstSeen(Instant.now().minus(Duration.ofDays(3)))
                    .lastSeen(Instant.now())
                    .build();
            return deviceRepository.save(d);
        });

        // Conflicting rogue device
        Device rogueDev = deviceRepository.findByMacAddress(rogueMac).orElseGet(() -> {
            Device d = Device.builder()
                    .ipAddress(conflictIp)
                    .macAddress(rogueMac)
                    .hostname("rogue-client.local")
                    .manufacturer(macVendorResolver.resolve(rogueMac))
                    .vendorName(macVendorResolver.resolve(rogueMac))
                    .isRandomizedMac(macVendorResolver.isRandomizedMac(rogueMac))
                    .isGateway(false)
                    .online(true)
                    .trustStatus(TrustStatus.SUSPICIOUS)
                    .deviceType(DeviceType.LAPTOP)
                    .riskScore(75)
                    .firstSeen(Instant.now())
                    .lastSeen(Instant.now())
                    .build();
            return deviceRepository.save(d);
        });
        rogueDev.setTrustStatus(TrustStatus.SUSPICIOUS);
        rogueDev.setRiskScore(75);
        rogueDev.setOnline(true);
        deviceRepository.save(rogueDev);

        // Inject conflict ARP events
        ArpEventEntity event = ArpEventEntity.builder()
                .eventTime(Instant.now())
                .sourceIp(conflictIp)
                .sourceMac(rogueMac)
                .destinationIp("192.168.1.1")
                .destinationMac("00:11:22:33:44:01")
                .operation(ArpOperation.REPLY)
                .interfaceName("eth0")
                .device(rogueDev)
                .build();
        arpEventRepository.save(event);

        AlertCandidate candidate = new AlertCandidate(
                AlertCandidate.Decision.NEW,
                Instant.now(),
                conflictIp,
                rogueMac,
                legitimateMac,
                AlertType.DUPLICATE_IP_DETECTED,
                Set.of(AlertType.DUPLICATE_IP_DETECTED),
                Set.of(AlertType.DUPLICATE_IP_DETECTED),
                75,
                Severity.HIGH,
                false,
                false,
                "RULE_3_DUPLICATE_IP",
                "IP Address Conflict Detected (DEMO EVENT)",
                "Simulated IP Conflict: Duplicate IP " + conflictIp + " claimed simultaneously by rogue MAC "
                        + rogueMac + " and existing MAC " + legitimateMac + ".",
                8,
                24,
                List.of(conflictIp),
                List.of("Concurrent ARP ownership observed for IP " + conflictIp,
                        "Claiming MACs: " + rogueMac + ", " + legitimateMac)
        );

        IngestResult result = ingestService.apply(candidate, null, true, Duration.ofMinutes(15));
        auditService.record("ATTACK_SIMULATION", "IP Conflict", "Triggered simulated IP Address Conflict");

        return Map.of(
                "scenario", "ip-conflict",
                "alertId", result.alert().id(),
                "title", result.alert().title(),
                "severity", Severity.HIGH.name(),
                "riskScore", 75,
                "conflictIp", conflictIp,
                "rogueMac", rogueMac
        );
    }

    /**
     * Scenario 3: ARP Storm
     * A device generates an overwhelming burst of ARP requests (DoS / ARP Flood).
     */
    @Transactional
    public Map<String, Object> simulateArpStorm() {
        log.info("Simulating Attack: ARP Storm");

        String stormIp = "192.168.1.120";
        String stormMac = "00:EE:FF:11:22:33";

        Device stormDev = deviceRepository.findByMacAddress(stormMac).orElseGet(() -> {
            Device d = Device.builder()
                    .ipAddress(stormIp)
                    .macAddress(stormMac)
                    .hostname("compromised-iot.local")
                    .manufacturer(macVendorResolver.resolve(stormMac))
                    .vendorName(macVendorResolver.resolve(stormMac))
                    .isRandomizedMac(macVendorResolver.isRandomizedMac(stormMac))
                    .isGateway(false)
                    .online(true)
                    .trustStatus(TrustStatus.SUSPICIOUS)
                    .deviceType(DeviceType.IOT)
                    .riskScore(80)
                    .firstSeen(Instant.now())
                    .lastSeen(Instant.now())
                    .build();
            return deviceRepository.save(d);
        });
        stormDev.setTrustStatus(TrustStatus.SUSPICIOUS);
        stormDev.setRiskScore(80);
        stormDev.setOnline(true);
        deviceRepository.save(stormDev);

        // Inject burst of ARP request events
        for (int i = 0; i < 5; i++) {
            ArpEventEntity event = ArpEventEntity.builder()
                    .eventTime(Instant.now().minusSeconds(5 - i))
                    .sourceIp(stormIp)
                    .sourceMac(stormMac)
                    .destinationIp("192.168.1." + (10 + i))
                    .destinationMac("00:00:00:00:00:00")
                    .operation(ArpOperation.REQUEST)
                    .interfaceName("eth0")
                    .device(stormDev)
                    .build();
            arpEventRepository.save(event);
        }

        AlertCandidate candidate = new AlertCandidate(
                AlertCandidate.Decision.NEW,
                Instant.now(),
                stormIp,
                stormMac,
                stormMac,
                AlertType.ARP_FREQUENCY_ANOMALY,
                Set.of(AlertType.ARP_FREQUENCY_ANOMALY),
                Set.of(AlertType.ARP_FREQUENCY_ANOMALY),
                80,
                Severity.HIGH,
                false,
                false,
                "RULE_5_ARP_FREQUENCY_ANOMALY",
                "ARP Storm / Flood Detected (DEMO EVENT)",
                "Simulated ARP Storm: High-frequency burst of ARP request traffic (480 frames/min) originating from "
                        + stormIp + " (" + stormMac + "), exceeding standard threshold.",
                480,
                480,
                List.of(stormIp),
                List.of("ARP request frequency reached 480 frames/min",
                        "Normal baseline threshold: 100 frames/min")
        );

        IngestResult result = ingestService.apply(candidate, null, true, Duration.ofMinutes(15));
        auditService.record("ATTACK_SIMULATION", "ARP Storm", "Triggered simulated ARP Storm / Denial of Service");

        return Map.of(
                "scenario", "arp-storm",
                "alertId", result.alert().id(),
                "title", result.alert().title(),
                "severity", Severity.HIGH.name(),
                "riskScore", 80,
                "sourceIp", stormIp,
                "framesPerMinute", 480
        );
    }

    /**
     * Scenario 4: MAC Hopper
     * A device rapidly claims multiple different IP addresses in rapid succession.
     */
    @Transactional
    public Map<String, Object> simulateMacHopper() {
        log.info("Simulating Attack: MAC Hopper");

        String hopperMac = "AA:11:BB:22:CC:33";
        List<String> hoppedIps = List.of("192.168.1.201", "192.168.1.202", "192.168.1.203", "192.168.1.204");
        String currentIp = hoppedIps.get(hoppedIps.size() - 1);

        Device hopperDev = deviceRepository.findByMacAddress(hopperMac).orElseGet(() -> {
            Device d = Device.builder()
                    .ipAddress(currentIp)
                    .macAddress(hopperMac)
                    .hostname("mac-hopper.local")
                    .manufacturer(macVendorResolver.resolve(hopperMac))
                    .vendorName(macVendorResolver.resolve(hopperMac))
                    .isRandomizedMac(macVendorResolver.isRandomizedMac(hopperMac))
                    .isGateway(false)
                    .online(true)
                    .trustStatus(TrustStatus.SUSPICIOUS)
                    .deviceType(DeviceType.WORKSTATION)
                    .riskScore(85)
                    .firstSeen(Instant.now())
                    .lastSeen(Instant.now())
                    .build();
            return deviceRepository.save(d);
        });
        hopperDev.setTrustStatus(TrustStatus.SUSPICIOUS);
        hopperDev.setRiskScore(85);
        hopperDev.setIpAddress(currentIp);
        hopperDev.setOnline(true);
        deviceRepository.save(hopperDev);

        // Inject hopping events
        for (int i = 0; i < hoppedIps.size(); i++) {
            ArpEventEntity event = ArpEventEntity.builder()
                    .eventTime(Instant.now().minusSeconds((hoppedIps.size() - i) * 3L))
                    .sourceIp(hoppedIps.get(i))
                    .sourceMac(hopperMac)
                    .destinationIp("192.168.1.1")
                    .destinationMac("00:11:22:33:44:01")
                    .operation(ArpOperation.REPLY)
                    .interfaceName("eth0")
                    .device(hopperDev)
                    .build();
            arpEventRepository.save(event);
        }

        AlertCandidate candidate = new AlertCandidate(
                AlertCandidate.Decision.NEW,
                Instant.now(),
                currentIp,
                hopperMac,
                hopperMac,
                AlertType.RAPID_MAPPING_CHANGE,
                Set.of(AlertType.RAPID_MAPPING_CHANGE, AlertType.IP_MAC_MAPPING_CHANGED),
                Set.of(AlertType.RAPID_MAPPING_CHANGE),
                85,
                Severity.HIGH,
                true,
                false,
                "RULE_6_RAPID_MAPPING_CHANGE",
                "Rapid MAC Hopping / Mapping Anomaly (DEMO EVENT)",
                "Simulated MAC Hopping: Single hardware address " + hopperMac
                        + " rapidly claimed 4 different IP addresses (" + String.join(", ", hoppedIps)
                        + ") within a short time window.",
                16,
                52,
                hoppedIps,
                List.of("Rapid IP transition: " + String.join(" -> ", hoppedIps),
                        "Frequency: 4 IP reassignments within 30 seconds")
        );

        IngestResult result = ingestService.apply(candidate, null, true, Duration.ofMinutes(15));
        auditService.record("ATTACK_SIMULATION", "MAC Hopper", "Triggered simulated MAC Hopping attack");

        return Map.of(
                "scenario", "mac-hopper",
                "alertId", result.alert().id(),
                "title", result.alert().title(),
                "severity", Severity.HIGH.name(),
                "riskScore", 85,
                "macAddress", hopperMac,
                "hoppedIps", hoppedIps
        );
    }

    public Map<String, Object> simulateScenario(String scenario) {
        if (scenario == null) {
            throw new IllegalArgumentException("Simulation scenario name is required");
        }
        return switch (scenario.trim().toLowerCase()) {
            case "mitm", "gateway-spoof", "mitm-gateway-spoof" -> simulateMitmGatewaySpoof();
            case "ip-conflict", "duplicate-ip" -> simulateIpConflict();
            case "arp-storm", "storm", "flood" -> simulateArpStorm();
            case "mac-hopper", "hopper", "mac-hopping" -> simulateMacHopper();
            default -> throw new IllegalArgumentException("Unknown simulation scenario: " + scenario);
        };
    }
}
