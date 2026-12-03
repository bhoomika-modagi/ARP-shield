import { AlertStatus, AlertType } from '../types';

export const ALERT_TYPE_LABEL: Record<AlertType, string> = {
  IP_MAC_MAPPING_CHANGED: 'Suspicious IP-MAC Mapping Change',
  GATEWAY_MAC_CHANGED: 'Possible Gateway Anomaly',
  DUPLICATE_IP_DETECTED: 'Duplicate IP Detected',
  UNKNOWN_DEVICE_DETECTED: 'Unknown Device Detected',
  ARP_FREQUENCY_ANOMALY: 'Unusual ARP Frequency',
  RAPID_MAPPING_CHANGE: 'Rapid Mapping Changes',
};

export const ALERT_STATUS_LABEL: Record<AlertStatus, string> = {
  NEW: 'New',
  ACKNOWLEDGED: 'Acknowledged',
  INVESTIGATING: 'Investigating',
  RESOLVED: 'Resolved',
  DISMISSED: 'Dismissed',
};

/** Allowed status transitions. The backend enforces the same table. */
export const ALERT_TRANSITIONS: Record<AlertStatus, AlertStatus[]> = {
  NEW: ['ACKNOWLEDGED', 'INVESTIGATING', 'DISMISSED'],
  ACKNOWLEDGED: ['INVESTIGATING', 'RESOLVED', 'DISMISSED'],
  INVESTIGATING: ['RESOLVED', 'DISMISSED'],
  RESOLVED: [],
  DISMISSED: [],
};

export const isOpenAlert = (s: AlertStatus) => s !== 'RESOLVED' && s !== 'DISMISSED';
