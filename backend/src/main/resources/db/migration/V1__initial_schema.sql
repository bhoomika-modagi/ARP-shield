-- ARP Shield initial schema (MySQL 8). All timestamps are stored in UTC.

CREATE TABLE users (
  id            BIGINT       NOT NULL AUTO_INCREMENT,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  role          VARCHAR(20)  NOT NULL,
  enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at    DATETIME(6)  NOT NULL,
  updated_at    DATETIME(6)  NOT NULL,
  last_login    DATETIME(6)  NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_users_email UNIQUE (email),
  CONSTRAINT chk_users_role CHECK (role IN ('ADMIN','ANALYST','VIEWER'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE devices (
  id              BIGINT       NOT NULL AUTO_INCREMENT,
  ip_address      VARCHAR(45)  NOT NULL,
  mac_address     VARCHAR(17)  NOT NULL,
  hostname        VARCHAR(255) NULL,
  manufacturer    VARCHAR(100) NULL,
  device_type     VARCHAR(20)  NOT NULL DEFAULT 'UNKNOWN',
  trust_status    VARCHAR(20)  NOT NULL DEFAULT 'UNKNOWN',
  risk_score      INT          NOT NULL DEFAULT 0,
  online          BOOLEAN      NOT NULL DEFAULT FALSE,
  is_gateway      BOOLEAN      NOT NULL DEFAULT FALSE,
  network_segment VARCHAR(50)  NULL,
  baseline_mac    VARCHAR(17)  NULL,
  notes           VARCHAR(500) NULL,
  first_seen      DATETIME(6)  NOT NULL,
  last_seen       DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  -- A device is identified by its MAC. The same IP may legitimately appear on several rows
  -- over time (or maliciously, which is exactly what the detection rules look for).
  CONSTRAINT uq_devices_mac UNIQUE (mac_address),
  CONSTRAINT chk_devices_trust CHECK (trust_status IN ('TRUSTED','UNKNOWN','SUSPICIOUS','BLOCKED')),
  CONSTRAINT chk_devices_risk CHECK (risk_score BETWEEN 0 AND 100),
  INDEX idx_devices_ip (ip_address),
  INDEX idx_devices_trust (trust_status),
  INDEX idx_devices_last_seen (last_seen)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE ip_mac_mappings (
  id          BIGINT      NOT NULL AUTO_INCREMENT,
  ip_address  VARCHAR(45) NOT NULL,
  mac_address VARCHAR(17) NOT NULL,
  device_id   BIGINT      NOT NULL,
  first_seen  DATETIME(6) NOT NULL,
  last_seen   DATETIME(6) NOT NULL,
  is_current  BOOLEAN     NOT NULL DEFAULT TRUE,
  confidence  INT         NOT NULL DEFAULT 50,
  PRIMARY KEY (id),
  CONSTRAINT uq_mapping_ip_mac UNIQUE (ip_address, mac_address),
  CONSTRAINT fk_mapping_device FOREIGN KEY (device_id) REFERENCES devices (id) ON DELETE CASCADE,
  CONSTRAINT chk_mapping_conf CHECK (confidence BETWEEN 0 AND 100),
  INDEX idx_mapping_ip_current (ip_address, is_current),
  INDEX idx_mapping_device (device_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE monitoring_sessions (
  id                BIGINT       NOT NULL AUTO_INCREMENT,
  started_at        DATETIME(6)  NOT NULL,
  ended_at          DATETIME(6)  NULL,
  interface_name    VARCHAR(100) NOT NULL,
  packets_processed BIGINT       NOT NULL DEFAULT 0,
  arp_packets       BIGINT       NOT NULL DEFAULT 0,
  events_detected   BIGINT       NOT NULL DEFAULT 0,
  alerts_generated  BIGINT       NOT NULL DEFAULT 0,
  status            VARCHAR(20)  NOT NULL,
  started_by        BIGINT       NULL,
  demo              BOOLEAN      NOT NULL DEFAULT FALSE,
  PRIMARY KEY (id),
  CONSTRAINT fk_session_user FOREIGN KEY (started_by) REFERENCES users (id) ON DELETE SET NULL,
  INDEX idx_session_started (started_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE network_interfaces (
  id           BIGINT       NOT NULL AUTO_INCREMENT,
  name         VARCHAR(100) NOT NULL,
  display_name VARCHAR(255) NULL,
  mac_address  VARCHAR(17)  NULL,
  ip_address   VARCHAR(45)  NULL,
  authorized   BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at   DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_interface_name UNIQUE (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE arp_events (
  id              BIGINT       NOT NULL AUTO_INCREMENT,
  event_time      DATETIME(6)  NOT NULL,
  source_ip       VARCHAR(45)  NOT NULL,
  source_mac      VARCHAR(17)  NOT NULL,
  destination_ip  VARCHAR(45)  NOT NULL,
  destination_mac VARCHAR(17)  NULL,
  operation       VARCHAR(10)  NOT NULL,
  interface_name  VARCHAR(100) NOT NULL,
  device_id       BIGINT       NULL,
  session_id      BIGINT       NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_event_device FOREIGN KEY (device_id) REFERENCES devices (id) ON DELETE SET NULL,
  CONSTRAINT fk_event_session FOREIGN KEY (session_id) REFERENCES monitoring_sessions (id) ON DELETE SET NULL,
  CONSTRAINT chk_event_op CHECK (operation IN ('REQUEST','REPLY')),
  INDEX idx_event_time (event_time),
  INDEX idx_event_source (source_ip, event_time),
  INDEX idx_event_device (device_id, event_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE security_alerts (
  id                  BIGINT        NOT NULL AUTO_INCREMENT,
  alert_type          VARCHAR(40)   NOT NULL,
  severity            VARCHAR(10)   NOT NULL,
  risk_score          INT           NOT NULL,
  status              VARCHAR(20)   NOT NULL DEFAULT 'NEW',
  title               VARCHAR(255)  NOT NULL,
  source_ip           VARCHAR(45)   NOT NULL,
  source_mac          VARCHAR(17)   NOT NULL,
  expected_mac        VARCHAR(17)   NULL,
  observed_mac        VARCHAR(17)   NOT NULL,
  expected_vendor     VARCHAR(100)  NULL,
  observed_vendor     VARCHAR(100)  NULL,
  description         VARCHAR(1000) NULL,
  detection_rule      VARCHAR(60)   NOT NULL,
  gateway_related     BOOLEAN       NOT NULL DEFAULT FALSE,
  demo                BOOLEAN       NOT NULL DEFAULT FALSE,
  device_id           BIGINT        NOT NULL,
  session_id          BIGINT        NULL,
  occurrence_count    INT           NOT NULL DEFAULT 1,
  last_occurrence_at  DATETIME(6)   NOT NULL,
  created_at          DATETIME(6)   NOT NULL,
  updated_at          DATETIME(6)   NOT NULL,
  resolved_at         DATETIME(6)   NULL,
  resolved_by         VARCHAR(255)  NULL,
  version             BIGINT        NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  CONSTRAINT fk_alert_device FOREIGN KEY (device_id) REFERENCES devices (id) ON DELETE CASCADE,
  CONSTRAINT fk_alert_session FOREIGN KEY (session_id) REFERENCES monitoring_sessions (id) ON DELETE SET NULL,
  CONSTRAINT chk_alert_severity CHECK (severity IN ('LOW','MEDIUM','HIGH','CRITICAL')),
  CONSTRAINT chk_alert_status CHECK (status IN ('NEW','ACKNOWLEDGED','INVESTIGATING','RESOLVED','DISMISSED')),
  CONSTRAINT chk_alert_risk CHECK (risk_score BETWEEN 0 AND 100),
  INDEX idx_alert_status (status),
  INDEX idx_alert_severity (severity),
  INDEX idx_alert_created (created_at),
  INDEX idx_alert_device (device_id),
  -- supports the deduplication lookup used by the detection engine
  INDEX idx_alert_dedup (alert_type, source_ip, observed_mac, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE alert_evidence (
  id                    BIGINT       NOT NULL AUTO_INCREMENT,
  alert_id              BIGINT       NOT NULL,
  previous_mac          VARCHAR(17)  NULL,
  arp_event_count       INT          NOT NULL DEFAULT 0,
  frames_per_minute     INT          NOT NULL DEFAULT 0,
  related_ips           VARCHAR(500) NULL,
  correlated_indicators VARCHAR(500) NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_evidence_alert UNIQUE (alert_id),
  CONSTRAINT fk_evidence_alert FOREIGN KEY (alert_id) REFERENCES security_alerts (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE alert_timeline_entries (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  alert_id    BIGINT       NOT NULL,
  occurred_at DATETIME(6)  NOT NULL,
  label       VARCHAR(255) NOT NULL,
  actor       VARCHAR(255) NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_timeline_alert FOREIGN KEY (alert_id) REFERENCES security_alerts (id) ON DELETE CASCADE,
  INDEX idx_timeline_alert (alert_id, occurred_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE audit_logs (
  id          BIGINT        NOT NULL AUTO_INCREMENT,
  occurred_at DATETIME(6)   NOT NULL,
  username    VARCHAR(255)  NOT NULL,
  action      VARCHAR(60)   NOT NULL,
  resource    VARCHAR(255)  NOT NULL,
  ip_address  VARCHAR(45)   NOT NULL,
  details     VARCHAR(1000) NULL,
  PRIMARY KEY (id),
  INDEX idx_audit_time (occurred_at),
  INDEX idx_audit_action (action),
  INDEX idx_audit_user (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE notifications (
  id               BIGINT        NOT NULL AUTO_INCREMENT,
  user_id          BIGINT        NOT NULL,
  title            VARCHAR(255)  NOT NULL,
  message          VARCHAR(1000) NULL,
  category         VARCHAR(20)   NOT NULL,
  related_alert_id BIGINT        NULL,
  is_read          BOOLEAN       NOT NULL DEFAULT FALSE,
  created_at       DATETIME(6)   NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_notif_alert FOREIGN KEY (related_alert_id) REFERENCES security_alerts (id) ON DELETE SET NULL,
  INDEX idx_notif_user (user_id, is_read, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE system_settings (
  setting_key   VARCHAR(100) NOT NULL,
  setting_value VARCHAR(500) NOT NULL,
  updated_at    DATETIME(6)  NOT NULL,
  updated_by    VARCHAR(255) NULL,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Non-secret defaults used by the detection and risk engines (Stage C). All are configurable.
INSERT INTO system_settings (setting_key, setting_value, updated_at) VALUES
  ('detection.arp_frequency_threshold_per_min', '30',  UTC_TIMESTAMP(6)),
  ('detection.rapid_change_window_seconds',     '300', UTC_TIMESTAMP(6)),
  ('detection.rapid_change_min_changes',        '3',   UTC_TIMESTAMP(6)),
  ('alert.dedup_window_minutes',                '15',  UTC_TIMESTAMP(6)),
  ('risk.weight.ip_mac_change',                 '25',  UTC_TIMESTAMP(6)),
  ('risk.weight.gateway_mac_change',            '40',  UTC_TIMESTAMP(6)),
  ('risk.weight.unknown_device',                '15',  UTC_TIMESTAMP(6)),
  ('risk.weight.arp_frequency',                 '20',  UTC_TIMESTAMP(6)),
  ('risk.weight.repeated_mapping',              '20',  UTC_TIMESTAMP(6)),
  ('risk.weight.multiple_indicators',           '30',  UTC_TIMESTAMP(6)),
  ('risk.severity.medium_min',                  '25',  UTC_TIMESTAMP(6)),
  ('risk.severity.high_min',                    '50',  UTC_TIMESTAMP(6)),
  ('risk.severity.critical_min',                '75',  UTC_TIMESTAMP(6));
