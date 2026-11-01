export type DeviceType = 
  | 'camera_colorvu'
  | 'camera_varifocal'
  | 'camera_rgbd'
  | 'edge_ai_box'
  | 'iot_sensor'
  | 'camera_thermal';

export type ProtocolType = 'RTSP' | 'ONVIF' | 'WebRTC' | 'MQTT' | 'HTTP';

export type AICapability = 
  | 'detection_obb'
  | 'pose_18kp'
  | 'eartag_ocr'
  | 'bunk_rgbd'
  | 'lameness_gait';

export interface Device {
  id: string;
  name: string;
  type: DeviceType;
  clusterId: string;
  clusterName: string;
  barnId: string;
  locationName: string;
  ipAddress: string;
  port: number;
  protocol: ProtocolType;
  rtspUrl: string;
  status: 'online' | 'offline' | 'warning';
  aiCapabilities: AICapability[];
  streamUrl: string;
  fps: number;
  latencyMs: number;
  resolution: string;
  lastPing: string;
  uptime: string;
  hardwareModel: string;
  firmwareVersion: string;
  macAddress: string;
}

export type BarnStatus = 'ok' | 'warning' | 'critical';
export type HerdGroup = 'Bò vắt sữa (Cao sản)' | 'Bò cạn sữa' | 'Bò hậu bị' | 'Khu cách ly thú y';

export interface Barn {
  id: string;
  code: string;
  clusterId: string;
  clusterName: string;
  groupName: HerdGroup;
  status: BarnStatus;
  cowCount: number;
  alertsCount: number;
  bunkScore: number;
  residualKg: number;
  targetKg: number;
  ambientTemp: number;
  humidity: number;
  thiIndex: number;
  flaggedCowId?: string;
  flaggedIssue?: string;
  flaggedScore?: number;
  primaryCameraId?: string;
}

export interface CowPedigree {
  breed: string;
  sireName: string;
  lactation: number;
  daysInMilk: number;
  peakYieldLiters: number;
  accumulated305DaysLiters: number;
  antibioticWithholdingDaysRemaining: number;
}

export interface HoofInspection {
  condition: string;
  beforeNotes: string;
  afterNotes: string;
  beforePhotoUrl: string;
  afterPhotoUrl: string;
  technicianName: string;
  dateProcessed: string;
}

export interface CowAlert {
  id: string;
  timestamp: string;
  clusterId: string;
  barnId: string;
  cowId: string;
  severity: 'critical' | 'warning' | 'info';
  category: 'lameness' | 'feed_depleted' | 'heat_stress' | 'inactivity' | 'estrus' | 'antibiotic_breach';
  title: string;
  description: string;
  // Cross-system telemetry (AI Vision + Afimilk + SCR Collar)
  metrics: {
    lamenessScore?: number;
    spineArchDegree?: number;
    milkYieldToday?: number;      // e.g. 18.2 L
    milkYieldNormal?: number;     // e.g. 32.5 L
    milkDropPct?: number;         // e.g. -44%
    ruminationMinutes?: number;   // e.g. 140 min vs 480 min normal
    ruminationDropPct?: number;   // e.g. -71%
    inactivityHours?: number;
    bunkScore?: number;
    residualKg?: number;
  };
  pedigree?: CowPedigree;
  hoofInspection?: HoofInspection;
  draftingGateStatus: 'pending' | 'routed_to_treatment' | 'in_herd';
  status: 'pending' | 'acknowledged' | 'dispatched' | 'treated';
  assignedVet?: string;
  treatmentNotes?: string;
  snapshotUrl?: string;
  videoSnippetUrl?: string;
}

export interface BulkMilkTank {
  id: string;
  name: string;
  capacityLiters: number;
  volumeLiters: number;
  temperatureC: number;
  targetTempRange: string;
  agitatorStatus: 'running' | 'idle';
  chillerStatus: 'normal' | 'boost' | 'alarm';
  antibioticLockoutArmed: boolean;
  dumpBucketLiters: number;
  lastCleanedCIP: string;
  fatPercent: number;
  proteinPercent: number;
  somaticCellCount: number; // Tế bào soma tế vi
}

export interface CalfInfo {
  id: string;
  eartag: string;
  motherId: string;
  ageDays: number;
  weightKg: number;
  dailyGainKg: number;
  colostrumBrix: number;
  dailyMilkIntakeLiters: number;
  bodyTempC: number;
  healthStatus: 'healthy' | 'fever_pneumonia' | 'scours';
  housingHutch: string;
  thermalImageUrl?: string;
  lastFedTime: string;
}

export interface TMRTruck {
  id: string;
  name: string;
  driverName: string;
  capacityTons: number;
  currentLoadKg: number;
  assignedBarn: string;
  formulaCode: string;
  status: 'idle' | 'mixing' | 'dispensing' | 'completed';
  lastDispatched: string;
}

export interface ClusterInfo {
  id: string;
  name: string;
  region: string;
  totalBarns: number;
  activeCows: number;
  onlineDevices: number;
  totalDevices: number;
  criticalAlerts: number;
}
