package com.arpshield.service;

import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory IEEE OUI (Organizationally Unique Identifier) lookup service.
 *
 * <p>Maps the first 3 octets of a MAC address (e.g. "00:1A:2B") to the
 * registered vendor/manufacturer name. Also detects locally-administered
 * (randomized/private) MAC addresses by inspecting the LAA bit.</p>
 *
 * <p>The OUI table is intentionally embedded rather than loaded from an
 * external file so the service works without network access, extra
 * volumes or runtime downloads.</p>
 */
@Service
@Slf4j
public class MacVendorResolverService {

    private final Map<String, String> ouiTable = new ConcurrentHashMap<>(256);

    @PostConstruct
    void init() {
        // ── Networking / Infrastructure ──────────────────────────────
        ouiTable.put("00:00:0C", "Cisco Systems");
        ouiTable.put("00:01:42", "Cisco Systems");
        ouiTable.put("00:1A:A1", "Cisco Systems");
        ouiTable.put("00:1B:0D", "Cisco Systems");
        ouiTable.put("00:1E:F7", "Cisco Systems");
        ouiTable.put("00:25:45", "Cisco Systems");
        ouiTable.put("00:26:0B", "Cisco Systems");
        ouiTable.put("58:AC:78", "Cisco Systems");
        ouiTable.put("68:86:A7", "Cisco Systems");
        ouiTable.put("D0:72:DC", "Cisco Systems");

        ouiTable.put("00:04:96", "Juniper Networks");
        ouiTable.put("00:05:85", "Juniper Networks");
        ouiTable.put("00:12:1E", "Juniper Networks");
        ouiTable.put("00:19:E2", "Juniper Networks");
        ouiTable.put("00:23:9C", "Juniper Networks");
        ouiTable.put("28:8A:1C", "Juniper Networks");
        ouiTable.put("40:B4:F0", "Juniper Networks");
        ouiTable.put("88:E0:F3", "Juniper Networks");

        ouiTable.put("00:1A:8C", "Arista Networks");
        ouiTable.put("00:1C:73", "Arista Networks");

        ouiTable.put("FC:FB:FB", "Ubiquiti Inc.");
        ouiTable.put("24:5A:4C", "Ubiquiti Inc.");
        ouiTable.put("68:D7:9A", "Ubiquiti Inc.");
        ouiTable.put("78:8A:20", "Ubiquiti Inc.");
        ouiTable.put("80:2A:A8", "Ubiquiti Inc.");
        ouiTable.put("04:18:D6", "Ubiquiti Inc.");
        ouiTable.put("B4:FB:E4", "Ubiquiti Inc.");

        ouiTable.put("00:04:0B", "Nortel Networks");
        ouiTable.put("00:1F:DA", "Nortel Networks");

        ouiTable.put("00:1E:58", "D-Link Corporation");
        ouiTable.put("00:22:B0", "D-Link Corporation");
        ouiTable.put("1C:7E:E5", "D-Link Corporation");
        ouiTable.put("28:10:7B", "D-Link Corporation");
        ouiTable.put("B8:A3:86", "D-Link Corporation");

        ouiTable.put("00:14:6C", "Netgear");
        ouiTable.put("00:1E:2A", "Netgear");
        ouiTable.put("00:1F:33", "Netgear");
        ouiTable.put("20:0D:B0", "Netgear");
        ouiTable.put("84:1B:5E", "Netgear");
        ouiTable.put("A4:2B:8C", "Netgear");
        ouiTable.put("C0:FF:D4", "Netgear");

        ouiTable.put("00:17:3F", "Belkin International");
        ouiTable.put("08:86:3B", "Belkin International");
        ouiTable.put("94:10:3E", "Belkin International");

        ouiTable.put("00:18:F3", "ASUSTek Computer");
        ouiTable.put("00:1F:C6", "ASUSTek Computer");
        ouiTable.put("04:D4:C4", "ASUSTek Computer");
        ouiTable.put("08:60:6E", "ASUSTek Computer");
        ouiTable.put("2C:56:DC", "ASUSTek Computer");
        ouiTable.put("30:85:A9", "ASUSTek Computer");
        ouiTable.put("AC:9E:17", "ASUSTek Computer");

        ouiTable.put("00:09:5B", "Netopia (Motorola)");
        ouiTable.put("00:1E:46", "Motorola Solutions");
        ouiTable.put("28:A1:83", "Motorola Solutions");
        ouiTable.put("68:C4:4D", "Motorola Solutions");

        ouiTable.put("00:19:70", "TP-Link Technologies");
        ouiTable.put("14:CC:20", "TP-Link Technologies");
        ouiTable.put("30:B5:C2", "TP-Link Technologies");
        ouiTable.put("54:C8:0F", "TP-Link Technologies");
        ouiTable.put("B0:4E:26", "TP-Link Technologies");
        ouiTable.put("C0:06:C3", "TP-Link Technologies");
        ouiTable.put("EC:08:6B", "TP-Link Technologies");
        ouiTable.put("50:C7:BF", "TP-Link Technologies");

        ouiTable.put("08:36:C9", "MikroTik");
        ouiTable.put("4C:5E:0C", "MikroTik");
        ouiTable.put("6C:3B:6B", "MikroTik");
        ouiTable.put("B8:69:F4", "MikroTik");
        ouiTable.put("CC:2D:E0", "MikroTik");
        ouiTable.put("D4:01:C3", "MikroTik");
        ouiTable.put("E4:8D:8C", "MikroTik");

        // ── Apple ───────────────────────────────────────────────────
        ouiTable.put("00:1A:2B", "Apple, Inc.");
        ouiTable.put("00:03:93", "Apple, Inc.");
        ouiTable.put("00:0A:27", "Apple, Inc.");
        ouiTable.put("00:0D:93", "Apple, Inc.");
        ouiTable.put("00:11:24", "Apple, Inc.");
        ouiTable.put("00:16:CB", "Apple, Inc.");
        ouiTable.put("00:17:F2", "Apple, Inc.");
        ouiTable.put("00:19:E3", "Apple, Inc.");
        ouiTable.put("00:1B:63", "Apple, Inc.");
        ouiTable.put("00:1E:52", "Apple, Inc.");
        ouiTable.put("00:1F:5B", "Apple, Inc.");
        ouiTable.put("00:1F:F3", "Apple, Inc.");
        ouiTable.put("00:21:E9", "Apple, Inc.");
        ouiTable.put("00:22:41", "Apple, Inc.");
        ouiTable.put("00:23:12", "Apple, Inc.");
        ouiTable.put("00:23:32", "Apple, Inc.");
        ouiTable.put("00:23:6C", "Apple, Inc.");
        ouiTable.put("00:23:DF", "Apple, Inc.");
        ouiTable.put("00:24:36", "Apple, Inc.");
        ouiTable.put("00:25:00", "Apple, Inc.");
        ouiTable.put("00:25:4B", "Apple, Inc.");
        ouiTable.put("00:25:BC", "Apple, Inc.");
        ouiTable.put("00:26:08", "Apple, Inc.");
        ouiTable.put("00:26:4A", "Apple, Inc.");
        ouiTable.put("00:26:B0", "Apple, Inc.");
        ouiTable.put("00:26:BB", "Apple, Inc.");
        ouiTable.put("04:0C:CE", "Apple, Inc.");
        ouiTable.put("10:9A:DD", "Apple, Inc.");
        ouiTable.put("14:99:E2", "Apple, Inc.");
        ouiTable.put("18:20:32", "Apple, Inc.");
        ouiTable.put("1C:36:BB", "Apple, Inc.");
        ouiTable.put("20:C9:D0", "Apple, Inc.");
        ouiTable.put("24:24:0E", "Apple, Inc.");
        ouiTable.put("24:AB:81", "Apple, Inc.");
        ouiTable.put("28:37:37", "Apple, Inc.");
        ouiTable.put("28:CF:DA", "Apple, Inc.");
        ouiTable.put("2C:F0:A2", "Apple, Inc.");
        ouiTable.put("30:F7:C5", "Apple, Inc.");
        ouiTable.put("34:08:BC", "Apple, Inc.");
        ouiTable.put("38:0F:4A", "Apple, Inc.");
        ouiTable.put("3C:07:54", "Apple, Inc.");
        ouiTable.put("40:33:1A", "Apple, Inc.");
        ouiTable.put("40:A6:D9", "Apple, Inc.");
        ouiTable.put("44:4C:0C", "Apple, Inc.");
        ouiTable.put("48:D7:05", "Apple, Inc.");
        ouiTable.put("4C:32:75", "Apple, Inc.");
        ouiTable.put("54:26:96", "Apple, Inc.");
        ouiTable.put("5C:59:48", "Apple, Inc.");
        ouiTable.put("60:03:08", "Apple, Inc.");
        ouiTable.put("60:69:44", "Apple, Inc.");
        ouiTable.put("64:A3:CB", "Apple, Inc.");
        ouiTable.put("68:5B:35", "Apple, Inc.");
        ouiTable.put("6C:40:08", "Apple, Inc.");
        ouiTable.put("6C:94:F8", "Apple, Inc.");
        ouiTable.put("70:CD:60", "Apple, Inc.");
        ouiTable.put("70:DE:E2", "Apple, Inc.");
        ouiTable.put("78:7E:61", "Apple, Inc.");
        ouiTable.put("78:CA:39", "Apple, Inc.");
        ouiTable.put("80:92:9F", "Apple, Inc.");
        ouiTable.put("84:85:06", "Apple, Inc.");
        ouiTable.put("84:FC:FE", "Apple, Inc.");
        ouiTable.put("88:C6:63", "Apple, Inc.");
        ouiTable.put("8C:7C:92", "Apple, Inc.");
        ouiTable.put("90:84:0D", "Apple, Inc.");
        ouiTable.put("98:FE:94", "Apple, Inc.");
        ouiTable.put("9C:04:EB", "Apple, Inc.");
        ouiTable.put("9C:20:7B", "Apple, Inc.");
        ouiTable.put("A0:99:9B", "Apple, Inc.");
        ouiTable.put("A4:67:06", "Apple, Inc.");
        ouiTable.put("A4:D1:D2", "Apple, Inc.");
        ouiTable.put("A8:20:66", "Apple, Inc.");
        ouiTable.put("A8:5C:2C", "Apple, Inc.");
        ouiTable.put("A8:86:DD", "Apple, Inc.");
        ouiTable.put("A8:BB:CF", "Apple, Inc.");
        ouiTable.put("AC:29:3A", "Apple, Inc.");
        ouiTable.put("AC:BC:32", "Apple, Inc.");
        ouiTable.put("B0:34:95", "Apple, Inc.");
        ouiTable.put("B4:18:D1", "Apple, Inc.");
        ouiTable.put("B8:09:8A", "Apple, Inc.");
        ouiTable.put("B8:17:C2", "Apple, Inc.");
        ouiTable.put("B8:53:AC", "Apple, Inc.");
        ouiTable.put("BC:52:B7", "Apple, Inc.");
        ouiTable.put("C0:63:94", "Apple, Inc.");
        ouiTable.put("C4:2C:03", "Apple, Inc.");
        ouiTable.put("C8:2A:14", "Apple, Inc.");
        ouiTable.put("CC:08:E0", "Apple, Inc.");
        ouiTable.put("D0:25:98", "Apple, Inc.");
        ouiTable.put("D4:9A:20", "Apple, Inc.");
        ouiTable.put("D8:00:4D", "Apple, Inc.");
        ouiTable.put("D8:96:95", "Apple, Inc.");
        ouiTable.put("DC:2B:61", "Apple, Inc.");
        ouiTable.put("E0:5F:45", "Apple, Inc.");
        ouiTable.put("E4:25:E7", "Apple, Inc.");
        ouiTable.put("E8:06:88", "Apple, Inc.");
        ouiTable.put("F0:18:98", "Apple, Inc.");
        ouiTable.put("F0:99:BF", "Apple, Inc.");
        ouiTable.put("F0:B4:79", "Apple, Inc.");
        ouiTable.put("F0:D1:A9", "Apple, Inc.");
        ouiTable.put("F4:5C:89", "Apple, Inc.");
        ouiTable.put("F8:1E:DF", "Apple, Inc.");

        // ── Samsung ─────────────────────────────────────────────────
        ouiTable.put("00:12:FB", "Samsung Electronics");
        ouiTable.put("00:15:99", "Samsung Electronics");
        ouiTable.put("00:17:D5", "Samsung Electronics");
        ouiTable.put("00:17:C9", "Samsung Electronics");
        ouiTable.put("00:1A:8A", "Samsung Electronics");
        ouiTable.put("00:1B:98", "Samsung Electronics");
        ouiTable.put("00:1C:43", "Samsung Electronics");
        ouiTable.put("00:21:D1", "Samsung Electronics");
        ouiTable.put("00:23:99", "Samsung Electronics");
        ouiTable.put("00:24:54", "Samsung Electronics");
        ouiTable.put("00:26:37", "Samsung Electronics");
        ouiTable.put("08:08:C2", "Samsung Electronics");
        ouiTable.put("08:D4:2B", "Samsung Electronics");
        ouiTable.put("0C:DF:A4", "Samsung Electronics");
        ouiTable.put("10:D5:42", "Samsung Electronics");
        ouiTable.put("14:49:E0", "Samsung Electronics");
        ouiTable.put("18:67:B0", "Samsung Electronics");
        ouiTable.put("1C:62:B8", "Samsung Electronics");
        ouiTable.put("1C:AF:05", "Samsung Electronics");
        ouiTable.put("24:18:1D", "Samsung Electronics");
        ouiTable.put("24:DB:AC", "Samsung Electronics");
        ouiTable.put("28:98:7B", "Samsung Electronics");
        ouiTable.put("2C:AE:2B", "Samsung Electronics");
        ouiTable.put("30:96:FB", "Samsung Electronics");
        ouiTable.put("34:23:BA", "Samsung Electronics");
        ouiTable.put("34:AA:8B", "Samsung Electronics");
        ouiTable.put("38:01:97", "Samsung Electronics");
        ouiTable.put("40:4E:36", "Samsung Electronics");
        ouiTable.put("44:6D:6C", "Samsung Electronics");
        ouiTable.put("50:01:BB", "Samsung Electronics");
        ouiTable.put("50:A4:C8", "Samsung Electronics");
        ouiTable.put("54:92:BE", "Samsung Electronics");
        ouiTable.put("5C:3C:27", "Samsung Electronics");
        ouiTable.put("60:6B:BD", "Samsung Electronics");
        ouiTable.put("64:B3:10", "Samsung Electronics");
        ouiTable.put("6C:2F:2C", "Samsung Electronics");
        ouiTable.put("70:F9:27", "Samsung Electronics");
        ouiTable.put("74:45:CE", "Samsung Electronics");
        ouiTable.put("78:47:1D", "Samsung Electronics");
        ouiTable.put("78:BD:BC", "Samsung Electronics");
        ouiTable.put("84:25:DB", "Samsung Electronics");
        ouiTable.put("84:38:38", "Samsung Electronics");
        ouiTable.put("88:32:9B", "Samsung Electronics");
        ouiTable.put("8C:77:12", "Samsung Electronics");
        ouiTable.put("94:01:C2", "Samsung Electronics");
        ouiTable.put("94:35:0A", "Samsung Electronics");
        ouiTable.put("98:52:B1", "Samsung Electronics");
        ouiTable.put("A0:82:1F", "Samsung Electronics");
        ouiTable.put("AC:5F:3E", "Samsung Electronics");
        ouiTable.put("B4:07:F9", "Samsung Electronics");
        ouiTable.put("B8:5A:73", "Samsung Electronics");
        ouiTable.put("BC:72:B1", "Samsung Electronics");
        ouiTable.put("C0:BD:D1", "Samsung Electronics");
        ouiTable.put("C4:73:1E", "Samsung Electronics");
        ouiTable.put("C8:14:79", "Samsung Electronics");
        ouiTable.put("D0:22:BE", "Samsung Electronics");
        ouiTable.put("D0:87:E2", "Samsung Electronics");
        ouiTable.put("E4:7C:F9", "Samsung Electronics");
        ouiTable.put("F0:25:B7", "Samsung Electronics");
        ouiTable.put("F4:7B:09", "Samsung Electronics");
        ouiTable.put("F8:04:2E", "Samsung Electronics");

        // ── Intel ───────────────────────────────────────────────────
        ouiTable.put("00:02:B3", "Intel Corporation");
        ouiTable.put("00:03:47", "Intel Corporation");
        ouiTable.put("00:04:23", "Intel Corporation");
        ouiTable.put("00:07:E9", "Intel Corporation");
        ouiTable.put("00:0E:0C", "Intel Corporation");
        ouiTable.put("00:0E:35", "Intel Corporation");
        ouiTable.put("00:11:11", "Intel Corporation");
        ouiTable.put("00:13:02", "Intel Corporation");
        ouiTable.put("00:13:20", "Intel Corporation");
        ouiTable.put("00:13:CE", "Intel Corporation");
        ouiTable.put("00:13:E8", "Intel Corporation");
        ouiTable.put("00:15:00", "Intel Corporation");
        ouiTable.put("00:15:17", "Intel Corporation");
        ouiTable.put("00:16:6F", "Intel Corporation");
        ouiTable.put("00:16:76", "Intel Corporation");
        ouiTable.put("00:16:EA", "Intel Corporation");
        ouiTable.put("00:16:EB", "Intel Corporation");
        ouiTable.put("00:18:DE", "Intel Corporation");
        ouiTable.put("00:19:D1", "Intel Corporation");
        ouiTable.put("00:19:D2", "Intel Corporation");
        ouiTable.put("00:1B:21", "Intel Corporation");
        ouiTable.put("00:1B:77", "Intel Corporation");
        ouiTable.put("00:1C:BF", "Intel Corporation");
        ouiTable.put("00:1D:E0", "Intel Corporation");
        ouiTable.put("00:1D:E1", "Intel Corporation");
        ouiTable.put("00:1E:64", "Intel Corporation");
        ouiTable.put("00:1E:65", "Intel Corporation");
        ouiTable.put("00:1F:3B", "Intel Corporation");
        ouiTable.put("00:1F:3C", "Intel Corporation");
        ouiTable.put("00:22:FA", "Intel Corporation");
        ouiTable.put("00:22:FB", "Intel Corporation");
        ouiTable.put("00:24:D6", "Intel Corporation");
        ouiTable.put("00:24:D7", "Intel Corporation");
        ouiTable.put("00:27:10", "Intel Corporation");
        ouiTable.put("04:7D:7B", "Intel Corporation");
        ouiTable.put("10:0B:A9", "Intel Corporation");
        ouiTable.put("18:56:80", "Intel Corporation");
        ouiTable.put("24:77:03", "Intel Corporation");
        ouiTable.put("34:13:E8", "Intel Corporation");
        ouiTable.put("38:BA:F8", "Intel Corporation");
        ouiTable.put("3C:97:0E", "Intel Corporation");
        ouiTable.put("40:EC:99", "Intel Corporation");
        ouiTable.put("48:21:0B", "Intel Corporation");
        ouiTable.put("50:EB:F6", "Intel Corporation");
        ouiTable.put("58:91:CF", "Intel Corporation");
        ouiTable.put("5C:87:9C", "Intel Corporation");
        ouiTable.put("60:36:DD", "Intel Corporation");
        ouiTable.put("64:D4:DA", "Intel Corporation");
        ouiTable.put("68:05:CA", "Intel Corporation");
        ouiTable.put("7C:5C:F8", "Intel Corporation");
        ouiTable.put("80:86:F2", "Intel Corporation");
        ouiTable.put("84:3A:4B", "Intel Corporation");
        ouiTable.put("8C:8D:28", "Intel Corporation");
        ouiTable.put("94:65:9C", "Intel Corporation");
        ouiTable.put("98:3B:8F", "Intel Corporation");
        ouiTable.put("9C:DA:3E", "Intel Corporation");
        ouiTable.put("A0:36:9F", "Intel Corporation");
        ouiTable.put("A4:34:D9", "Intel Corporation");
        ouiTable.put("AC:FD:CE", "Intel Corporation");
        ouiTable.put("B4:96:91", "Intel Corporation");
        ouiTable.put("B8:08:CF", "Intel Corporation");
        ouiTable.put("C8:5B:76", "Intel Corporation");
        ouiTable.put("D0:57:7B", "Intel Corporation");
        ouiTable.put("D4:3B:04", "Intel Corporation");
        ouiTable.put("E0:94:67", "Intel Corporation");
        ouiTable.put("E8:B1:FC", "Intel Corporation");
        ouiTable.put("F4:8C:50", "Intel Corporation");
        ouiTable.put("F8:94:C2", "Intel Corporation");

        // ── Dell ────────────────────────────────────────────────────
        ouiTable.put("00:06:5B", "Dell Inc.");
        ouiTable.put("00:08:74", "Dell Inc.");
        ouiTable.put("00:0B:DB", "Dell Inc.");
        ouiTable.put("00:0D:56", "Dell Inc.");
        ouiTable.put("00:0F:1F", "Dell Inc.");
        ouiTable.put("00:11:43", "Dell Inc.");
        ouiTable.put("00:12:3F", "Dell Inc.");
        ouiTable.put("00:13:72", "Dell Inc.");
        ouiTable.put("00:14:22", "Dell Inc.");
        ouiTable.put("00:15:C5", "Dell Inc.");
        ouiTable.put("00:18:8B", "Dell Inc.");
        ouiTable.put("00:19:B9", "Dell Inc.");
        ouiTable.put("00:1A:A0", "Dell Inc.");
        ouiTable.put("00:1C:23", "Dell Inc.");
        ouiTable.put("00:1D:09", "Dell Inc.");
        ouiTable.put("00:1E:4F", "Dell Inc.");
        ouiTable.put("00:21:70", "Dell Inc.");
        ouiTable.put("00:21:9B", "Dell Inc.");
        ouiTable.put("00:22:19", "Dell Inc.");
        ouiTable.put("00:23:AE", "Dell Inc.");
        ouiTable.put("00:24:E8", "Dell Inc.");
        ouiTable.put("00:25:64", "Dell Inc.");
        ouiTable.put("00:26:B9", "Dell Inc.");
        ouiTable.put("14:FE:B5", "Dell Inc.");
        ouiTable.put("18:03:73", "Dell Inc.");
        ouiTable.put("18:A9:9B", "Dell Inc.");
        ouiTable.put("1C:40:24", "Dell Inc.");
        ouiTable.put("24:B6:FD", "Dell Inc.");
        ouiTable.put("34:17:EB", "Dell Inc.");
        ouiTable.put("44:A8:42", "Dell Inc.");
        ouiTable.put("4C:76:25", "Dell Inc.");
        ouiTable.put("50:9A:4C", "Dell Inc.");
        ouiTable.put("54:9F:35", "Dell Inc.");
        ouiTable.put("5C:26:0A", "Dell Inc.");
        ouiTable.put("74:86:7A", "Dell Inc.");
        ouiTable.put("78:2B:CB", "Dell Inc.");
        ouiTable.put("80:18:44", "Dell Inc.");
        ouiTable.put("84:7B:EB", "Dell Inc.");
        ouiTable.put("90:B1:1C", "Dell Inc.");
        ouiTable.put("98:90:96", "Dell Inc.");
        ouiTable.put("A4:1F:72", "Dell Inc.");
        ouiTable.put("A4:BA:DB", "Dell Inc.");
        ouiTable.put("B0:83:FE", "Dell Inc.");
        ouiTable.put("B4:E1:0F", "Dell Inc.");
        ouiTable.put("BC:30:5B", "Dell Inc.");
        ouiTable.put("D4:BE:D9", "Dell Inc.");
        ouiTable.put("D8:9E:F3", "Dell Inc.");
        ouiTable.put("D8:50:E6", "Dell Inc.");
        ouiTable.put("E4:F0:04", "Dell Inc.");
        ouiTable.put("F0:1F:AF", "Dell Inc.");
        ouiTable.put("F4:8E:38", "Dell Inc.");
        ouiTable.put("F8:BC:12", "Dell Inc.");
        ouiTable.put("F8:DB:88", "Dell Inc.");

        // ── HP / HPE ────────────────────────────────────────────────
        ouiTable.put("00:0D:9D", "Hewlett Packard Enterprise");
        ouiTable.put("00:11:0A", "Hewlett Packard Enterprise");
        ouiTable.put("00:13:21", "Hewlett Packard Enterprise");
        ouiTable.put("00:15:60", "Hewlett Packard Enterprise");
        ouiTable.put("00:17:A4", "Hewlett Packard Enterprise");
        ouiTable.put("00:1A:4B", "Hewlett Packard Enterprise");
        ouiTable.put("00:1B:78", "Hewlett Packard Enterprise");
        ouiTable.put("00:1C:C4", "Hewlett Packard Enterprise");
        ouiTable.put("00:1E:0B", "Hewlett Packard Enterprise");
        ouiTable.put("00:21:5A", "Hewlett Packard Enterprise");
        ouiTable.put("00:22:64", "Hewlett Packard Enterprise");
        ouiTable.put("00:23:7D", "Hewlett Packard Enterprise");
        ouiTable.put("00:24:81", "Hewlett Packard Enterprise");
        ouiTable.put("00:25:B3", "Hewlett Packard Enterprise");
        ouiTable.put("00:26:55", "Hewlett Packard Enterprise");
        ouiTable.put("10:60:4B", "Hewlett Packard Enterprise");
        ouiTable.put("24:BE:05", "Hewlett Packard Enterprise");
        ouiTable.put("2C:41:38", "Hewlett Packard Enterprise");
        ouiTable.put("30:8D:99", "Hewlett Packard Enterprise");
        ouiTable.put("38:63:BB", "Hewlett Packard Enterprise");
        ouiTable.put("3C:4A:92", "Hewlett Packard Enterprise");
        ouiTable.put("3C:D9:2B", "Hewlett Packard Enterprise");
        ouiTable.put("48:DF:37", "Hewlett Packard Enterprise");
        ouiTable.put("58:20:B1", "Hewlett Packard Enterprise");
        ouiTable.put("64:31:50", "Hewlett Packard Enterprise");
        ouiTable.put("70:10:6F", "Hewlett Packard Enterprise");
        ouiTable.put("78:48:59", "Hewlett Packard Enterprise");
        ouiTable.put("80:C1:6E", "Hewlett Packard Enterprise");
        ouiTable.put("84:34:97", "Hewlett Packard Enterprise");
        ouiTable.put("94:57:A5", "Hewlett Packard Enterprise");
        ouiTable.put("9C:8E:99", "Hewlett Packard Enterprise");
        ouiTable.put("A0:1D:48", "Hewlett Packard Enterprise");
        ouiTable.put("B0:5A:DA", "Hewlett Packard Enterprise");
        ouiTable.put("D4:C9:EF", "Hewlett Packard Enterprise");
        ouiTable.put("E8:F7:24", "Hewlett Packard Enterprise");
        ouiTable.put("EC:B1:D7", "Hewlett Packard Enterprise");

        // ── Lenovo ──────────────────────────────────────────────────
        ouiTable.put("00:06:1B", "Lenovo");
        ouiTable.put("00:09:2D", "Lenovo");
        ouiTable.put("00:1A:6B", "Lenovo");
        ouiTable.put("08:D2:3E", "Lenovo");
        ouiTable.put("28:D2:44", "Lenovo");
        ouiTable.put("3C:6A:A7", "Lenovo");
        ouiTable.put("48:E7:DA", "Lenovo");
        ouiTable.put("50:7B:9D", "Lenovo");
        ouiTable.put("54:E1:AD", "Lenovo");
        ouiTable.put("68:F7:28", "Lenovo");
        ouiTable.put("70:5A:0F", "Lenovo");
        ouiTable.put("74:70:FD", "Lenovo");
        ouiTable.put("7C:7A:91", "Lenovo");
        ouiTable.put("8C:EC:4B", "Lenovo");
        ouiTable.put("98:FA:9B", "Lenovo");
        ouiTable.put("C8:D9:D2", "Lenovo");
        ouiTable.put("E8:E0:B7", "Lenovo");
        ouiTable.put("F0:76:1C", "Lenovo");

        // ── Microsoft ───────────────────────────────────────────────
        ouiTable.put("00:0D:3A", "Microsoft Corporation");
        ouiTable.put("00:12:5A", "Microsoft Corporation");
        ouiTable.put("00:15:5D", "Microsoft Corporation");
        ouiTable.put("00:17:FA", "Microsoft Corporation");
        ouiTable.put("00:1D:D8", "Microsoft Corporation");
        ouiTable.put("00:22:48", "Microsoft Corporation");
        ouiTable.put("00:25:AE", "Microsoft Corporation");
        ouiTable.put("00:50:F2", "Microsoft Corporation");
        ouiTable.put("28:18:78", "Microsoft Corporation");
        ouiTable.put("30:59:B7", "Microsoft Corporation");
        ouiTable.put("38:F2:3E", "Microsoft Corporation");
        ouiTable.put("44:6D:57", "Microsoft Corporation");
        ouiTable.put("50:1A:C5", "Microsoft Corporation");
        ouiTable.put("58:82:A8", "Microsoft Corporation");
        ouiTable.put("60:45:BD", "Microsoft Corporation");
        ouiTable.put("7C:1E:52", "Microsoft Corporation");
        ouiTable.put("7C:ED:8D", "Microsoft Corporation");
        ouiTable.put("98:5F:D3", "Microsoft Corporation");
        ouiTable.put("B4:0E:DE", "Microsoft Corporation");
        ouiTable.put("C8:3F:26", "Microsoft Corporation");
        ouiTable.put("DC:B4:C4", "Microsoft Corporation");

        // ── Raspberry Pi ────────────────────────────────────────────
        ouiTable.put("B8:27:EB", "Raspberry Pi Foundation");
        ouiTable.put("DC:A6:32", "Raspberry Pi Trading Ltd");
        ouiTable.put("E4:5F:01", "Raspberry Pi Trading Ltd");
        ouiTable.put("28:CD:C1", "Raspberry Pi Trading Ltd");
        ouiTable.put("D8:3A:DD", "Raspberry Pi Trading Ltd");

        // ── VMware / Virtualisation ─────────────────────────────────
        ouiTable.put("00:0C:29", "VMware, Inc.");
        ouiTable.put("00:50:56", "VMware, Inc.");
        ouiTable.put("00:05:69", "VMware, Inc.");
        ouiTable.put("00:1C:14", "VMware, Inc.");
        ouiTable.put("08:00:27", "Oracle VirtualBox");
        ouiTable.put("0A:00:27", "Oracle VirtualBox");
        ouiTable.put("52:54:00", "QEMU / KVM");
        ouiTable.put("00:16:3E", "Xen");
        ouiTable.put("00:15:5D", "Microsoft Hyper-V");

        // ── Google / Android ────────────────────────────────────────
        ouiTable.put("00:1A:11", "Google, Inc.");
        ouiTable.put("3C:5A:B4", "Google, Inc.");
        ouiTable.put("54:60:09", "Google, Inc.");
        ouiTable.put("94:EB:2C", "Google, Inc.");
        ouiTable.put("A4:77:33", "Google, Inc.");
        ouiTable.put("F4:F5:D8", "Google, Inc.");
        ouiTable.put("F4:F5:E8", "Google, Inc.");

        // ── Amazon ──────────────────────────────────────────────────
        ouiTable.put("00:FC:8B", "Amazon Technologies");
        ouiTable.put("18:74:2E", "Amazon Technologies");
        ouiTable.put("40:B4:CD", "Amazon Technologies");
        ouiTable.put("44:65:0D", "Amazon Technologies");
        ouiTable.put("50:DC:E7", "Amazon Technologies");
        ouiTable.put("68:37:E9", "Amazon Technologies");
        ouiTable.put("74:C2:46", "Amazon Technologies");
        ouiTable.put("84:D6:D0", "Amazon Technologies");
        ouiTable.put("A0:02:DC", "Amazon Technologies");
        ouiTable.put("AC:63:BE", "Amazon Technologies");
        ouiTable.put("B4:7C:9C", "Amazon Technologies");
        ouiTable.put("F0:27:2D", "Amazon Technologies");
        ouiTable.put("FC:65:DE", "Amazon Technologies");

        // ── IoT / Smart Home ────────────────────────────────────────
        ouiTable.put("B0:CE:18", "Hitron Technologies");
        ouiTable.put("00:04:4B", "NVIDIA Corporation");
        ouiTable.put("48:B0:2D", "NVIDIA Corporation");
        ouiTable.put("E0:B6:F5", "Espressif Inc. (ESP32)");
        ouiTable.put("24:6F:28", "Espressif Inc. (ESP32)");
        ouiTable.put("30:AE:A4", "Espressif Inc. (ESP32)");
        ouiTable.put("3C:61:05", "Espressif Inc. (ESP32)");
        ouiTable.put("58:BF:25", "Espressif Inc. (ESP32)");
        ouiTable.put("5C:CF:7F", "Espressif Inc. (ESP8266)");
        ouiTable.put("60:01:94", "Espressif Inc. (ESP32)");
        ouiTable.put("7C:9E:BD", "Espressif Inc. (ESP32)");
        ouiTable.put("84:0D:8E", "Espressif Inc. (ESP32)");
        ouiTable.put("84:CC:A8", "Espressif Inc. (ESP8266)");
        ouiTable.put("A0:20:A6", "Espressif Inc. (ESP32)");
        ouiTable.put("A4:CF:12", "Espressif Inc. (ESP32)");
        ouiTable.put("AC:67:B2", "Espressif Inc. (ESP32)");
        ouiTable.put("B4:E6:2D", "Espressif Inc. (ESP32)");
        ouiTable.put("CC:50:E3", "Espressif Inc. (ESP8266)");
        ouiTable.put("DC:4F:22", "Espressif Inc. (ESP32)");

        ouiTable.put("00:17:88", "Philips Lighting (Hue)");
        ouiTable.put("EC:B5:FA", "Philips Lighting (Hue)");
        ouiTable.put("00:0E:8F", "Sercomm Corporation");
        ouiTable.put("44:07:0B", "Google Nest / Chromecast");

        ouiTable.put("B0:7F:B9", "Hikvision");
        ouiTable.put("C0:56:E3", "Hikvision");
        ouiTable.put("54:C4:15", "Hikvision");
        ouiTable.put("28:57:BE", "Hikvision");
        ouiTable.put("44:19:B6", "Hikvision");

        ouiTable.put("00:62:6E", "Dahua Technology");
        ouiTable.put("3C:EF:8C", "Dahua Technology");
        ouiTable.put("A0:BD:1D", "Dahua Technology");

        // ── Realtek ─────────────────────────────────────────────────
        ouiTable.put("00:E0:4C", "Realtek Semiconductor");
        ouiTable.put("48:5B:39", "Realtek Semiconductor");
        ouiTable.put("52:54:00", "Realtek (or QEMU/KVM)");

        // ── Qualcomm / Atheros ──────────────────────────────────────
        ouiTable.put("00:03:7F", "Qualcomm Atheros");
        ouiTable.put("00:0E:6D", "Qualcomm Atheros");
        ouiTable.put("00:13:46", "Qualcomm Atheros");
        ouiTable.put("00:15:6D", "Qualcomm Atheros");
        ouiTable.put("00:1B:EB", "Qualcomm Atheros");
        ouiTable.put("00:1C:BF", "Qualcomm Atheros");
        ouiTable.put("00:24:6C", "Qualcomm Atheros");
        ouiTable.put("04:F0:21", "Qualcomm Atheros");
        ouiTable.put("28:EE:52", "Qualcomm Atheros");

        // ── Broadcom ────────────────────────────────────────────────
        ouiTable.put("00:05:B5", "Broadcom");
        ouiTable.put("00:10:18", "Broadcom");
        ouiTable.put("00:90:4C", "Broadcom");
        ouiTable.put("04:F7:E4", "Broadcom");

        // ── Huawei / Honor ──────────────────────────────────────────
        ouiTable.put("00:18:82", "Huawei Technologies");
        ouiTable.put("00:1E:10", "Huawei Technologies");
        ouiTable.put("00:25:9E", "Huawei Technologies");
        ouiTable.put("04:02:1F", "Huawei Technologies");
        ouiTable.put("04:C0:6F", "Huawei Technologies");
        ouiTable.put("08:19:A6", "Huawei Technologies");
        ouiTable.put("0C:96:BF", "Huawei Technologies");
        ouiTable.put("10:44:00", "Huawei Technologies");
        ouiTable.put("14:B9:68", "Huawei Technologies");
        ouiTable.put("20:08:ED", "Huawei Technologies");
        ouiTable.put("20:A6:80", "Huawei Technologies");
        ouiTable.put("24:09:95", "Huawei Technologies");
        ouiTable.put("28:31:52", "Huawei Technologies");
        ouiTable.put("28:6E:D4", "Huawei Technologies");
        ouiTable.put("30:D1:7E", "Huawei Technologies");
        ouiTable.put("34:CD:BE", "Huawei Technologies");
        ouiTable.put("38:F8:89", "Huawei Technologies");
        ouiTable.put("48:46:FB", "Huawei Technologies");
        ouiTable.put("4C:B1:6C", "Huawei Technologies");
        ouiTable.put("50:A7:2B", "Huawei Technologies");
        ouiTable.put("54:A5:1B", "Huawei Technologies");
        ouiTable.put("5C:B4:3E", "Huawei Technologies");
        ouiTable.put("60:DE:44", "Huawei Technologies");
        ouiTable.put("64:16:F0", "Huawei Technologies");
        ouiTable.put("70:72:3C", "Huawei Technologies");
        ouiTable.put("70:8A:09", "Huawei Technologies");
        ouiTable.put("78:F5:57", "Huawei Technologies");
        ouiTable.put("80:B6:86", "Huawei Technologies");
        ouiTable.put("84:BE:52", "Huawei Technologies");
        ouiTable.put("88:28:B3", "Huawei Technologies");
        ouiTable.put("88:53:D4", "Huawei Technologies");
        ouiTable.put("8C:34:FD", "Huawei Technologies");
        ouiTable.put("90:67:1C", "Huawei Technologies");
        ouiTable.put("94:04:9C", "Huawei Technologies");
        ouiTable.put("9C:74:1A", "Huawei Technologies");
        ouiTable.put("A4:BA:76", "Huawei Technologies");
        ouiTable.put("AC:E2:15", "Huawei Technologies");
        ouiTable.put("B4:15:13", "Huawei Technologies");
        ouiTable.put("C0:70:09", "Huawei Technologies");
        ouiTable.put("CC:A2:23", "Huawei Technologies");
        ouiTable.put("D4:6E:5C", "Huawei Technologies");
        ouiTable.put("D8:49:0B", "Huawei Technologies");
        ouiTable.put("E0:24:7F", "Huawei Technologies");
        ouiTable.put("E4:68:A3", "Huawei Technologies");
        ouiTable.put("E8:CD:2D", "Huawei Technologies");
        ouiTable.put("EC:23:3D", "Huawei Technologies");
        ouiTable.put("F4:63:49", "Huawei Technologies");
        ouiTable.put("FC:48:EF", "Huawei Technologies");

        // ── Sony ────────────────────────────────────────────────────
        ouiTable.put("00:04:1F", "Sony Corporation");
        ouiTable.put("00:13:A9", "Sony Corporation");
        ouiTable.put("00:19:C5", "Sony Corporation");
        ouiTable.put("00:1D:BA", "Sony Corporation");
        ouiTable.put("00:24:BE", "Sony Corporation");
        ouiTable.put("28:0D:FC", "Sony Corporation");
        ouiTable.put("78:84:3C", "Sony Corporation");
        ouiTable.put("AC:64:62", "Sony Corporation");
        ouiTable.put("FC:0F:E6", "Sony Corporation");

        // ── Xiaomi ──────────────────────────────────────────────────
        ouiTable.put("00:9E:C8", "Xiaomi Communications");
        ouiTable.put("04:CF:8C", "Xiaomi Communications");
        ouiTable.put("0C:1D:AF", "Xiaomi Communications");
        ouiTable.put("10:2A:B3", "Xiaomi Communications");
        ouiTable.put("14:F6:5A", "Xiaomi Communications");
        ouiTable.put("18:59:36", "Xiaomi Communications");
        ouiTable.put("20:82:C0", "Xiaomi Communications");
        ouiTable.put("28:6C:07", "Xiaomi Communications");
        ouiTable.put("34:80:B3", "Xiaomi Communications");
        ouiTable.put("38:A4:ED", "Xiaomi Communications");
        ouiTable.put("44:23:7C", "Xiaomi Communications");
        ouiTable.put("50:64:2B", "Xiaomi Communications");
        ouiTable.put("58:44:98", "Xiaomi Communications");
        ouiTable.put("64:CC:2E", "Xiaomi Communications");
        ouiTable.put("74:23:44", "Xiaomi Communications");
        ouiTable.put("7C:1D:D9", "Xiaomi Communications");
        ouiTable.put("8C:FE:57", "Xiaomi Communications");
        ouiTable.put("94:E9:79", "Xiaomi Communications");
        ouiTable.put("9C:99:A0", "Xiaomi Communications");
        ouiTable.put("AC:C1:EE", "Xiaomi Communications");
        ouiTable.put("B0:E2:35", "Xiaomi Communications");
        ouiTable.put("D4:61:2E", "Xiaomi Communications");
        ouiTable.put("F0:B4:29", "Xiaomi Communications");
        ouiTable.put("FC:64:BA", "Xiaomi Communications");

        // ── Raspberry Pi ─────────────────────────────────────────────
        ouiTable.put("B8:27:EB", "Raspberry Pi");
        ouiTable.put("DC:A6:32", "Raspberry Pi");
        ouiTable.put("E4:5F:01", "Raspberry Pi");
        ouiTable.put("28:CD:C1", "Raspberry Pi");

        // ── Pentesting / Offensive Hardware ──────────────────────────
        // (MAC prefixes commonly associated with attack tools)
        ouiTable.put("00:13:37", "Hak5 (WiFi Pineapple)");
        ouiTable.put("DE:AD:BE", "Unknown / Hacker");

        // ── Broadcast ───────────────────────────────────────────────
        ouiTable.put("FF:FF:FF", "Broadcast");

        log.info("MAC Vendor OUI table loaded: {} entries", ouiTable.size());
    }

    /**
     * Resolves the vendor/manufacturer name for a given MAC address.
     *
     * @param macAddress a MAC in any common format ({@code AA:BB:CC:DD:EE:FF},
     *                   {@code AA-BB-CC-DD-EE-FF}, or {@code AABBCCDDEEFF})
     * @return the vendor name if the OUI is in the table, otherwise {@code "Unknown Vendor"}
     */
    public String resolve(String macAddress) {
        if (macAddress == null || macAddress.isBlank()) {
            return "Unknown Vendor";
        }

        String oui = normalizeOui(macAddress);
        if (ouiTable.containsKey(oui)) {
            return ouiTable.get(oui);
        }
        if (isRandomizedMac(macAddress)) {
            return "Private / Randomized MAC";
        }
        return "Unknown Vendor";
    }

    /**
     * Checks whether a MAC address is a Locally Administered Address (LAA), which
     * indicates a randomized or private MAC (common on modern iOS, Android, and Windows 11+).
     *
     * <p>The check inspects the second hex character of the first octet. If it is
     * one of {@code 2, 6, A, E} (case-insensitive), the LAA bit (bit 1 of the first octet)
     * is set, meaning the address was not assigned by IEEE but generated locally.</p>
     *
     * @param macAddress a MAC address in any common format
     * @return {@code true} when the MAC is locally administered (randomized/private)
     */
    public boolean isRandomizedMac(String macAddress) {
        if (macAddress == null || macAddress.isBlank()) {
            return false;
        }
        // Strip separators and whitespace
        String clean = macAddress.replaceAll("[^A-Fa-f0-9]", "");
        if (clean.length() < 2) {
            return false;
        }
        // The LAA bit is bit 1 of the first octet = second hex character
        char secondChar = Character.toUpperCase(clean.charAt(1));
        return secondChar == '2' || secondChar == '6' || secondChar == 'A' || secondChar == 'E';
    }

    /**
     * Extracts the OUI (first 3 octets) from a MAC address and normalises it to
     * the format {@code XX:XX:XX} for lookup.
     */
    private String normalizeOui(String macAddress) {
        String clean = macAddress.replaceAll("[^A-Fa-f0-9]", "").toUpperCase();
        if (clean.length() < 6) {
            return "";
        }
        return clean.substring(0, 2) + ":" + clean.substring(2, 4) + ":" + clean.substring(4, 6);
    }
}
