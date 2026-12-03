/**
 * IEEE OUI Vendor Lookup & Locally Administered Address (Randomized MAC) detector.
 */

// Common OUI database for instantaneous client-side resolution
const OUI_MAP: Record<string, string> = {
  // User-specified mappings
  '00:1A:2B': 'Apple Inc.',
  'B8:27:EB': 'Raspberry Pi',
  'DE:AD:BE': 'Unknown / Hacker',
  '00:13:37': 'Hak5 (WiFi Pineapple)',

  // Raspberry Pi Foundation
  'DC:A6:32': 'Raspberry Pi',
  'E4:5F:01': 'Raspberry Pi',
  '28:CD:C1': 'Raspberry Pi',
  'D8:3A:DD': 'Raspberry Pi',

  // Apple Inc.
  '00:03:93': 'Apple Inc.',
  '00:0A:27': 'Apple Inc.',
  '00:17:F2': 'Apple Inc.',
  '00:1B:63': 'Apple Inc.',
  '00:1E:52': 'Apple Inc.',
  '00:23:12': 'Apple Inc.',
  '00:25:4B': 'Apple Inc.',
  '00:26:08': 'Apple Inc.',
  '00:26:BB': 'Apple Inc.',
  '04:0C:CE': 'Apple Inc.',
  '10:9A:DD': 'Apple Inc.',
  '14:7D:DA': 'Apple Inc.',
  '20:A2:E4': 'Apple Inc.',
  '3C:07:54': 'Apple Inc.',
  '40:6C:8F': 'Apple Inc.',
  '44:2A:60': 'Apple Inc.',
  '50:EA:D6': 'Apple Inc.',
  '54:4E:90': 'Apple Inc.',
  '60:03:08': 'Apple Inc.',
  '70:3E:AC': 'Apple Inc.',
  '78:4F:43': 'Apple Inc.',
  '80:49:71': 'Apple Inc.',
  '88:66:5A': 'Apple Inc.',
  'A4:83:E7': 'Apple Inc.',
  'AC:BC:32': 'Apple Inc.',
  'BC:D1:1F': 'Apple Inc.',
  'C8:2A:14': 'Apple Inc.',
  'DC:2B:61': 'Apple Inc.',
  'E0:C9:7A': 'Apple Inc.',
  'F0:18:98': 'Apple Inc.',

  // Cisco Systems
  '00:00:0C': 'Cisco Systems',
  '00:01:42': 'Cisco Systems',
  '00:1A:A1': 'Cisco Systems',
  '00:1B:0D': 'Cisco Systems',
  '00:1E:F7': 'Cisco Systems',
  '00:25:45': 'Cisco Systems',
  '00:26:0B': 'Cisco Systems',
  '58:AC:78': 'Cisco Systems',
  '68:86:A7': 'Cisco Systems',
  'D0:72:DC': 'Cisco Systems',

  // Dell Inc.
  '00:14:22': 'Dell Inc.',
  '00:1A:A0': 'Dell Inc.',
  '14:FE:B5': 'Dell Inc.',
  '18:66:DA': 'Dell Inc.',
  '24:B6:FD': 'Dell Inc.',
  '44:A8:42': 'Dell Inc.',
  '54:BF:64': 'Dell Inc.',
  '74:86:7A': 'Dell Inc.',
  '84:7B:EB': 'Dell Inc.',
  '90:B1:1C': 'Dell Inc.',
  'B8:AC:6F': 'Dell Inc.',
  'D8:50:E6': 'Dell Inc.',
  'E4:54:E8': 'Dell Inc.',
  'F8:DB:88': 'Dell Inc.',

  // VMware, Inc.
  '00:05:69': 'VMware, Inc.',
  '00:0C:29': 'VMware, Inc.',
  '00:1C:14': 'VMware, Inc.',
  '00:50:56': 'VMware, Inc.',

  // Intel Corporation
  '00:1B:21': 'Intel Corporation',
  '00:1E:67': 'Intel Corporation',
  '00:21:6A': 'Intel Corporation',
  '00:24:D7': 'Intel Corporation',
  'A4:4C:C8': 'Intel Corporation',
  'F8:63:3F': 'Intel Corporation',

  // Samsung Electronics
  '00:12:47': 'Samsung Electronics',
  '00:16:32': 'Samsung Electronics',
  '00:1A:8A': 'Samsung Electronics',
  '18:3B:D2': 'Samsung Electronics',
  '50:85:69': 'Samsung Electronics',
  '94:65:2D': 'Samsung Electronics',
  'BC:72:B9': 'Samsung Electronics',

  // Hewlett Packard Enterprise / HP
  '00:01:E6': 'HP Inc.',
  '00:08:02': 'HP Inc.',
  '3C:D9:2B': 'HP Inc.',
  '70:5A:B6': 'HP Inc.',
  '80:C1:6E': 'HP Inc.',

  // Ubiquiti Inc.
  'FC:FB:FB': 'Ubiquiti Inc.',
  '24:5A:4C': 'Ubiquiti Inc.',
  '68:D7:9A': 'Ubiquiti Inc.',
  '78:8A:20': 'Ubiquiti Inc.',
  '80:2A:A8': 'Ubiquiti Inc.',

  // TP-Link
  '00:0A:EB': 'TP-Link Technologies',
  '14:CF:92': 'TP-Link Technologies',
  '50:C7:BF': 'TP-Link Technologies',
  'C0:06:C3': 'TP-Link Technologies',

  // Google
  '00:1A:11': 'Google LLC',
  '3C:5A:37': 'Google LLC',
  '44:07:0B': 'Google LLC',
  '54:60:09': 'Google LLC',
  'F4:F5:D8': 'Google LLC',

  // Espressif (IoT ESP8266/ESP32)
  '24:6F:28': 'Espressif Inc.',
  '30:AE:A4': 'Espressif Inc.',
  '5C:CF:7F': 'Espressif Inc.',
  'E0:B6:F5': 'Espressif Inc.',

  // Realtek
  '00:E0:4C': 'Realtek Semiconductor',
  '48:5B:39': 'Realtek Semiconductor',
  '52:54:00': 'Realtek (QEMU/KVM)',

  // Broadcast
  'FF:FF:FF': 'Broadcast',
};

/**
 * Checks whether a MAC address is a Locally Administered Address (LAA),
 * which indicates a randomized or private MAC address (e.g. iOS Private Wi-Fi,
 * Android MAC Randomization, Windows 11 Random Hardware Addresses).
 *
 * The check inspects the 2nd hex digit of the first octet.
 * If it is 2, 6, A, or E (case-insensitive), the LAA bit is set.
 */
export function isRandomizedMac(mac: string | null | undefined): boolean {
  if (!mac) return false;
  const clean = mac.replace(/[^A-Fa-f0-9]/g, '');
  if (clean.length < 2) return false;
  const secondChar = clean.charAt(1).toUpperCase();
  return secondChar === '2' || secondChar === '6' || secondChar === 'A' || secondChar === 'E';
}

/**
 * Normalizes a MAC address prefix to the XX:XX:XX format for OUI lookup.
 */
export function getOuiPrefix(mac: string | null | undefined): string {
  if (!mac) return '';
  const clean = mac.replace(/[^A-Fa-f0-9]/g, '').toUpperCase();
  if (clean.length < 6) return '';
  return `${clean.substring(0, 2)}:${clean.substring(2, 4)}:${clean.substring(4, 6)}`;
}

/**
 * Resolves the hardware vendor name for a given MAC address.
 * If the MAC is randomized/private and has no explicit vendor override,
 * it returns 'Private / Randomized MAC'.
 */
export function resolveMacVendor(mac: string | null | undefined, fallback?: string | null): string {
  if (!mac) return fallback || 'Unknown Vendor';

  const oui = getOuiPrefix(mac);
  if (OUI_MAP[oui]) {
    return OUI_MAP[oui];
  }

  if (isRandomizedMac(mac)) {
    return 'Private / Randomized MAC';
  }

  if (fallback && fallback.trim() !== '' && fallback !== 'Unknown' && fallback !== 'Unknown Vendor' && fallback !== '—') {
    return fallback;
  }

  return 'Unknown Vendor';
}
