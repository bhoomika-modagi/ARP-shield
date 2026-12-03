export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type DeviceStatus = 'Trusted' | 'Suspicious' | 'Blocked' | 'Offline' | 'Unknown';
export type DeviceType = 'Gateway' | 'Workstation' | 'Laptop' | 'Mobile' | 'IoT' | 'Server' | 'Unknown';
export type AlertStatus = 'NEW' | 'ACKNOWLEDGED' | 'INVESTIGATING' | 'RESOLVED' | 'DISMISSED';
export type AlertType =
  | 'IP_MAC_MAPPING_CHANGED'
  | 'GATEWAY_MAC_CHANGED'
  | 'DUPLICATE_IP_DETECTED'
  | 'UNKNOWN_DEVICE_DETECTED'
  | 'ARP_FREQUENCY_ANOMALY'
  | 'RAPID_MAPPING_CHANGE';
export type Role = 'ADMIN' | 'ANALYST' | 'VIEWER';
export type TrustState = 'TRUSTED' | 'UNKNOWN' | 'SUSPICIOUS' | 'BLOCKED';
export type SeverityLevel = 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: Role;
  lastLogin: string;
  mfaEnabled: boolean;
}

export interface ARPMappingHistory {
  id: string;
  timestamp: string;
  ipAddress: string;
  macAddress: string;
  status: 'VERIFIED' | 'SUSPICIOUS' | 'BASELINE' | 'UNKNOWN';
  sourceInterface?: string;
  notes?: string;
}

export interface Device {
  id: string;
  hostname: string;
  ipAddress: string;
  macAddress: string;
  expectedMacAddress: string;
  type: DeviceType;
  vendor: string;
  vendorName?: string;
  isRandomizedMac?: boolean;
  status: DeviceStatus;
  riskScore: number; // 0 - 100
  firstSeen: string;
  lastSeen: string;
  networkSegment: string;
  bandwidthUsageMb: number;
  openPorts?: number[];
  arpHistory: ARPMappingHistory[];
  notes?: string;
  isGateway?: boolean;
  /** Raw trust state and online flag (served by the backend). */
  trustStatus?: TrustState;
  online?: boolean;
}

export interface ARPDiscrepancy {
  expectedMac: string;
  observedMac: string;
  expectedVendor: string;
  observedVendor: string;
  conflictCount: number;
  firstObserved: string;
  lastObserved: string;
}

export interface AlertEvidence {
  previousMac?: string;
  arpEventCount: number;
  framesPerMinute: number;
  relatedIps: string[];
  correlatedIndicators: AlertType[];
}

export interface AlertTimelineEntry {
  time: string; // ISO timestamp
  label: string;
  actor?: string; // username for analyst actions
}

export interface SecurityAlert {
  id: string;
  title: string;
  alertType: AlertType;
  severity: SeverityLevel;
  status: AlertStatus;
  riskScore: number;
  detectedAt: string;
  updatedAt: string;
  deviceId: string;
  deviceName: string;
  sourceIp: string;
  sourceMac: string;
  expectedMac: string;
  observedMac: string;
  expectedVendor: string;
  observedVendor: string;
  isRandomizedMac?: boolean;
  isGatewayRelated: boolean;
  detectionRule: string;
  description: string;
  evidence: AlertEvidence;
  timeline: AlertTimelineEntry[];
  /** true when the alert was synthesised by demo/mock mode, never by real capture */
  isDemo: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  username: string;
  action: string;
  resource: string;
  ipAddress: string;
  details: string;
}

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  enabled: boolean;
  lastLogin?: string;
  createdAt: string;
}

export type MonitoringState = 'ACTIVE' | 'STOPPED';

export interface MonitoringStatus {
  /** true when the server allows clearly-labelled synthetic DEMO events */
  demoAvailable?: boolean;
  state: MonitoringState;
  interfaceName: string;
  packetsProcessed: number;
  arpPackets: number;
  eventsDetected: number;
  startedAt?: string;
  lastPacketAt?: string;
  isDemo: boolean;
}

/** A network interface of the monitoring host and whether an administrator has authorized it for capture. */
export interface InterfaceInfo {
  name: string;
  description?: string;
  ipv4Addresses: string[];
  macAddress?: string;
  authorized: boolean;
}

export interface MonitoringSession {
  id: string;
  startedAt: string;
  endedAt?: string;
  interfaceName: string;
  packetsProcessed: number;
  arpPackets: number;
  eventsDetected: number;
  alertsGenerated: number;
  status: MonitoringState;
}

export interface ArpShieldMessage {
  type: 'SECURITY_ALERT' | 'MONITORING_STATUS' | 'DEVICE_UPDATE';
  alertId?: string;
  severity?: SeverityLevel;
  alertType?: AlertType;
  sourceIp?: string;
  sourceMac?: string;
  riskScore?: number;
  timestamp: string;
  isDemo?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'Critical' | 'Warning' | 'Information' | 'System';
  timestamp: string;
  read: boolean;
  relatedAlertId?: string;
  relatedDeviceId?: string;
}

export interface SecurityReport {
  id: string;
  type?: ReportKind;
  generatedBy?: string;
  title: string;
  generatedAt: string;
  timeRange: '24H' | '7D' | '30D' | '90D' | 'CUSTOM';
  securityScore: number;
  totalDevicesCount: number;
  activeThreatsCount: number;
  resolvedThreatsCount: number;
  criticalIncidentsCount: number;
  summaryText: string;
  topRisks: string[];
  recommendations: string[];
}

export interface AnalyticsMetric {
  timestamp: string;
  threatsCount: number;
  securityScore: number;
  arpChanges: number;
  activeDevices: number;
}

// ---------------------------------------------------------------- Stage D: data served by the backend

export interface DashboardSummary {
  securityScore: number;
  health: 'Healthy' | 'Warning' | 'Critical';
  scoreReasons: string[];
  totalDevices: number;
  onlineDevices: number;
  trustedDevices: number;
  unknownDevices: number;
  suspiciousDevices: number;
  highRiskDevices: number;
  openAlerts: number;
  criticalAlerts: number;
  arpEvents24h: number;
  monitoring: MonitoringStatus;
  gateway?: { ip: string; mac: string; hostname?: string; vendor: string; online: boolean; trust: TrustState };
  subnet?: string;
  recentActivity: {
    alertId: string;
    time: string;
    title: string;
    target: string;
    severity: SeverityLevel;
    riskScore: number;
    status: AlertStatus;
    demo: boolean;
  }[];
  generatedAt: string;
}

export type AnalyticsRangeCode = '24H' | '7D' | '30D' | '90D';

export interface AnalyticsData {
  alertTrend: { start: string; label: string; critical: number; high: number; medium: number; low: number }[];
  severity: { name: string; value: number }[];
  eventTypes: { name: string; value: number }[];
  riskTrend: { start: string; label: string; avgRisk: number | null; maxRisk: number | null; alerts: number }[];
  deviceRisk: {
    distribution: { name: string; value: number }[];
    topRisk: { id: string; hostname: string; ip: string; mac: string; trust: string; riskScore: number }[];
  };
}

export interface TopologyData {
  gatewayId: string | null;
  nodes: {
    id: string;
    label: string;
    ip: string;
    mac: string;
    type: string;
    vendor: string;
    trust: TrustState;
    online: boolean;
    riskScore: number;
    gateway: boolean;
    suspicious: boolean;
  }[];
  links: { from: string; to: string; kind: 'LAN' | 'SUSPECT' }[];
}

export interface ArpEvent {
  id: string;
  timestamp: string;
  sourceIp: string;
  sourceMac: string;
  destinationIp: string;
  destinationMac?: string;
  operation: 'REQUEST' | 'REPLY';
  interfaceName: string;
  vendorName?: string;
  isRandomizedMac?: boolean;
}

export type ReportKind =
  | 'SECURITY_SUMMARY'
  | 'ALERT_REPORT'
  | 'DEVICE_REPORT'
  | 'THREAT_REPORT'
  | 'NETWORK_ACTIVITY_REPORT'
  | 'AUDIT_REPORT';

export interface DetectionSettings {
  analysisEnabled: boolean;
  unknownDeviceDetection: boolean;
  gatewayMonitoring: boolean;
  arpFrequencyThresholdPerMin: number;
  arpFrequencyPinnedByEnvironment: boolean;
  rapidChangeWindowSeconds: number;
  rapidChangeMinChanges: number;
  duplicateWindowSeconds: number;
  correlationWindowMinutes: number;
  dedupWindowMinutes: number;
  updateIntervalSeconds: number;
  mediumMin: number;
  highMin: number;
  criticalMin: number;
  weights: {
    ipMacChange: number;
    gatewayMacChange: number;
    unknownDevice: number;
    arpFrequency: number;
    repeatedMapping: number;
    duplicateIp: number;
    multipleIndicators: number;
  };
  gatewayIp: string;
  configuredInterface: string;
  monitoringActive: boolean;
}
