package com.arpshield.service;

import com.arpshield.entity.SystemSetting;
import com.arpshield.exception.ApiException;
import com.arpshield.repository.SystemSettingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class SettingsService {

    private final SystemSettingRepository settingRepository;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public Map<String, Object> getSettings() {
        Map<String, Object> map = new HashMap<>();
        map.put("analysisEnabled", getBool("detection.analysis_enabled", true));
        map.put("unknownDeviceDetection", getBool("detection.unknown_device_enabled", true));
        map.put("gatewayMonitoring", getBool("detection.gateway_monitoring_enabled", true));
        map.put("arpFrequencyThresholdPerMin", getInt("detection.arp_frequency_threshold_per_min", 30));
        map.put("arpFrequencyPinnedByEnvironment", false);
        map.put("rapidChangeWindowSeconds", getInt("detection.rapid_change_window_seconds", 300));
        map.put("rapidChangeMinChanges", getInt("detection.rapid_change_min_changes", 3));
        map.put("duplicateWindowSeconds", getInt("detection.duplicate_window_seconds", 120));
        map.put("correlationWindowMinutes", getInt("detection.correlation_window_minutes", 10));
        map.put("dedupWindowMinutes", getInt("alert.dedup_window_minutes", 15));
        map.put("updateIntervalSeconds", getInt("alert.update_interval_seconds", 30));

        int med = getInt("risk.severity.medium_min", 25);
        int high = getInt("risk.severity.high_min", 50);
        int crit = getInt("risk.severity.critical_min", 75);

        map.put("mediumMin", med);
        map.put("highMin", high);
        map.put("criticalMin", crit);

        map.put("weights", Map.of(
                "ipMacChange", getInt("risk.weight.ip_mac_change", 25),
                "gatewayMacChange", getInt("risk.weight.gateway_mac_change", 40),
                "unknownDevice", getInt("risk.weight.unknown_device", 15),
                "arpFrequency", getInt("risk.weight.arp_frequency", 20),
                "repeatedMapping", getInt("risk.weight.repeated_mapping", 20),
                "duplicateIp", getInt("risk.weight.duplicate_ip", 20),
                "multipleIndicators", getInt("risk.weight.multiple_indicators", 30)
        ));

        map.put("gatewayIp", "192.168.1.1");
        map.put("configuredInterface", "eth0");
        map.put("monitoringActive", false);

        return map;
    }

    @Transactional
    public Map<String, Object> updateSettings(Map<String, Object> updates, String username) {
        if (updates.containsKey("mediumMin") && updates.containsKey("highMin")) {
            int med = ((Number) updates.get("mediumMin")).intValue();
            int high = ((Number) updates.get("highMin")).intValue();
            if (med >= high) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                        "mediumMin (" + med + ") must be less than highMin (" + high + ")");
            }
        }

        updates.forEach((key, val) -> {
            String dbKey = switch (key) {
                case "arpFrequencyThresholdPerMin" -> "detection.arp_frequency_threshold_per_min";
                case "rapidChangeWindowSeconds" -> "detection.rapid_change_window_seconds";
                case "mediumMin" -> "risk.severity.medium_min";
                case "highMin" -> "risk.severity.high_min";
                case "criticalMin" -> "risk.severity.critical_min";
                default -> null;
            };
            if (dbKey != null) {
                saveSetting(dbKey, String.valueOf(val), username);
            }
        });

        auditService.record("SETTINGS_CHANGED", "Settings", "System settings updated by " + username);
        return getSettings();
    }

    private void saveSetting(String key, String val, String username) {
        SystemSetting s = settingRepository.findBySettingKey(key).orElseGet(() ->
                SystemSetting.builder().settingKey(key).build());
        s.setSettingValue(val);
        s.setUpdatedBy(username);
        s.setUpdatedAt(Instant.now());
        settingRepository.save(s);
    }

    private int getInt(String key, int def) {
        return settingRepository.findBySettingKey(key)
                .map(s -> {
                    try { return Integer.parseInt(s.getSettingValue()); } catch (Exception e) { return def; }
                }).orElse(def);
    }

    private boolean getBool(String key, boolean def) {
        return settingRepository.findBySettingKey(key)
                .map(s -> Boolean.parseBoolean(s.getSettingValue()))
                .orElse(def);
    }
}
