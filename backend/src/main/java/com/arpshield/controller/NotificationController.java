package com.arpshield.controller;

import com.arpshield.dto.ApiResponse;
import com.arpshield.entity.Notification;
import com.arpshield.entity.User;
import com.arpshield.monitoring.NotificationService;
import com.arpshield.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;
    private final UserRepository userRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<Notification>>> listNotifications(Authentication auth) {
        Long userId = getUserId(auth);
        return ResponseEntity.ok(ApiResponse.ok(notificationService.getNotificationsForUser(userId)));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<ApiResponse<Void>> markAsRead(@PathVariable Long id, Authentication auth) {
        Long userId = getUserId(auth);
        notificationService.markAsRead(id, userId);
        return ResponseEntity.ok(ApiResponse.ok(null, "Marked as read."));
    }

    @PostMapping("/read-all")
    public ResponseEntity<ApiResponse<Void>> markAllAsRead(Authentication auth) {
        Long userId = getUserId(auth);
        notificationService.markAllAsRead(userId);
        return ResponseEntity.ok(ApiResponse.ok(null, "All marked as read."));
    }

    @DeleteMapping
    public ResponseEntity<ApiResponse<Void>> clearNotifications(Authentication auth) {
        Long userId = getUserId(auth);
        notificationService.clearNotifications(userId);
        return ResponseEntity.ok(ApiResponse.ok(null, "Notifications cleared."));
    }

    private Long getUserId(Authentication auth) {
        return userRepository.findByEmailIgnoreCase(auth.getName())
                .map(User::getId)
                .orElse(1L);
    }
}
