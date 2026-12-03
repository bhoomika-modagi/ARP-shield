package com.arpshield;

import com.arpshield.entity.Role;
import com.arpshield.entity.User;
import com.arpshield.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
@Profile("dev")
@RequiredArgsConstructor
@Slf4j
public class DevDataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        log.info("Seeding development users...");
        createUserIfNotExists("admin@arpshield.local", "Admin User", "Admin@123", Role.ADMIN);
        createUserIfNotExists("analyst@arpshield.local", "Security Analyst", "Analyst@123", Role.ANALYST);
        createUserIfNotExists("viewer@arpshield.local", "Security Viewer", "Viewer@123", Role.VIEWER);
    }

    private void createUserIfNotExists(String email, String name, String password, Role role) {
        if (!userRepository.existsByEmailIgnoreCase(email)) {
            User u = User.builder()
                    .email(email)
                    .name(name)
                    .passwordHash(passwordEncoder.encode(password))
                    .role(role)
                    .enabled(true)
                    .createdAt(Instant.now())
                    .updatedAt(Instant.now())
                    .build();
            userRepository.save(u);
            log.info("Created dev account: {} ({})", email, role);
        }
    }
}
