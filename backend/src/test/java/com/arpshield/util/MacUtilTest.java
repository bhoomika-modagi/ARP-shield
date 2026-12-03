package com.arpshield.util;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;

class MacUtilTest {
    @Test
    void normalizesCaseAndSeparators() {
        assertEquals("AA:BB:CC:DD:EE:FF", MacUtil.normalize("aa:bb:cc:dd:ee:ff"));
        assertEquals("AA:BB:CC:DD:EE:FF", MacUtil.normalize(" AA-BB-CC-DD-EE-FF "));
    }

    @Test
    void rejectsMalformedInput() {
        assertNull(MacUtil.normalize(null));
        assertNull(MacUtil.normalize("not-a-mac"));
        assertNull(MacUtil.normalize("AA:BB:CC:DD:EE"));
        assertNull(MacUtil.normalize("GG:BB:CC:DD:EE:FF"));
    }

    @Test
    void unicastSourceRules() {
        assertTrue(MacUtil.isUsableUnicast("AA:BB:CC:11:22:33"));
        assertFalse(MacUtil.isUsableUnicast(MacUtil.BROADCAST));
        assertFalse(MacUtil.isUsableUnicast(MacUtil.ZERO));
        assertFalse(MacUtil.isUsableUnicast("01:00:5E:00:00:01"), "multicast bit set");
        assertFalse(MacUtil.isUsableUnicast(null));
    }
}
