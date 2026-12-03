-- Stored report snapshots (Stage D) and rule on/off switches.
CREATE TABLE reports (
  id           BIGINT        NOT NULL AUTO_INCREMENT,
  report_type  VARCHAR(30)   NOT NULL,
  title        VARCHAR(255)  NOT NULL,
  time_range   VARCHAR(20)   NOT NULL,
  range_start  DATETIME(6)   NOT NULL,
  range_end    DATETIME(6)   NOT NULL,
  generated_at DATETIME(6)   NOT NULL,
  generated_by VARCHAR(255)  NOT NULL,
  content      VARCHAR(4000) NOT NULL,
  PRIMARY KEY (id),
  INDEX idx_reports_generated (generated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO system_settings (setting_key, setting_value, updated_at) VALUES
  ('detection.analysis_enabled',           'true', UTC_TIMESTAMP(6)),
  ('detection.unknown_device_enabled',     'true', UTC_TIMESTAMP(6)),
  ('detection.gateway_monitoring_enabled', 'true', UTC_TIMESTAMP(6));
