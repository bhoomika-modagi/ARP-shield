-- DEVELOPMENT ONLY (loaded only with SPRING_PROFILES_ACTIVE=dev).
-- All alerts are flagged demo=TRUE: they are sample data, not real detections.
-- Dev users are created at startup by DevDataSeeder, so no password hashes live in SQL.

INSERT INTO devices (ip_address, mac_address, hostname, manufacturer, device_type, trust_status, risk_score, online, is_gateway, network_segment, baseline_mac, notes, first_seen, last_seen) VALUES
 ('192.168.1.1',  'AA:BB:CC:11:22:33', 'home-gateway.local',   'Cisco Systems',       'GATEWAY',     'TRUSTED',    40, TRUE,  TRUE,  'LAN', 'AA:BB:CC:11:22:33', 'Default gateway (sample data)', UTC_TIMESTAMP(6) - INTERVAL 30 DAY, UTC_TIMESTAMP(6) - INTERVAL 1 MINUTE),
 ('192.168.1.1',  '11:22:33:44:55:66', NULL,                   NULL,                  'UNKNOWN',     'SUSPICIOUS', 85, TRUE,  FALSE, 'LAN', NULL,                'Observed claiming the gateway IP (sample data)', UTC_TIMESTAMP(6) - INTERVAL 15 MINUTE, UTC_TIMESTAMP(6) - INTERVAL 2 MINUTE),
 ('192.168.1.12', 'F0:18:98:AB:CD:EF', 'macbook-pro',          'Apple',               'LAPTOP',      'TRUSTED',    10, TRUE,  FALSE, 'LAN', 'F0:18:98:AB:CD:EF', NULL, UTC_TIMESTAMP(6) - INTERVAL 20 DAY, UTC_TIMESTAMP(6) - INTERVAL 3 MINUTE),
 ('192.168.1.18', 'D8:50:E6:77:88:99', 'win-sec-workstation',  'Dell Technologies',   'WORKSTATION', 'TRUSTED',    35, TRUE,  FALSE, 'LAN', 'D8:50:E6:77:88:99', NULL, UTC_TIMESTAMP(6) - INTERVAL 25 DAY, UTC_TIMESTAMP(6) - INTERVAL 5 MINUTE),
 ('192.168.1.21', '90:9A:4A:12:34:56', 'galaxy-s24-ultra',     'Samsung Electronics', 'MOBILE',      'TRUSTED',    12, TRUE,  FALSE, 'LAN', '90:9A:4A:12:34:56', NULL, UTC_TIMESTAMP(6) - INTERVAL 10 DAY, UTC_TIMESTAMP(6) - INTERVAL 4 MINUTE),
 ('192.168.1.29', 'A8:23:FE:00:11:22', 'living-room-tv',       'LG Electronics',      'IOT',         'TRUSTED',     5, FALSE, FALSE, 'LAN', 'A8:23:FE:00:11:22', NULL, UTC_TIMESTAMP(6) - INTERVAL 40 DAY, UTC_TIMESTAMP(6) - INTERVAL 6 HOUR),
 ('192.168.1.34', '3C:F0:1E:09:5A:77', NULL,                   NULL,                  'UNKNOWN',     'UNKNOWN',    38, TRUE,  FALSE, 'LAN', NULL,                NULL, UTC_TIMESTAMP(6) - INTERVAL 25 MINUTE, UTC_TIMESTAMP(6) - INTERVAL 1 MINUTE);

-- Current mapping per device, plus a history entry showing a MAC change on 192.168.1.18
INSERT INTO ip_mac_mappings (ip_address, mac_address, device_id, first_seen, last_seen, is_current, confidence)
SELECT ip_address, mac_address, id, first_seen, last_seen, TRUE, CASE WHEN trust_status = 'TRUSTED' THEN 95 ELSE 40 END FROM devices;

INSERT INTO ip_mac_mappings (ip_address, mac_address, device_id, first_seen, last_seen, is_current, confidence)
SELECT '192.168.1.18', 'D8:50:E6:AA:BB:CC', id, UTC_TIMESTAMP(6) - INTERVAL 45 MINUTE, UTC_TIMESTAMP(6) - INTERVAL 44 MINUTE, FALSE, 30
FROM devices WHERE mac_address = 'D8:50:E6:77:88:99';

-- Alerts
INSERT INTO security_alerts (alert_type, severity, risk_score, status, title, source_ip, source_mac, expected_mac, observed_mac, expected_vendor, observed_vendor, description, detection_rule, gateway_related, demo, device_id, occurrence_count, last_occurrence_at, created_at, updated_at)
SELECT 'GATEWAY_MAC_CHANGED','CRITICAL',88,'INVESTIGATING','Possible Gateway MAC Change','192.168.1.1','11:22:33:44:55:66','AA:BB:CC:11:22:33','11:22:33:44:55:66','Cisco Systems','Unknown vendor',
 'The configured gateway IP was observed with a MAC address that differs from its trusted baseline. This is a potential ARP spoofing indicator and should be verified.',
 'RULE_2_GATEWAY_MAC_CHANGE', TRUE, TRUE, id, 142, UTC_TIMESTAMP(6) - INTERVAL 2 MINUTE, UTC_TIMESTAMP(6) - INTERVAL 15 MINUTE, UTC_TIMESTAMP(6) - INTERVAL 2 MINUTE
FROM devices WHERE mac_address = 'AA:BB:CC:11:22:33';

INSERT INTO security_alerts (alert_type, severity, risk_score, status, title, source_ip, source_mac, expected_mac, observed_mac, expected_vendor, observed_vendor, description, detection_rule, gateway_related, demo, device_id, occurrence_count, last_occurrence_at, created_at, updated_at)
SELECT 'RAPID_MAPPING_CHANGE','HIGH',68,'NEW','Rapid IP-MAC Mapping Changes','192.168.1.18','D8:50:E6:77:88:99','D8:50:E6:77:88:99','D8:50:E6:AA:BB:CC','Dell Technologies','Dell Technologies',
 'The same IP address changed MAC address several times within the configured window. This may indicate a duplicate address assignment or a suspicious mapping change.',
 'RULE_6_RAPID_MAPPING_CHANGE', FALSE, TRUE, id, 38, UTC_TIMESTAMP(6) - INTERVAL 10 MINUTE, UTC_TIMESTAMP(6) - INTERVAL 45 MINUTE, UTC_TIMESTAMP(6) - INTERVAL 10 MINUTE
FROM devices WHERE mac_address = 'D8:50:E6:77:88:99';

INSERT INTO security_alerts (alert_type, severity, risk_score, status, title, source_ip, source_mac, expected_mac, observed_mac, expected_vendor, observed_vendor, description, detection_rule, gateway_related, demo, device_id, occurrence_count, last_occurrence_at, created_at, updated_at)
SELECT 'UNKNOWN_DEVICE_DETECTED','MEDIUM',38,'NEW','Unknown Device Detected','192.168.1.34','3C:F0:1E:09:5A:77',NULL,'3C:F0:1E:09:5A:77',NULL,'Unknown vendor',
 'A device that is not in the trusted inventory sent ARP traffic on the monitored segment.',
 'RULE_4_UNKNOWN_DEVICE', FALSE, TRUE, id, 6, UTC_TIMESTAMP(6) - INTERVAL 25 MINUTE, UTC_TIMESTAMP(6) - INTERVAL 25 MINUTE, UTC_TIMESTAMP(6) - INTERVAL 25 MINUTE
FROM devices WHERE mac_address = '3C:F0:1E:09:5A:77';

INSERT INTO security_alerts (alert_type, severity, risk_score, status, title, source_ip, source_mac, expected_mac, observed_mac, expected_vendor, observed_vendor, description, detection_rule, gateway_related, demo, device_id, occurrence_count, last_occurrence_at, created_at, updated_at)
SELECT 'ARP_FREQUENCY_ANOMALY','LOW',22,'ACKNOWLEDGED','Unusual ARP Frequency','192.168.1.21','90:9A:4A:12:34:56','90:9A:4A:12:34:56','90:9A:4A:12:34:56','Samsung Electronics','Samsung Electronics',
 'ARP request rate from this device exceeded the configured threshold. The mapping itself is unchanged.',
 'RULE_5_ARP_FREQUENCY_ANOMALY', FALSE, TRUE, id, 55, UTC_TIMESTAMP(6) - INTERVAL 90 MINUTE, UTC_TIMESTAMP(6) - INTERVAL 120 MINUTE, UTC_TIMESTAMP(6) - INTERVAL 90 MINUTE
FROM devices WHERE mac_address = '90:9A:4A:12:34:56';

INSERT INTO security_alerts (alert_type, severity, risk_score, status, title, source_ip, source_mac, expected_mac, observed_mac, expected_vendor, observed_vendor, description, detection_rule, gateway_related, demo, device_id, occurrence_count, last_occurrence_at, created_at, updated_at, resolved_at, resolved_by)
SELECT 'DUPLICATE_IP_DETECTED','HIGH',55,'RESOLVED','Duplicate IP Detected','192.168.1.12','F0:18:98:AB:CD:EF','F0:18:98:AB:CD:EF','00:0C:29:12:34:56','Apple','VMware',
 'Two different MAC addresses were seen claiming the same IP address. Cause was a virtual machine with a static IP.',
 'RULE_3_DUPLICATE_IP', FALSE, TRUE, id, 12, UTC_TIMESTAMP(6) - INTERVAL 1450 MINUTE, UTC_TIMESTAMP(6) - INTERVAL 1500 MINUTE, UTC_TIMESTAMP(6) - INTERVAL 1400 MINUTE, UTC_TIMESTAMP(6) - INTERVAL 1400 MINUTE, 'admin@arpshield.local'
FROM devices WHERE mac_address = 'F0:18:98:AB:CD:EF';

-- Evidence
INSERT INTO alert_evidence (alert_id, previous_mac, arp_event_count, frames_per_minute, related_ips, correlated_indicators)
SELECT id, 'AA:BB:CC:11:22:33', 142, 94, '192.168.1.34', 'GATEWAY_MAC_CHANGED,IP_MAC_MAPPING_CHANGED,ARP_FREQUENCY_ANOMALY' FROM security_alerts WHERE alert_type = 'GATEWAY_MAC_CHANGED';
INSERT INTO alert_evidence (alert_id, previous_mac, arp_event_count, frames_per_minute, related_ips, correlated_indicators)
SELECT id, 'D8:50:E6:77:88:99', 38, 8, NULL, 'RAPID_MAPPING_CHANGE' FROM security_alerts WHERE alert_type = 'RAPID_MAPPING_CHANGE';
INSERT INTO alert_evidence (alert_id, previous_mac, arp_event_count, frames_per_minute, related_ips, correlated_indicators)
SELECT id, NULL, 6, 2, NULL, 'UNKNOWN_DEVICE_DETECTED' FROM security_alerts WHERE alert_type = 'UNKNOWN_DEVICE_DETECTED';
INSERT INTO alert_evidence (alert_id, previous_mac, arp_event_count, frames_per_minute, related_ips, correlated_indicators)
SELECT id, NULL, 55, 31, NULL, 'ARP_FREQUENCY_ANOMALY' FROM security_alerts WHERE alert_type = 'ARP_FREQUENCY_ANOMALY';
INSERT INTO alert_evidence (alert_id, previous_mac, arp_event_count, frames_per_minute, related_ips, correlated_indicators)
SELECT id, 'F0:18:98:AB:CD:EF', 12, 3, NULL, 'DUPLICATE_IP_DETECTED' FROM security_alerts WHERE alert_type = 'DUPLICATE_IP_DETECTED';

-- Timeline
INSERT INTO alert_timeline_entries (alert_id, occurred_at, label, actor)
SELECT id, UTC_TIMESTAMP(6) - INTERVAL 20 MINUTE, 'Normal mapping detected for 192.168.1.1', NULL FROM security_alerts WHERE alert_type = 'GATEWAY_MAC_CHANGED'
UNION ALL SELECT id, UTC_TIMESTAMP(6) - INTERVAL 15 MINUTE, 'Observed MAC differs from baseline', NULL FROM security_alerts WHERE alert_type = 'GATEWAY_MAC_CHANGED'
UNION ALL SELECT id, UTC_TIMESTAMP(6) - INTERVAL 15 MINUTE, 'Rule GATEWAY_MAC_CHANGED triggered', NULL FROM security_alerts WHERE alert_type = 'GATEWAY_MAC_CHANGED'
UNION ALL SELECT id, UTC_TIMESTAMP(6) - INTERVAL 15 MINUTE, 'Alert generated (risk score 88)', NULL FROM security_alerts WHERE alert_type = 'GATEWAY_MAC_CHANGED'
UNION ALL SELECT id, UTC_TIMESTAMP(6) - INTERVAL 10 MINUTE, 'Alert acknowledged', 'analyst@arpshield.local' FROM security_alerts WHERE alert_type = 'GATEWAY_MAC_CHANGED'
UNION ALL SELECT id, UTC_TIMESTAMP(6) - INTERVAL 2 MINUTE, 'Investigation started', 'analyst@arpshield.local' FROM security_alerts WHERE alert_type = 'GATEWAY_MAC_CHANGED'
UNION ALL SELECT id, UTC_TIMESTAMP(6) - INTERVAL 45 MINUTE, 'MAC address changed (1st change)', NULL FROM security_alerts WHERE alert_type = 'RAPID_MAPPING_CHANGE'
UNION ALL SELECT id, UTC_TIMESTAMP(6) - INTERVAL 44 MINUTE, 'Alert generated (risk score 68)', NULL FROM security_alerts WHERE alert_type = 'RAPID_MAPPING_CHANGE'
UNION ALL SELECT id, UTC_TIMESTAMP(6) - INTERVAL 25 MINUTE, 'Device not found in trusted inventory', NULL FROM security_alerts WHERE alert_type = 'UNKNOWN_DEVICE_DETECTED'
UNION ALL SELECT id, UTC_TIMESTAMP(6) - INTERVAL 25 MINUTE, 'Alert generated (risk score 38)', NULL FROM security_alerts WHERE alert_type = 'UNKNOWN_DEVICE_DETECTED'
UNION ALL SELECT id, UTC_TIMESTAMP(6) - INTERVAL 120 MINUTE, 'Alert generated (risk score 22)', NULL FROM security_alerts WHERE alert_type = 'ARP_FREQUENCY_ANOMALY'
UNION ALL SELECT id, UTC_TIMESTAMP(6) - INTERVAL 90 MINUTE, 'Alert acknowledged', 'analyst@arpshield.local' FROM security_alerts WHERE alert_type = 'ARP_FREQUENCY_ANOMALY'
UNION ALL SELECT id, UTC_TIMESTAMP(6) - INTERVAL 1500 MINUTE, 'Alert generated (risk score 55)', NULL FROM security_alerts WHERE alert_type = 'DUPLICATE_IP_DETECTED'
UNION ALL SELECT id, UTC_TIMESTAMP(6) - INTERVAL 1400 MINUTE, 'Alert resolved: misconfigured virtual machine', 'admin@arpshield.local' FROM security_alerts WHERE alert_type = 'DUPLICATE_IP_DETECTED';

INSERT INTO audit_logs (occurred_at, username, action, resource, ip_address, details) VALUES
 (UTC_TIMESTAMP(6) - INTERVAL 31 MINUTE,   'admin@arpshield.local',   'USER_LOGIN',         'Session',                     '10.0.0.5',  'Login successful (sample data)'),
 (UTC_TIMESTAMP(6) - INTERVAL 30 MINUTE,   'admin@arpshield.local',   'MONITORING_STARTED', 'Interface eth0',              '10.0.0.5',  'Sample data'),
 (UTC_TIMESTAMP(6) - INTERVAL 10 MINUTE,   'analyst@arpshield.local', 'ALERT_ACKNOWLEDGED', 'Alert (sample)',              '10.0.0.12', 'Status NEW -> ACKNOWLEDGED'),
 (UTC_TIMESTAMP(6) - INTERVAL 1400 MINUTE, 'admin@arpshield.local',   'ALERT_RESOLVED',     'Alert (sample)',              '10.0.0.5',  'Misconfigured virtual machine'),
 (UTC_TIMESTAMP(6) - INTERVAL 2000 MINUTE, 'admin@arpshield.local',   'USER_CREATED',       'User viewer@arpshield.local', '10.0.0.5',  'Role VIEWER');
