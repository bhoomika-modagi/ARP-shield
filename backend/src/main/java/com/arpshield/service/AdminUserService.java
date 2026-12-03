package com.arpshield.service;

import com.arpshield.entity.Role;
import com.arpshield.entity.User;
import com.arpshield.exception.ApiException;
import com.arpshield.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AdminUserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public List<User> listUsers() {
        return userRepository.findAll();
    }

    @Transactional
    public User createUser(String name, String email, String password, Role role) {
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_EXISTS", "User with email " + email + " already exists.");
        }
        User user = User.builder()
                .name(name)
                .email(email)
                .passwordHash(passwordEncoder.encode(password))
                .role(role != null ? role : Role.VIEWER)
                .enabled(true)
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();
        User saved = userRepository.save(user);
        auditService.record("USER_CREATED", "User " + saved.getId(), "User created: " + email);
        return saved;
    }

    @Transactional
    public User updateUser(Long id, Map<String, Object> updates, String callerEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User " + id + " not found."));

        if (user.getEmail().equalsIgnoreCase(callerEmail)) {
            if (updates.containsKey("enabled") && Boolean.FALSE.equals(updates.get("enabled"))) {
                throw new ApiException(HttpStatus.FORBIDDEN, "CANNOT_MODIFY_SELF", "Administrators cannot disable their own account.");
            }
        }

        if (updates.containsKey("name")) user.setName((String) updates.get("name"));
        if (updates.containsKey("role")) user.setRole(Role.valueOf((String) updates.get("role")));
        if (updates.containsKey("enabled")) user.setEnabled((Boolean) updates.get("enabled"));

        User saved = userRepository.save(user);
        auditService.record("USER_UPDATED", "User " + id, "User details updated for: " + user.getEmail());
        return saved;
    }

    @Transactional
    public void deleteUser(Long id, String callerEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User " + id + " not found."));

        if (user.getEmail().equalsIgnoreCase(callerEmail)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "CANNOT_MODIFY_SELF", "Administrators cannot delete their own account.");
        }

        if (user.getRole() == Role.ADMIN && userRepository.countByRole(Role.ADMIN) <= 1) {
            throw new ApiException(HttpStatus.CONFLICT, "LAST_ADMIN", "Cannot delete the last administrator.");
        }

        userRepository.delete(user);
        auditService.record("USER_DELETED", "User " + id, "User deleted: " + user.getEmail());
    }

    @Transactional
    public void resetPassword(Long id, String newPassword) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User " + id + " not found."));
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        auditService.record("PASSWORD_RESET", "User " + id, "Password reset by admin");
    }
}
