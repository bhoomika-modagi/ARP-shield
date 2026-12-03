package com.arpshield.controller;

import com.arpshield.dto.ApiResponse;
import com.arpshield.entity.Role;
import com.arpshield.entity.User;
import com.arpshield.service.AdminUserService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminUserController {

    private final AdminUserService adminUserService;

    @Data
    public static class CreateUserRequest {
        private String name;
        private String email;
        private String password;
        private Role role;
    }

    @Data
    public static class ResetPasswordRequest {
        private String newPassword;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<User>>> listUsers() {
        return ResponseEntity.ok(ApiResponse.ok(adminUserService.listUsers()));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<User>> createUser(@RequestBody CreateUserRequest req) {
        User user = adminUserService.createUser(req.getName(), req.getEmail(), req.getPassword(), req.getRole());
        return ResponseEntity.ok(ApiResponse.ok(user));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<ApiResponse<User>> updateUser(
            @PathVariable Long id,
            @RequestBody Map<String, Object> updates,
            Authentication auth) {
        User updated = adminUserService.updateUser(id, updates, auth.getName());
        return ResponseEntity.ok(ApiResponse.ok(updated));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteUser(@PathVariable Long id, Authentication auth) {
        adminUserService.deleteUser(id, auth.getName());
        return ResponseEntity.ok(ApiResponse.ok(null, "User deleted successfully."));
    }

    @PostMapping("/{id}/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(
            @PathVariable Long id,
            @RequestBody ResetPasswordRequest req) {
        adminUserService.resetPassword(id, req.getNewPassword());
        return ResponseEntity.ok(ApiResponse.ok(null, "Password reset successfully."));
    }
}
