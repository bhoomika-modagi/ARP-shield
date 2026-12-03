-- V4: Add vendor_name and is_randomized_mac to devices table for OUI lookup & LAA detection.

ALTER TABLE devices
  ADD COLUMN vendor_name       VARCHAR(120) NULL AFTER manufacturer,
  ADD COLUMN is_randomized_mac BOOLEAN      NOT NULL DEFAULT FALSE AFTER vendor_name;
