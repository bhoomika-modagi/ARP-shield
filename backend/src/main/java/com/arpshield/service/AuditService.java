package com.arpshield.service;

import com.arpshield.entity.AuditLog;
import com.arpshield.repository.AuditLogRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.Instant;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    @Transactional
    public void record(String action, String resource, String details) {
        String username = "SYSTEM";
        String ip = "127.0.0.1";

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getName())) {
            username = auth.getName();
        }

        try {
            ServletRequestAttributes attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attrs != null) {
                HttpServletRequest req = attrs.getRequest();
                if (req.getRemoteAddr() != null) {
                    ip = req.getRemoteAddr();
                }
            }
        } catch (Exception ignored) {}

        record(username, action, resource, ip, details);
    }

    @Transactional
    public void record(String username, String action, String resource, String ip, String details) {
        AuditLog logEntry = AuditLog.builder()
                .occurredAt(Instant.now())
                .username(username != null ? username : "SYSTEM")
                .action(action)
                .resource(resource)
                .ipAddress(ip != null ? ip : "127.0.0.1")
                .details(details)
                .build();
        auditLogRepository.save(logEntry);
    }

    @Transactional(readOnly = true)
    public Page<AuditLog> listLogs(String action, String q, Pageable pageable) {
        return auditLogRepository.searchAuditLogs(action, q, pageable);
    }
}
