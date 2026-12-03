package com.arpshield.service;

import com.arpshield.dto.ApiResponse;
import com.arpshield.entity.User;
import com.arpshield.exception.ApiException;
import com.arpshield.repository.UserRepository;
import com.arpshield.security.JwtTokenProvider;
import com.arpshield.security.RateLimitingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final RateLimitingService rateLimiter;
    private final AuditService auditService;

    @Transactional
    public Map<String, Object> login(String email, String password, String clientIp) {
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Email and password are required.");
        }

        if (rateLimiter.isRateLimited(clientIp, email)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_ATTEMPTS",
                    "Too many failed login attempts. Please wait 15 minutes before trying again.");
        }

        User user = userRepository.findByEmailIgnoreCase(email).orElse(null);

        if (user == null || !passwordEncoder.matches(password, user.getPasswordHash()) || !user.isEnabled()) {
            rateLimiter.recordFailedAttempt(clientIp, email);
            auditService.record(email, "LOGIN_FAILED", "Auth", clientIp, "Invalid credentials provided");
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password.");
        }

        rateLimiter.resetAttempts(clientIp, email);
        user.setLastLogin(Instant.now());
        userRepository.save(user);

        String token = tokenProvider.generateToken(user);
        auditService.record(user.getEmail(), "USER_LOGIN", "Auth", clientIp, "Successful login");

        Map<String, Object> userMap = Map.of(
                "id", String.valueOf(user.getId()),
                "name", user.getName(),
                "email", user.getEmail(),
                "role", user.getRole().name(),
                "lastLogin", user.getLastLogin() != null ? user.getLastLogin().toString() : "",
                "mfaEnabled", false
        );

        return Map.of(
                "token", token,
                "user", userMap
        );
    }

    @Transactional
    public void changePassword(String email, String currentPassword, String newPassword, String clientIp) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "User not found."));

        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            auditService.record(email, "PASSWORD_CHANGE_FAILED", "User", clientIp, "Incorrect current password");
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CURRENT_PASSWORD", "Current password does not match.");
        }

        if (newPassword == null || newPassword.length() < 6) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "New password must be at least 6 characters.");
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        auditService.record(email, "PASSWORD_CHANGED", "User", clientIp, "Password successfully updated");
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getProfile(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "User not found."));

        return Map.of(
                "id", String.valueOf(user.getId()),
                "name", user.getName(),
                "email", user.getEmail(),
                "role", user.getRole().name(),
                "lastLogin", user.getLastLogin() != null ? user.getLastLogin().toString() : "",
                "mfaEnabled", false
        );
    }
}
