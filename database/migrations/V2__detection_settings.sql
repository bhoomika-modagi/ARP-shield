-- Additional tunables introduced with the detection engine (Stage C).
INSERT INTO system_settings (setting_key, setting_value, updated_at) VALUES
  ('risk.weight.duplicate_ip',                 '20',  UTC_TIMESTAMP(6)),
  ('detection.duplicate_window_seconds',       '120', UTC_TIMESTAMP(6)),
  ('detection.correlation_window_minutes',     '10',  UTC_TIMESTAMP(6)),
  ('alert.update_interval_seconds',            '30',  UTC_TIMESTAMP(6));
