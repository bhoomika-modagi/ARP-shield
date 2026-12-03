package com.arpshield.controller;

import com.arpshield.dto.ApiResponse;
import com.arpshield.service.AuditService;
import com.arpshield.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final AuditService auditService;

    @Data
    public static class LoginRequest {
        private String email;
        private String password;
    }

    @Data
    public static class ChangePasswordRequest {
        private String currentPassword;
        private String newPassword;
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<Map<String, Object>>> login(@RequestBody LoginRequest req, HttpServletRequest request) {
        String clientIp = request.getRemoteAddr() != null ? request.getRemoteAddr() : "127.0.0.1";
        Map<String, Object> data = authService.login(req.getEmail(), req.getPassword(), clientIp);
        return ResponseEntity.ok(ApiResponse.ok(data));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<Map<String, Object>>> me(Authentication auth) {
        Map<String, Object> profile = authService.getProfile(auth.getName());
        return ResponseEntity.ok(ApiResponse.ok(profile));
    }

    @PostMapping("/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(@RequestBody ChangePasswordRequest req,
                                                           Authentication auth,
                                                           HttpServletRequest request) {
        String clientIp = request.getRemoteAddr() != null ? request.getRemoteAddr() : "127.0.0.1";
        authService.changePassword(auth.getName(), req.getCurrentPassword(), req.getNewPassword(), clientIp);
        return ResponseEntity.ok(ApiResponse.ok(null, "Password changed successfully."));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(Authentication auth, HttpServletRequest request) {
        String clientIp = request.getRemoteAddr() != null ? request.getRemoteAddr() : "127.0.0.1";
        auditService.record(auth != null ? auth.getName() : "ANONYMOUS", "USER_LOGOUT", "Auth", clientIp, "User logged out");
        return ResponseEntity.ok(ApiResponse.ok(null, "Logged out successfully."));
    }
}
