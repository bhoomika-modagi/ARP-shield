package com.arpshield.integration;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.arpshield.entity.*;
import com.arpshield.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * End-to-end behaviour of authentication, role enforcement, auditing and the response envelope, against a real
 * MySQL schema. Each test uses its own client IP so the in-memory login rate limiter does not leak between tests.
 */
@SpringBootTest(properties = {"DB_PASSWORD=unused-in-tests", "JWT_SECRET=integration-test-secret-that-is-at-least-32-chars-long", "app.monitoring.demo-enabled=true"})
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class ApiSecurityIntegrationTest extends MySqlIntegrationTestBase {
    private static final String PASSWORD = "Str0ngPassw0rd!";
    private static final AtomicInteger NEXT_IP = new AtomicInteger(1);

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired UserRepository users;
    @Autowired DeviceRepository devices;
    @Autowired SecurityAlertRepository alerts;
    @Autowired PasswordEncoder encoder;
    @Autowired JdbcTemplate jdbc;

    private RequestPostProcessor fromIp;

    @BeforeEach
    void cleanDatabase() {
        for (String t : new String[]{"notifications", "reports", "alert_timeline_entries", "alert_evidence", "security_alerts",
                "arp_events", "ip_mac_mappings", "devices", "audit_logs", "users"}) {
            jdbc.execute("delete from " + t);
        }
        String ip = "10.9.0." + NEXT_IP.getAndIncrement();
        fromIp = request -> { request.setRemoteAddr(ip); return request; };
        user("admin@t.local", Role.ADMIN);
        user("analyst@t.local", Role.ANALYST);
        user("viewer@t.local", Role.VIEWER);
    }

    private User user(String email, Role role) {
        User u = new User();
        u.setName(role.name() + " user");
        u.setEmail(email);
        u.setPasswordHash(encoder.encode(PASSWORD));
        u.setRole(role);
        return users.save(u);
    }

    private String login(String email, String password) throws Exception {
        String body = json.writeValueAsString(Map.of("email", email, "password", password));
        String res = mvc.perform(post("/api/auth/login").with(fromIp).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return json.readTree(res).path("data").path("token").asText();
    }

    private SecurityAlert newAlert() {
        Device d = new Device();
        d.setIpAddress("192.168.1.1");
        d.setMacAddress("AA:00:00:00:00:01");
        d.setHostname("gw");
        devices.save(d);
        SecurityAlert a = new SecurityAlert();
        a.setAlertType(AlertType.GATEWAY_MAC_CHANGED);
        a.setSeverity(Severity.CRITICAL);
        a.setRiskScore(88);
        a.setTitle("Possible Gateway MAC Change");
        a.setSourceIp("192.168.1.1");
        a.setSourceMac("BB:00:00:00:00:02");
        a.setObservedMac("BB:00:00:00:00:02");
        a.setDetectionRule("RULE_2_GATEWAY_MAC_CHANGE");
        a.setDevice(d);
        return alerts.save(a);
    }

    private int auditCount(String action) {
        Integer n = jdbc.queryForObject("select count(*) from audit_logs where action = ?", Integer.class, action);
        return n == null ? 0 : n;
    }

    // ------------------------------------------------------------------ authentication

    @Test
    void loginReturnsATokenAndTheUserWithoutAnyPasswordData() throws Exception {
        String body = json.writeValueAsString(Map.of("email", "admin@t.local", "password", PASSWORD));
        mvc.perform(post("/api/auth/login").with(fromIp).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.token").isNotEmpty())
                .andExpect(jsonPath("$.data.user.role").value("ADMIN"))
                .andExpect(content().string(org.hamcrest.Matchers.not(containsString("passwordHash"))));
        assertEquals(1, auditCount("USER_LOGIN"));
    }

    @Test
    void wrongPasswordGivesAGenericErrorAndIsAudited() throws Exception {
        String body = json.writeValueAsString(Map.of("email", "admin@t.local", "password", "nope"));
        mvc.perform(post("/api/auth/login").with(fromIp).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("INVALID_CREDENTIALS"));
        assertEquals(1, auditCount("LOGIN_FAILED"));
    }

    @Test
    void unknownEmailIsIndistinguishableFromAWrongPassword() throws Exception {
        String body = json.writeValueAsString(Map.of("email", "ghost@t.local", "password", "nope"));
        mvc.perform(post("/api/auth/login").with(fromIp).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.message").value("Invalid email or password."));
    }

    @Test
    void repeatedFailuresAreRateLimited() throws Exception {
        String body = json.writeValueAsString(Map.of("email", "viewer@t.local", "password", "nope"));
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/auth/login").with(fromIp).contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isUnauthorized());
        }
        mvc.perform(post("/api/auth/login").with(fromIp).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error.code").value("TOO_MANY_ATTEMPTS"));
    }

    @Test
    void protectedEndpointsRejectMissingAndForgedTokensWithTheJsonEnvelope() throws Exception {
        mvc.perform(get("/api/alerts").with(fromIp)).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));
        mvc.perform(get("/api/alerts").with(fromIp).header("Authorization", "Bearer not.a.jwt")).andExpect(status().isUnauthorized());
    }

    @Test
    void disablingAUserInvalidatesTheirExistingTokenImmediately() throws Exception {
        String analyst = login("analyst@t.local", PASSWORD);
        mvc.perform(get("/api/alerts").with(fromIp).header("Authorization", "Bearer " + analyst)).andExpect(status().isOk());

        User u = users.findByEmailIgnoreCase("analyst@t.local").orElseThrow();
        u.setEnabled(false);
        users.save(u);

        mvc.perform(get("/api/alerts").with(fromIp).header("Authorization", "Bearer " + analyst)).andExpect(status().isUnauthorized());
    }

    // ------------------------------------------------------------------ role enforcement + workflow

    @Test
    void viewerCanReadAlertsButNotChangeThem() throws Exception {
        SecurityAlert a = newAlert();
        String viewer = login("viewer@t.local", PASSWORD);
        mvc.perform(get("/api/alerts/" + a.getId()).with(fromIp).header("Authorization", "Bearer " + viewer)).andExpect(status().isOk());
        mvc.perform(patch("/api/alerts/" + a.getId() + "/acknowledge").with(fromIp).header("Authorization", "Bearer " + viewer))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error.code").value("FORBIDDEN"));
    }

    @Test
    void analystAcknowledgesAnAlertAndTheActionIsAuditedWithATimelineEntry() throws Exception {
        SecurityAlert a = newAlert();
        String analyst = login("analyst@t.local", PASSWORD);

        mvc.perform(patch("/api/alerts/" + a.getId() + "/acknowledge").with(fromIp).header("Authorization", "Bearer " + analyst))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ACKNOWLEDGED"))
                .andExpect(jsonPath("$.data.timeline[0].actor").value("analyst@t.local"));

        assertEquals(1, auditCount("ALERT_ACKNOWLEDGED"));
    }

    @Test
    void invalidStatusTransitionsAreRejectedWithConflictAndNotAudited() throws Exception {
        SecurityAlert a = newAlert();
        String analyst = login("analyst@t.local", PASSWORD);
        mvc.perform(patch("/api/alerts/" + a.getId() + "/resolve").with(fromIp).header("Authorization", "Bearer " + analyst))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error.code").value("INVALID_STATUS_TRANSITION"));
        assertEquals(0, auditCount("ALERT_RESOLVED"));
    }

    @Test
    void userAdministrationIsAdminOnlyAndAnAdminCannotDisableThemselves() throws Exception {
        String analyst = login("analyst@t.local", PASSWORD);
        mvc.perform(get("/api/admin/users").with(fromIp).header("Authorization", "Bearer " + analyst)).andExpect(status().isForbidden());

        String admin = login("admin@t.local", PASSWORD);
        mvc.perform(get("/api/admin/users").with(fromIp).header("Authorization", "Bearer " + admin)).andExpect(status().isOk());

        Long adminId = users.findByEmailIgnoreCase("admin@t.local").orElseThrow().getId();
        mvc.perform(patch("/api/admin/users/" + adminId).with(fromIp).header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"enabled\":false}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error.code").value("CANNOT_MODIFY_SELF"));
    }

    @Test
    void auditLogsAreVisibleToAdministratorsOnly() throws Exception {
        String analyst = login("analyst@t.local", PASSWORD);
        mvc.perform(get("/api/audit-logs").with(fromIp).header("Authorization", "Bearer " + analyst)).andExpect(status().isForbidden());
        String admin = login("admin@t.local", PASSWORD);
        mvc.perform(get("/api/audit-logs").with(fromIp).header("Authorization", "Bearer " + admin))
                .andExpect(status().isOk()).andExpect(header().exists("X-Total-Count"));
    }

    // ------------------------------------------------------------------ reports + settings

    @Test
    void auditReportIsAdminOnlyAndCsvExportNeutralisesSpreadsheetFormulas() throws Exception {
        Device evil = new Device();
        evil.setIpAddress("192.168.1.99");
        evil.setMacAddress("AA:00:00:00:00:99");
        evil.setHostname("=HYPERLINK(\"http://evil.example\")"); // attacker-controlled hostname
        devices.save(evil);

        String analyst = login("analyst@t.local", PASSWORD);
        mvc.perform(post("/api/reports/export").with(fromIp).header("Authorization", "Bearer " + analyst)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"type\":\"AUDIT_REPORT\",\"timeRange\":\"7D\"}"))
                .andExpect(status().isForbidden());

        mvc.perform(post("/api/reports/export").with(fromIp).header("Authorization", "Bearer " + analyst)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"type\":\"DEVICE_REPORT\",\"timeRange\":\"7D\"}"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("attachment")))
                .andExpect(content().string(containsString("'=HYPERLINK")));
    }

    @Test
    void reportSnapshotsAreComputedFromRealData() throws Exception {
        newAlert();
        String analyst = login("analyst@t.local", PASSWORD);
        String res = mvc.perform(post("/api/reports/generate").with(fromIp).header("Authorization", "Bearer " + analyst)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"timeRange\":\"7D\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        JsonNode data = json.readTree(res).path("data");
        assertEquals(1, data.path("activeThreatsCount").asInt());
        assertTrue(data.path("securityScore").asInt() < 100, "an open critical alert must lower the score");
        assertTrue(data.path("topRisks").get(0).asText().contains("Possible Gateway MAC Change"));
    }

    @Test
    void settingsAreAdminEditableValidatedAndAudited() throws Exception {
        String analyst = login("analyst@t.local", PASSWORD);
        mvc.perform(put("/api/settings").with(fromIp).header("Authorization", "Bearer " + analyst)
                .contentType(MediaType.APPLICATION_JSON).content("{\"arpFrequencyThresholdPerMin\":50}")).andExpect(status().isForbidden());

        String admin = login("admin@t.local", PASSWORD);
        mvc.perform(put("/api/settings").with(fromIp).header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"arpFrequencyThresholdPerMin\":50}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.arpFrequencyThresholdPerMin").value(50));
        assertEquals(1, auditCount("SETTINGS_CHANGED"));

        mvc.perform(put("/api/settings").with(fromIp).header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"mediumMin\":80,\"highMin\":60}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"));
    }

    @Test
    void passwordChangeNeedsTheCurrentPassword() throws Exception {
        String viewer = login("viewer@t.local", PASSWORD);
        mvc.perform(post("/api/auth/change-password").with(fromIp).header("Authorization", "Bearer " + viewer)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"currentPassword\":\"wrong\",\"newPassword\":\"AnotherStr0ng!\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("INVALID_CURRENT_PASSWORD"));
        assertEquals(1, auditCount("PASSWORD_CHANGE_FAILED"));

        mvc.perform(post("/api/auth/change-password").with(fromIp).header("Authorization", "Bearer " + viewer)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"currentPassword\":\"" + PASSWORD + "\",\"newPassword\":\"AnotherStr0ng!\"}"))
                .andExpect(status().isOk());
        login("viewer@t.local", "AnotherStr0ng!"); // the new password works
    }

    // ------------------------------------------------------------------ misc hardening

    @Test
    void errorsNeverLeakStackTracesAndValidationIsFriendly() throws Exception {
        mvc.perform(post("/api/auth/login").with(fromIp).contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"not-an-email\",\"password\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"))
                .andExpect(content().string(org.hamcrest.Matchers.not(containsString("Exception"))));
        mvc.perform(post("/api/auth/login").with(fromIp).contentType(MediaType.APPLICATION_JSON).content("{broken"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("MALFORMED_REQUEST"));
    }

    @Test
    void healthEndpointIsPublicAndCarriesSecurityHeaders() throws Exception {
        mvc.perform(get("/actuator/health").with(fromIp))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));
    }

    @Test
    void demoEventsAreLabelledAndNeverMixedWithRealDetections() throws Exception {
        String analyst = login("analyst@t.local", PASSWORD);
        mvc.perform(post("/api/monitoring/demo-event").with(fromIp).header("Authorization", "Bearer " + analyst))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.isDemo").value(true))
                .andExpect(jsonPath("$.data.title").value(containsString("DEMO EVENT")));
    }
}
