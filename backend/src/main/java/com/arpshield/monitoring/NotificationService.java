package com.arpshield.monitoring;

import com.arpshield.entity.Notification;
import com.arpshield.entity.NotificationCategory;
import com.arpshield.entity.SecurityAlert;
import com.arpshield.entity.User;
import com.arpshield.repository.NotificationRepository;
import com.arpshield.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional
    public void notifyAlert(SecurityAlert alert, boolean update) {
        String title = (update ? "Alert Updated: " : "Security Alert: ") + alert.getTitle();
        String message = String.format("Severity: %s | Risk Score: %d | Source IP: %s",
                alert.getSeverity(), alert.getRiskScore(), alert.getSourceIp());

        NotificationCategory cat = switch (alert.getSeverity()) {
            case CRITICAL -> NotificationCategory.CRITICAL;
            case HIGH, MEDIUM -> NotificationCategory.WARNING;
            default -> NotificationCategory.INFORMATION;
        };

        List<User> users = userRepository.findAll();
        for (User u : users) {
            Notification n = Notification.builder()
                    .user(u)
                    .title(title)
                    .message(message)
                    .category(cat)
                    .relatedAlertId(alert.getId())
                    .createdAt(Instant.now())
                    .isRead(false)
                    .build();
            notificationRepository.save(n);
        }

        // Push WebSocket notification
        try {
            messagingTemplate.convertAndSend("/topic/alerts", Map.of(
                    "type", "SECURITY_ALERT",
                    "alertId", String.valueOf(alert.getId()),
                    "severity", alert.getSeverity().name(),
                    "alertType", alert.getAlertType().name(),
                    "sourceIp", alert.getSourceIp(),
                    "sourceMac", alert.getSourceMac(),
                    "riskScore", alert.getRiskScore(),
                    "timestamp", alert.getCreatedAt().toString(),
                    "isDemo", alert.isDemo(),
                    "update", update
            ));
        } catch (Exception e) {
            log.debug("WebSocket notifyAlert failed (clients may be disconnected): {}", e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<Notification> getNotificationsForUser(Long userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional
    public void markAsRead(Long id, Long userId) {
        notificationRepository.findById(id).ifPresent(n -> {
            if (n.getUser().getId().equals(userId)) {
                n.setRead(true);
                notificationRepository.save(n);
            }
        });
    }

    @Transactional
    public void markAllAsRead(Long userId) {
        List<Notification> list = notificationRepository.findByUserIdAndIsReadFalseOrderByCreatedAtDesc(userId);
        for (Notification n : list) {
            n.setRead(true);
        }
        notificationRepository.saveAll(list);
    }

    @Transactional
    public void clearNotifications(Long userId) {
        notificationRepository.deleteByUserId(userId);
    }
}
