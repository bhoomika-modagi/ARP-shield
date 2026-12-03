package com.arpshield.security;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class RateLimitingService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final long WINDOW_SECONDS = 15 * 60; // 15 minutes

    private record AttemptRecord(int count, Instant lastAttempt) {}

    private final Map<String, AttemptRecord> ipAttempts = new ConcurrentHashMap<>();
    private final Map<String, AttemptRecord> emailAttempts = new ConcurrentHashMap<>();

    public boolean isRateLimited(String ip, String email) {
        Instant now = Instant.now();
        if (ip != null && isLimited(ipAttempts.get(ip), now)) return true;
        if (email != null && isLimited(emailAttempts.get(email.toLowerCase()), now)) return true;
        return false;
    }

    public void recordFailedAttempt(String ip, String email) {
        Instant now = Instant.now();
        if (ip != null) {
            ipAttempts.compute(ip, (k, v) -> updateAttempt(v, now));
        }
        if (email != null) {
            emailAttempts.compute(email.toLowerCase(), (k, v) -> updateAttempt(v, now));
        }
    }

    public void resetAttempts(String ip, String email) {
        if (ip != null) ipAttempts.remove(ip);
        if (email != null) emailAttempts.remove(email.toLowerCase());
    }

    private boolean isLimited(AttemptRecord record, Instant now) {
        if (record == null) return false;
        if (record.lastAttempt().plusSeconds(WINDOW_SECONDS).isBefore(now)) {
            return false;
        }
        return record.count() >= MAX_FAILED_ATTEMPTS;
    }

    private AttemptRecord updateAttempt(AttemptRecord current, Instant now) {
        if (current == null || current.lastAttempt().plusSeconds(WINDOW_SECONDS).isBefore(now)) {
            return new AttemptRecord(1, now);
        }
        return new AttemptRecord(current.count() + 1, now);
    }
}
