package com.arpshield.monitoring;

import static org.junit.jupiter.api.Assertions.*;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

/**
 * Guard rail for the project's "defensive only" rule: production code must never use a packet-sending or
 * injection API. If someone adds one, this test fails the build.
 */
class PassiveOnlyTest {
    private static final List<String> FORBIDDEN = List.of(
            "sendPacket(", ".sendPacket", "inject(", "PcapHandle.sendPacket", "RawSocket", "ArpPacket.Builder", "EthernetPacket.Builder");

    @Test
    void noSourceFileUsesAPacketSendingOrCraftingApi() throws IOException {
        Path root = Path.of("src/main/java");
        assertTrue(Files.isDirectory(root), "run from the backend project root");
        try (Stream<Path> files = Files.walk(root)) {
            for (Path p : files.filter(f -> f.toString().endsWith(".java")).toList()) {
                String code = Files.readString(p);
                for (String token : FORBIDDEN) {
                    assertFalse(code.contains(token), p + " contains forbidden offensive API: " + token);
                }
            }
        }
    }
}
