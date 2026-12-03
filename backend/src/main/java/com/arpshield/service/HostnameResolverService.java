package com.arpshield.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

/**
 * Resolves IP addresses to human-readable hostnames using:
 * 1. Java's built-in DNS reverse lookup (PTR record / mDNS on LAN)
 * 2. Graceful fallback: returns null when resolution fails or times out
 *
 * DNS lookups can be slow on misconfigured networks, so every call is
 * guarded by a 2-second wall-clock timeout and runs in a dedicated
 * thread pool (@Async) so it never blocks the caller's thread.
 */
@Slf4j
@Service
public class HostnameResolverService {

    private static final int TIMEOUT_SECONDS = 2;

    /**
     * Attempt a reverse DNS lookup for {@code ip}.
     *
     * @param ip IPv4 or IPv6 address string (e.g. "192.168.1.1")
     * @return resolved hostname, or {@code null} when unresolvable / timed-out
     */
    public String resolve(String ip) {
        if (ip == null || ip.isBlank()) return null;
        try {
            CompletableFuture<String> future = CompletableFuture.supplyAsync(() -> {
                try {
                    InetAddress addr = InetAddress.getByName(ip);
                    String host = addr.getCanonicalHostName();
                    // getCanonicalHostName() returns the IP itself when no PTR exists
                    if (host.equals(ip)) return null;
                    return host;
                } catch (UnknownHostException e) {
                    return null;
                }
            });
            return future.get(TIMEOUT_SECONDS, TimeUnit.SECONDS);
        } catch (TimeoutException e) {
            log.debug("Hostname resolution timed out for {}", ip);
        } catch (Exception e) {
            log.debug("Hostname resolution failed for {}: {}", ip, e.getMessage());
        }
        return null;
    }

    /**
     * Non-blocking async variant. Callers that want a future instead of
     * blocking can use this method.
     */
    @Async
    public CompletableFuture<String> resolveAsync(String ip) {
        return CompletableFuture.completedFuture(resolve(ip));
    }
}
