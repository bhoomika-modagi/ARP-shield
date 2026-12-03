package com.arpshield;

import com.arpshield.entity.*;
import com.arpshield.repository.ArpEventRepository;
import com.arpshield.repository.DeviceRepository;
import com.arpshield.repository.SecurityAlertRepository;
import com.arpshield.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/**
 * Automatically seeds realistic demo data on startup if the database has no alerts.
 * Generates 25-30 SecurityAlerts and ArpEvents spread across the last 7 days with
 * randomized severities and attack types (MitM, IP Conflict, ARP Storm) for demo presentations.
 */
@Component
@Order(10)
@RequiredArgsConstructor
@Slf4j
public class DataSeeder implements CommandLineRunner {

    private final DeviceRepository deviceRepository;
    private final SecurityAlertRepository alertRepository;
    private final ArpEventRepository arpEventRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final com.arpshield.service.MacVendorResolverService macVendorResolver;

    @Override
    @Transactional
    public void run(String... args) {
        seedUsersIfEmpty();

        if (alertRepository.count() >= 25 && arpEventRepository.count() >= 25) {
            log.info("Database already contains {} alerts and {} ARP events; skipping demo data seeding.",
                    alertRepository.count(), arpEventRepository.count());
            return;
        }

        log.info("Seeding mock network devices, security alerts, and ARP events for demo presentation...");

        // 1. Ensure realistic devices exist
        List<Device> devices = seedDevicesIfEmpty();

        // 2. Seed 28 realistic SecurityAlerts across the last 7 days if fewer than 25
        if (alertRepository.count() < 25) {
            seedAlerts(devices);
        }

        // 3. Seed 30 realistic ArpEvents across the last 7 days if fewer than 25
        if (arpEventRepository.count() < 25) {
            seedArpEvents(devices);
        }

        log.info("Demo data seeding completed successfully! Total alerts: {}, Total ARP events: {}",
                alertRepository.count(), arpEventRepository.count());
    }

    private void seedUsersIfEmpty() {
        if (userRepository.count() == 0) {
            User admin = User.builder()
                    .name("Administrator")
                    .email("admin@arpshield.local")
                    .passwordHash(passwordEncoder.encode("Admin@123"))
                    .role(Role.ADMIN)
                    .enabled(true)
                    .createdAt(Instant.now())
                    .updatedAt(Instant.now())
                    .build();
            userRepository.save(admin);
            log.info("Seeded default demo admin account: admin@arpshield.local / Admin@123");
        }
    }

    private List<Device> seedDevicesIfEmpty() {
        List<Device> existing = deviceRepository.findAll();
        if (!existing.isEmpty()) {
            boolean backfilled = false;
            for (Device d : existing) {
                if (d.getVendorName() == null || d.getVendorName().isBlank()) {
                    d.setVendorName(macVendorResolver.resolve(d.getMacAddress()));
                    d.setRandomizedMac(macVendorResolver.isRandomizedMac(d.getMacAddress()));
                    backfilled = true;
                }
            }
            if (backfilled) {
                deviceRepository.saveAll(existing);
            }
            return existing;
        }

        Instant now = Instant.now();
        List<Device> list = new ArrayList<>();

        // Gateway (Cisco)
        list.add(Device.builder()
                .ipAddress("192.168.1.1")
                .macAddress("00:1A:A1:11:22:33")
                .hostname("gateway.corp.local")
                .manufacturer("Cisco Systems")
                .vendorName("Cisco Systems")
                .isRandomizedMac(false)
                .deviceType(DeviceType.GATEWAY)
                .trustStatus(TrustStatus.TRUSTED)
                .riskScore(15)
                .online(true)
                .isGateway(true)
                .networkSegment("192.168.1.0/24")
                .firstSeen(now.minus(14, ChronoUnit.DAYS))
                .lastSeen(now)
                .build());

        // Workstation 1 (Dell)
        list.add(Device.builder()
                .ipAddress("192.168.1.18")
                .macAddress("D8:50:E6:77:88:99")
                .hostname("sec-workstation.corp")
                .manufacturer("Dell Inc.")
                .vendorName("Dell Inc.")
                .isRandomizedMac(false)
                .deviceType(DeviceType.WORKSTATION)
                .trustStatus(TrustStatus.TRUSTED)
                .riskScore(25)
                .online(true)
                .isGateway(false)
                .networkSegment("192.168.1.0/24")
                .firstSeen(now.minus(10, ChronoUnit.DAYS))
                .lastSeen(now)
                .build());

        // Production DB Server (VMware)
        list.add(Device.builder()
                .ipAddress("192.168.1.25")
                .macAddress("00:0C:29:33:44:55")
                .hostname("prod-db-server.corp")
                .manufacturer("VMware, Inc.")
                .vendorName("VMware, Inc.")
                .isRandomizedMac(false)
                .deviceType(DeviceType.SERVER)
                .trustStatus(TrustStatus.TRUSTED)
                .riskScore(10)
                .online(true)
                .isGateway(false)
                .networkSegment("192.168.1.0/24")
                .firstSeen(now.minus(12, ChronoUnit.DAYS))
                .lastSeen(now)
                .build());

        // Executive Laptop (Apple Inc. - 00:1A:2B)
        list.add(Device.builder()
                .ipAddress("192.168.1.42")
                .macAddress("00:1A:2B:AB:CD:EF")
                .hostname("mbp-executive.corp")
                .manufacturer("Apple, Inc.")
                .vendorName("Apple, Inc.")
                .isRandomizedMac(false)
                .deviceType(DeviceType.LAPTOP)
                .trustStatus(TrustStatus.TRUSTED)
                .riskScore(30)
                .online(true)
                .isGateway(false)
                .networkSegment("192.168.1.0/24")
                .firstSeen(now.minus(8, ChronoUnit.DAYS))
                .lastSeen(now)
                .build());

        // IoT Camera (Raspberry Pi - B8:27:EB)
        list.add(Device.builder()
                .ipAddress("192.168.1.80")
                .macAddress("B8:27:EB:12:34:56")
                .hostname("cam-lobby-01")
                .manufacturer("Raspberry Pi")
                .vendorName("Raspberry Pi")
                .isRandomizedMac(false)
                .deviceType(DeviceType.IOT)
                .trustStatus(TrustStatus.SUSPICIOUS)
                .riskScore(65)
                .online(true)
                .isGateway(false)
                .networkSegment("192.168.1.0/24")
                .firstSeen(now.minus(5, ChronoUnit.DAYS))
                .lastSeen(now)
                .build());

        // Guest Mobile (Randomized MAC - 2nd char 'A' -> Locally Administered Address)
        list.add(Device.builder()
                .ipAddress("192.168.1.95")
                .macAddress("DA:A1:19:22:33:44")
                .hostname("iphone-guest.corp")
                .manufacturer("Private / Randomized MAC")
                .vendorName("Private / Randomized MAC")
                .isRandomizedMac(true)
                .deviceType(DeviceType.MOBILE)
                .trustStatus(TrustStatus.UNKNOWN)
                .riskScore(40)
                .online(true)
                .isGateway(false)
                .networkSegment("192.168.1.0/24")
                .firstSeen(now.minus(2, ChronoUnit.DAYS))
                .lastSeen(now)
                .build());

        // Rogue Attacker (Unknown / Hacker - DE:AD:BE)
        list.add(Device.builder()
                .ipAddress("192.168.1.105")
                .macAddress("DE:AD:BE:44:55:66")
                .hostname("kali-lan-intruder")
                .manufacturer("Unknown / Hacker")
                .vendorName("Unknown / Hacker")
                .isRandomizedMac(true) // 'E' is also an LAA
                .deviceType(DeviceType.UNKNOWN)
                .trustStatus(TrustStatus.BLOCKED)
                .riskScore(92)
                .online(false)
                .isGateway(false)
                .networkSegment("192.168.1.0/24")
                .firstSeen(now.minus(6, ChronoUnit.DAYS))
                .lastSeen(now.minus(1, ChronoUnit.HOURS))
                .build());

        for (Device d : list) {
            if (d.getVendorName() == null) {
                d.setVendorName(macVendorResolver.resolve(d.getMacAddress()));
            }
            d.setRandomizedMac(macVendorResolver.isRandomizedMac(d.getMacAddress()));
        }

        return deviceRepository.saveAll(list);
    }

    private void seedAlerts(List<Device> devices) {
        Device gateway = devices.stream().filter(Device::isGateway).findFirst().orElse(devices.get(0));
        Device workstation = devices.size() > 1 ? devices.get(1) : gateway;
        Device server = devices.size() > 2 ? devices.get(2) : gateway;
        Device laptop = devices.size() > 3 ? devices.get(3) : gateway;
        Device iot = devices.size() > 4 ? devices.get(4) : gateway;
        Device rogue = devices.size() > 5 ? devices.get(5) : gateway;

        Instant now = Instant.now();
        Random rng = new Random(42); // deterministic seed for realistic demo presentation

        record MockAlertTemplate(
                String attackCategory,
                AlertType alertType,
                Severity severity,
                int riskScore,
                String title,
                String description,
                String rule,
                boolean gatewayRelated,
                Device victimDevice,
                String observedMac
        ) {}

        List<MockAlertTemplate> templates = List.of(
                // 1. Man-in-the-Middle (MitM) Attacks
                new MockAlertTemplate("MitM", AlertType.GATEWAY_MAC_CHANGED, Severity.CRITICAL, 95,
                        "Possible Gateway MAC Spoofing (ARP Poisoning)",
                        "Attacker broadcast gratuitous ARP replies associating gateway IP 192.168.1.1 with rogue MAC 11:22:33:44:55:66.",
                        "RULE_2_GATEWAY_MAC_CHANGE", true, gateway, "11:22:33:44:55:66"),
                new MockAlertTemplate("MitM", AlertType.RAPID_MAPPING_CHANGE, Severity.CRITICAL, 90,
                        "Rapid IP-MAC Flip on Workstation (ARP Poisoning)",
                        "Workstation IP 192.168.1.18 mapped to 3 different hardware addresses within 30 seconds.",
                        "RULE_6_RAPID_MAPPING", false, workstation, "11:22:33:44:55:66"),
                new MockAlertTemplate("MitM", AlertType.GATEWAY_MAC_CHANGED, Severity.HIGH, 78,
                        "Unsolicited ARP Reply Claiming Default Router",
                        "Observed gratuitous reply packet claiming default router 192.168.1.1 without prior query.",
                        "RULE_2_GATEWAY_MAC_CHANGE", true, gateway, "B8:27:EB:12:34:56"),
                new MockAlertTemplate("MitM", AlertType.RAPID_MAPPING_CHANGE, Severity.HIGH, 74,
                        "Bi-Directional ARP Poisoning Attempt",
                        "Attacker attempting to intercept traffic between 192.168.1.18 and 192.168.1.1.",
                        "RULE_6_RAPID_MAPPING", true, workstation, "11:22:33:44:55:66"),

                // 2. IP Conflict Attacks
                new MockAlertTemplate("IP Conflict", AlertType.DUPLICATE_IP_DETECTED, Severity.HIGH, 72,
                        "IP Address Conflict on Database Server",
                        "Simultaneous ARP replies observed for IP 192.168.1.25 from both legitimate and unrecognized MAC addresses.",
                        "RULE_3_DUPLICATE_IP", false, server, "E4:5F:01:99:88:77"),
                new MockAlertTemplate("IP Conflict", AlertType.IP_MAC_MAPPING_CHANGED, Severity.MEDIUM, 55,
                        "IP-MAC Association Changed for Laptop",
                        "Laptop 192.168.1.42 shifted to unexpected MAC address after DHCP renewal.",
                        "RULE_1_IP_MAC_CHANGE", false, laptop, "70:85:C2:55:66:77"),
                new MockAlertTemplate("IP Conflict", AlertType.DUPLICATE_IP_DETECTED, Severity.MEDIUM, 48,
                        "Duplicate IP Claim for IoT Camera",
                        "IP 192.168.1.80 claimed by a second host on the same physical segment.",
                        "RULE_3_DUPLICATE_IP", false, iot, "00:1A:2B:3C:4D:5E"),
                new MockAlertTemplate("IP Conflict", AlertType.IP_MAC_MAPPING_CHANGED, Severity.LOW, 28,
                        "Transient IP Reassignment Detected",
                        "IP 192.168.1.42 associated with secondary Wi-Fi adapter.",
                        "RULE_1_IP_MAC_CHANGE", false, laptop, "F2:18:98:AB:CD:00"),

                // 3. ARP Storm / DoS Attacks
                new MockAlertTemplate("ARP Storm", AlertType.ARP_FREQUENCY_ANOMALY, Severity.CRITICAL, 88,
                        "Excessive ARP Traffic Burst (ARP Storm DoS)",
                        "Host generated 420 ARP requests/sec, surpassing threshold (30/sec). Network degradation imminent.",
                        "RULE_5_ARP_FREQUENCY", false, rogue, "11:22:33:44:55:66"),
                new MockAlertTemplate("ARP Storm", AlertType.ARP_FREQUENCY_ANOMALY, Severity.HIGH, 76,
                        "ARP Broadcast Sweep Across Subnet",
                        "Systematic sequential scan of 192.168.1.0/24 detected via high-frequency ARP requests.",
                        "RULE_5_ARP_FREQUENCY", false, rogue, "11:22:33:44:55:66"),
                new MockAlertTemplate("ARP Storm", AlertType.UNKNOWN_DEVICE_DETECTED, Severity.MEDIUM, 45,
                        "Unregistered Device Detected on LAN",
                        "New MAC 11:22:33:44:55:66 active on network without authorization or baseline entry.",
                        "RULE_4_UNKNOWN_DEVICE", false, rogue, "11:22:33:44:55:66"),
                new MockAlertTemplate("ARP Storm", AlertType.ARP_FREQUENCY_ANOMALY, Severity.LOW, 22,
                        "Elevated ARP Query Rate During Startup",
                        "Temporary spike in broadcast queries (45 requests/sec) during network discovery phase.",
                        "RULE_5_ARP_FREQUENCY", false, workstation, "D8:50:E6:77:88:99")
        );

        List<SecurityAlert> alerts = new ArrayList<>();
        int totalToGenerate = 28;

        AlertStatus[] statuses = {AlertStatus.NEW, AlertStatus.INVESTIGATING, AlertStatus.ACKNOWLEDGED, AlertStatus.RESOLVED};

        for (int i = 0; i < totalToGenerate; i++) {
            MockAlertTemplate t = templates.get(i % templates.size());

            // Spread timestamps across the last 7 days (day 0 to day 6)
            double dayOffset = ((double) i / totalToGenerate) * 6.5; // up to 6.5 days ago
            int hourOffset = rng.nextInt(24);
            int minOffset = rng.nextInt(60);
            Instant alertTime = now.minus((long) (dayOffset * 24 + hourOffset), ChronoUnit.HOURS).minus(minOffset, ChronoUnit.MINUTES);

            // Assign status based on age: older alerts are more likely resolved or investigating
            AlertStatus status = dayOffset > 4 ? AlertStatus.RESOLVED :
                    dayOffset > 2 ? statuses[rng.nextInt(3) + 1] :
                    statuses[rng.nextInt(statuses.length)];

            SecurityAlert a = SecurityAlert.builder()
                    .alertType(t.alertType)
                    .severity(t.severity)
                    .riskScore(t.riskScore)
                    .status(status)
                    .title(t.title)
                    .description(t.description)
                    .sourceIp(t.victimDevice.getIpAddress())
                    .sourceMac(t.victimDevice.getMacAddress())
                    .expectedMac(t.gatewayRelated ? gateway.getMacAddress() : t.victimDevice.getMacAddress())
                    .observedMac(t.observedMac)
                    .expectedVendor(t.victimDevice.getVendorName() != null ? t.victimDevice.getVendorName() : macVendorResolver.resolve(t.victimDevice.getMacAddress()))
                    .observedVendor(macVendorResolver.resolve(t.observedMac))
                    .detectionRule(t.rule)
                    .gatewayRelated(t.gatewayRelated)
                    .demo(true)
                    .device(t.victimDevice)
                    .occurrenceCount(rng.nextInt(8) + 1)
                    .createdAt(alertTime)
                    .updatedAt(alertTime.plus(rng.nextInt(30) + 1, ChronoUnit.MINUTES))
                    .lastOccurrenceAt(alertTime)
                    .resolvedAt(status == AlertStatus.RESOLVED ? alertTime.plus(2, ChronoUnit.HOURS) : null)
                    .resolvedBy(status == AlertStatus.RESOLVED ? "admin@arpshield.local" : null)
                    .build();

            alerts.add(a);
        }

        alertRepository.saveAll(alerts);
    }

    private void seedArpEvents(List<Device> devices) {
        Device gateway = devices.stream().filter(Device::isGateway).findFirst().orElse(devices.get(0));
        Instant now = Instant.now();
        Random rng = new Random(101);

        List<ArpEventEntity> events = new ArrayList<>();
        int totalEvents = 30;

        for (int i = 0; i < totalEvents; i++) {
            Device d = devices.get(i % devices.size());
            double dayOffset = ((double) i / totalEvents) * 6.8;
            int minuteOffset = rng.nextInt(1440);
            Instant eventTime = now.minus((long) (dayOffset * 24), ChronoUnit.HOURS).minus(minuteOffset, ChronoUnit.MINUTES);

            boolean isReply = (i % 2 == 0);
            String destIp = isReply ? gateway.getIpAddress() : (d.isGateway() ? "192.168.1.18" : "192.168.1.255");
            String destMac = isReply ? gateway.getMacAddress() : (d.isGateway() ? "D8:50:E6:77:88:99" : "FF:FF:FF:FF:FF:FF");

            ArpEventEntity event = ArpEventEntity.builder()
                    .eventTime(eventTime)
                    .sourceIp(d.getIpAddress())
                    .sourceMac(d.getMacAddress())
                    .destinationIp(destIp)
                    .destinationMac(destMac)
                    .operation(isReply ? ArpOperation.REPLY : ArpOperation.REQUEST)
                    .interfaceName("eth0")
                    .device(d)
                    .build();

            events.add(event);
        }

        arpEventRepository.saveAll(events);
    }
}
