package com.arpshield.util;

import java.util.regex.Pattern;

public final class MacUtil {
    public static final String BROADCAST = "FF:FF:FF:FF:FF:FF";
    public static final String ZERO = "00:00:00:00:00:00";

    private static final Pattern MAC_PATTERN = Pattern.compile("^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$");

    private MacUtil() {}

    public static String normalize(String mac) {
        if (mac == null) return null;
        String trimmed = mac.trim();
        if (!MAC_PATTERN.matcher(trimmed).matches()) {
            return null;
        }
        return trimmed.replace("-", ":").toUpperCase();
    }

    public static boolean isUsableUnicast(String mac) {
        String normalized = normalize(mac);
        if (normalized == null) return false;
        if (BROADCAST.equalsIgnoreCase(normalized) || ZERO.equals(normalized)) return false;

        String firstByteStr = normalized.substring(0, 2);
        try {
            int firstByte = Integer.parseInt(firstByteStr, 16);
            // In Ethernet MAC addresses, if least significant bit of first octet is 1, it is multicast
            if ((firstByte & 0x01) == 1) {
                return false;
            }
        } catch (NumberFormatException e) {
            return false;
        }
        return true;
    }
}
