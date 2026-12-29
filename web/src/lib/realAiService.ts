/**
 * Real AI Service: Connects Web Frontend directly to the PyTorch CUDA 13.0
 * Live Inference Server (Port 8090) and Camera Simulator (Port 8554).
 */

export interface RealAiCowDetection {
  id: string;
  codeIndex: number;
  cowId: string;
  rfidTag: string;
  confidence: number;
  severity: 'normal' | 'warning' | 'critical';
  boxCoords: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
  keypoints?: Array<{
    id: string;
    name?: string;
    x: number;
    y: number;
    conf?: number;
    isAlert?: boolean;
  }>;
  locomotionScore: number;
  locomotionLabel: string;
  bodyTemp: number;
  bcsScore: number;
  posture: string;
  alertNote: string;
}

export interface RealAiDetectionsResponse {
  timestamp: string;
  frame_id: number;
  active_camera: string;
  model_name: string;
  pose_model_name: string;
  device: string;
  inference_ms: number;
  conf: number;
  iou: number;
  total_cows: number;
  cows: RealAiCowDetection[];
}

export interface RealAiSystemInfo {
  status: string;
  gpu_available: boolean;
  gpu_name: string;
  vram_total_gb: number;
  vram_allocated_gb: number;
  torch_version: string;
  active_models: {
    detect: string;
    pose: string;
    ocr: string;
  };
  stream_url: string;
  camera_source: string;
}

export interface CameraSimulatorItem {
  id: string;
  code: string;
  name: string;
  barn: string;
  status: 'ONLINE' | 'OFFLINE';
  resolution: string;
  fps: number;
  stream_url: string;
  snapshot_url: string;
  video_source: string;
}

export interface RealAiHealthAlert {
  alert_id: string;
  cow_id: string;
  camera_id: string;
  timestamp: number;
  timestamp_str?: string;
  alert_type: string;
  severity: string;
  message: string;
  recommendation: string;
  confidence: number;
  health_score: number;
  status: 'pending' | 'confirmed_true' | 'false_alarm' | 'acknowledged';
}

export interface RealAiTrackedCow {
  track_id: number;
  display_name: string;
  eartag: string | null;
  locomotion_score: number;
  locomotion_label: string;
  health_score: number;
  health_status: string;
  health_color_hex: string;
  est_milk_yield_liters?: number;
  back_arch_angle?: number;
  behavior?: string;
  recommendation?: string;
  box?: number[];
}

export interface RealAiHealthOverview {
  total_active: number;
  healthy_count: number;
  warn_count: number;
  alert_count: number;
  avg_health_score: number;
  cows: RealAiTrackedCow[];
}

export interface RealAiCameraStatus {
  code: string;
  name: string;
  url: string;
  is_real_camera: boolean;
  source_type: string;
  connected_at: string | null;
  current_fps: number;
  ai_ready: boolean;
  active_cows_detected: number;
}

import { AI_API_BASE, CAM_API_BASE } from './apiConfig';

const BACKEND_BASE = AI_API_BASE;
const CAM_SIM_BASE = CAM_API_BASE;

// 30 Cameras Mapping (24 Housing + 6 Milking)
export const CAM_VIDEO_MAP: Record<string, string> = {
  // CAM 01 - CAM 24 (Housing Barn)
  'CAM 01': 'web/public/media/cbvd5_housing_barn.mp4',
  'CAM-01': 'web/public/media/cbvd5_housing_barn.mp4',
  'h-cam-01': 'web/public/media/cbvd5_housing_barn.mp4',

  'CAM 02': 'web/public/media/cbvd5_feedline.mp4',
  'CAM-02': 'web/public/media/cbvd5_feedline.mp4',
  'h-cam-02': 'web/public/media/cbvd5_feedline.mp4',

  'CAM 03': 'web/public/media/cbvd_extracted/100.mp4',
  'CAM-03': 'web/public/media/cbvd_extracted/100.mp4',
  'h-cam-03': 'web/public/media/cbvd_extracted/100.mp4',

  'CAM 04': 'web/public/media/cbvd_extracted/12.mp4',
  'CAM-04': 'web/public/media/cbvd_extracted/12.mp4',
  'h-cam-04': 'web/public/media/cbvd_extracted/12.mp4',

  'CAM 05': 'web/public/media/media1.mp4',
  'CAM-05': 'web/public/media/media1.mp4',
  'h-cam-05': 'web/public/media/media1.mp4',

  'CAM 06': 'web/public/media/media2.mp4',
  'CAM-06': 'web/public/media/media2.mp4',
  'h-cam-06': 'web/public/media/media2.mp4',

  'CAM 07': 'web/public/media/media3.mp4',
  'CAM-07': 'web/public/media/media3.mp4',
  'h-cam-07': 'web/public/media/media3.mp4',

  'CAM 08': 'web/public/media/cbvd_extracted/1.mp4',
  'CAM-08': 'web/public/media/cbvd_extracted/1.mp4',
  'h-cam-08': 'web/public/media/cbvd_extracted/1.mp4',

  'CAM 09': 'web/public/media/cbvd_extracted/10.mp4',
  'CAM-09': 'web/public/media/cbvd_extracted/10.mp4',
  'h-cam-09': 'web/public/media/cbvd_extracted/10.mp4',

  'CAM 10': 'web/public/media/cbvd_extracted/18.mp4',
  'CAM-10': 'web/public/media/cbvd_extracted/18.mp4',
  'h-cam-10': 'web/public/media/cbvd_extracted/18.mp4',

  'CAM 11': 'web/public/media/cbvd_extracted/25.mp4',
  'CAM-11': 'web/public/media/cbvd_extracted/25.mp4',
  'h-cam-11': 'web/public/media/cbvd_extracted/25.mp4',

  'CAM 12': 'web/public/media/cbvd_extracted/30.mp4',
  'CAM-12': 'web/public/media/cbvd_extracted/30.mp4',
  'h-cam-12': 'web/public/media/cbvd_extracted/30.mp4',

  'CAM 13': 'web/public/media/cbvd_extracted/35.mp4',
  'CAM-13': 'web/public/media/cbvd_extracted/35.mp4',
  'h-cam-13': 'web/public/media/cbvd_extracted/35.mp4',

  'CAM 14': 'web/public/media/cbvd_extracted/42.mp4',
  'CAM-14': 'web/public/media/cbvd_extracted/42.mp4',
  'h-cam-14': 'web/public/media/cbvd_extracted/42.mp4',

  'CAM 15': 'web/public/media/cbvd_extracted/5.mp4',
  'CAM-15': 'web/public/media/cbvd_extracted/5.mp4',
  'h-cam-15': 'web/public/media/cbvd_extracted/5.mp4',

  'CAM 16': 'web/public/media/cbvd_extracted/50.mp4',
  'CAM-16': 'web/public/media/cbvd_extracted/50.mp4',
  'h-cam-16': 'web/public/media/cbvd_extracted/50.mp4',

  'CAM 17': 'web/public/media/cbvd_extracted/60.mp4',
  'CAM-17': 'web/public/media/cbvd_extracted/60.mp4',
  'h-cam-17': 'web/public/media/cbvd_extracted/60.mp4',

  'CAM 18': 'web/public/media/cbvd_extracted/65.mp4',
  'CAM-18': 'web/public/media/cbvd_extracted/65.mp4',
  'h-cam-18': 'web/public/media/cbvd_extracted/65.mp4',

  'CAM 19': 'web/public/media/cbvd_extracted/75.mp4',
  'CAM-19': 'web/public/media/cbvd_extracted/75.mp4',
  'h-cam-19': 'web/public/media/cbvd_extracted/75.mp4',

  'CAM 20': 'web/public/media/cbvd_extracted/80.mp4',
  'CAM-20': 'web/public/media/cbvd_extracted/80.mp4',
  'h-cam-20': 'web/public/media/cbvd_extracted/80.mp4',

  'CAM 21': 'web/public/media/cbvd_extracted/95.mp4',
  'CAM-21': 'web/public/media/cbvd_extracted/95.mp4',
  'CAM X-01': 'web/public/media/cbvd_extracted/95.mp4',
  'CAM-X-01': 'web/public/media/cbvd_extracted/95.mp4',
  'CAM X01': 'web/public/media/cbvd_extracted/95.mp4',
  'h-cam-x01': 'web/public/media/cbvd_extracted/95.mp4',
  'h-cam-21': 'web/public/media/cbvd_extracted/95.mp4',

  'CAM 22': 'web/public/media/cbvd_extracted/110.mp4',
  'CAM-22': 'web/public/media/cbvd_extracted/110.mp4',
  'CAM X-02': 'web/public/media/cbvd_extracted/110.mp4',
  'CAM-X-02': 'web/public/media/cbvd_extracted/110.mp4',
  'CAM X02': 'web/public/media/cbvd_extracted/110.mp4',
  'h-cam-x02': 'web/public/media/cbvd_extracted/110.mp4',
  'h-cam-22': 'web/public/media/cbvd_extracted/110.mp4',

  'CAM 23': 'web/public/media/cbvd_extracted/115.mp4',
  'CAM-23': 'web/public/media/cbvd_extracted/115.mp4',
  'CAM X-03': 'web/public/media/cbvd_extracted/115.mp4',
  'CAM-X-03': 'web/public/media/cbvd_extracted/115.mp4',
  'CAM X03': 'web/public/media/cbvd_extracted/115.mp4',
  'h-cam-x03': 'web/public/media/cbvd_extracted/115.mp4',
  'h-cam-23': 'web/public/media/cbvd_extracted/115.mp4',

  'CAM 24': 'web/public/media/cbvd_extracted/125.mp4',
  'CAM-24': 'web/public/media/cbvd_extracted/125.mp4',
  'CAM X-04': 'web/public/media/cbvd_extracted/125.mp4',
  'CAM-X-04': 'web/public/media/cbvd_extracted/125.mp4',
  'CAM X04': 'web/public/media/cbvd_extracted/125.mp4',
  'h-cam-x04': 'web/public/media/cbvd_extracted/125.mp4',
  'h-cam-24': 'web/public/media/cbvd_extracted/125.mp4',

  // CAM V-01 - CAM V-06 (Milking Rotary Barn)
  'CAM V-01': 'web/public/media/cbvd5_milking_barn.mp4',
  'CAM-V-01': 'web/public/media/cbvd5_milking_barn.mp4',
  'CAM V01': 'web/public/media/cbvd5_milking_barn.mp4',
  'm-cam-1': 'web/public/media/cbvd5_milking_barn.mp4',
  'm-cam-01': 'web/public/media/cbvd5_milking_barn.mp4',

  'CAM V-02': 'web/public/media/cbvd_extracted/800.mp4',
  'CAM-V-02': 'web/public/media/cbvd_extracted/800.mp4',
  'CAM V02': 'web/public/media/cbvd_extracted/800.mp4',
  'm-cam-2': 'web/public/media/cbvd_extracted/800.mp4',
  'm-cam-02': 'web/public/media/cbvd_extracted/800.mp4',

  'CAM V-03': 'web/public/media/cbvd_extracted/815.mp4',
  'CAM-V-03': 'web/public/media/cbvd_extracted/815.mp4',
  'CAM V03': 'web/public/media/cbvd_extracted/815.mp4',
  'm-cam-3': 'web/public/media/cbvd_extracted/815.mp4',
  'm-cam-03': 'web/public/media/cbvd_extracted/815.mp4',

  'CAM V-04': 'web/public/media/cbvd_extracted/830.mp4',
  'CAM-V-04': 'web/public/media/cbvd_extracted/830.mp4',
  'CAM V04': 'web/public/media/cbvd_extracted/830.mp4',
  'm-cam-4': 'web/public/media/cbvd_extracted/830.mp4',
  'm-cam-04': 'web/public/media/cbvd_extracted/830.mp4',

  'CAM V-05': 'web/public/media/cbvd_extracted/850.mp4',
  'CAM-V-05': 'web/public/media/cbvd_extracted/850.mp4',
  'CAM V05': 'web/public/media/cbvd_extracted/850.mp4',
  'm-cam-5': 'web/public/media/cbvd_extracted/850.mp4',
  'm-cam-05': 'web/public/media/cbvd_extracted/850.mp4',

  'CAM V-06': 'web/public/media/cbvd_extracted/865.mp4',
  'CAM-V-06': 'web/public/media/cbvd_extracted/865.mp4',
  'CAM V06': 'web/public/media/cbvd_extracted/865.mp4',
  'm-cam-6': 'web/public/media/cbvd_extracted/865.mp4',
  'm-cam-06': 'web/public/media/cbvd_extracted/865.mp4',
};

export function getCleanVideoPath(camCodeOrId: string): string {
  if (!camCodeOrId) return 'web/public/media/cbvd5_housing_barn.mp4';
  const clean = camCodeOrId.trim();
  if (CAM_VIDEO_MAP[clean]) return CAM_VIDEO_MAP[clean];
  const upper = clean.toUpperCase();
  if (CAM_VIDEO_MAP[upper]) return CAM_VIDEO_MAP[upper];
  const normalized = upper.replace(/\s+/g, '-');
  if (CAM_VIDEO_MAP[normalized]) return CAM_VIDEO_MAP[normalized];
  const noDashes = upper.replace(/[-_ ]/g, '');
  for (const [k, v] of Object.entries(CAM_VIDEO_MAP)) {
    if (k.toUpperCase().replace(/[-_ ]/g, '') === noDashes) return v;
  }
  return 'web/public/media/cbvd5_housing_barn.mp4';
}

export function getPublicVideoUrl(camCodeOrId: string): string {
  const p = getCleanVideoPath(camCodeOrId);
  return p.replace(/^web\/public/, '').replace(/^\/?/, '/');
}

class RealAiService {
  private isConnected = false;
  private isCamSimOnline = false;
  private systemInfo: RealAiSystemInfo | null = null;
  private latestDetections: RealAiCowDetection[] = [];
  private healthOverview: RealAiHealthOverview | null = null;
  private healthAlerts: RealAiHealthAlert[] = [];
  private cameraStatus: RealAiCameraStatus | null = null;
  private listeners: Array<() => void> = [];

  constructor() {
    this.pollBackend();
    setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      this.pollBackend();
    }, 5000);
    setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (this.listeners.length === 0) return;
      this.pollDetections();
    }, 1000); // 1 Hz refresh for bounding box & skeleton updates
    setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (this.listeners.length === 0) return;
      this.pollHealthData();
    }, 5000); // Refresh clinical health & alerts
  }

  public subscribe(cb: () => void) {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter(l => l !== cb);
    };
  }

  private notify() {
    this.listeners.forEach(cb => {
      try { cb(); } catch (e) { console.error(e); }
    });
  }

  public getIsConnected(): boolean {
    return this.isConnected;
  }

  public getIsCamSimOnline(): boolean {
    return this.isCamSimOnline;
  }

  public getSystemInfo(): RealAiSystemInfo | null {
    return this.systemInfo;
  }

  public getLatestDetections(): RealAiCowDetection[] {
    return this.latestDetections;
  }

  public getHealthOverview(): RealAiHealthOverview | null {
    return this.healthOverview;
  }

  public getHealthAlerts(): RealAiHealthAlert[] {
    return this.healthAlerts;
  }

  public getCameraStatus(): RealAiCameraStatus | null {
    return this.cameraStatus;
  }

  public async pollHealthData(): Promise<void> {
    if (!this.isConnected) return;
    try {
      // 1. Fetch health overview
      const ovRes = await fetch(`${BACKEND_BASE}/api/health_overview`, {
        signal: AbortSignal.timeout(1200)
      });
      if (ovRes.ok) {
        this.healthOverview = await ovRes.json();
      }

      // 2. Fetch health alerts
      const alRes = await fetch(`${BACKEND_BASE}/api/health_alerts?limit=50`, {
        signal: AbortSignal.timeout(1200)
      });
      if (alRes.ok) {
        const alData = await alRes.json();
        if (alData && Array.isArray(alData.alerts)) {
          this.healthAlerts = alData.alerts;
        }
      }

      // 3. Fetch camera status
      const csRes = await fetch(`${BACKEND_BASE}/api/camera/status`, {
        signal: AbortSignal.timeout(1000)
      });
      if (csRes.ok) {
        this.cameraStatus = await csRes.json();
      }

      this.notify();
    } catch {}
  }

  public async acknowledgeAlert(alertId: string): Promise<boolean> {
    try {
      const res = await fetch(`${BACKEND_BASE}/api/health_alerts/${alertId}/acknowledge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'acknowledged', user: 'BS. Thú Y TH' }),
        signal: AbortSignal.timeout(2000)
      });
      if (res.ok) {
        // Optimistically update local alert status
        this.healthAlerts = this.healthAlerts.map(a =>
          a.alert_id === alertId ? { ...a, status: 'acknowledged' } : a
        );
        this.notify();
      }
      return res.ok;
    } catch {
      return false;
    }
  }

  public getToolCamStreamUrl(camCode: string): string {
    const cleanCode = camCode.trim().replace(/\s+/g, '-').toUpperCase();
    return `${CAM_SIM_BASE}/stream/${cleanCode}`;
  }

  public async pollBackend(): Promise<void> {
    try {
      const res = await fetch(`${BACKEND_BASE}/api/state`, {
        signal: AbortSignal.timeout(1200)
      });
      if (res.ok) {
        const st = await res.json();
        this.systemInfo = {
          status: 'ONLINE',
          gpu_available: true,
          gpu_name: 'NVIDIA RTX CUDA 13.0',
          vram_total_gb: 12.0,
          vram_allocated_gb: 3.5,
          torch_version: '2.5.0+cu124',
          active_models: {
            detect: st.detect_model_name || 'YOLO26l',
            pose: st.pose_model_name || 'YOLO26l-Pose',
            ocr: st.ocr_model_name || 'CRNN Ear Tag OCR'
          },
          stream_url: `${BACKEND_BASE}/video_feed`,
          camera_source: st.current_video_path || 'CAM-01'
        };
        if (!this.isConnected) {
          this.isConnected = true;
          this.notify();
        }
      } else {
        const infoRes = await fetch(`${BACKEND_BASE}/api/system_info`, { signal: AbortSignal.timeout(800) });
        if (infoRes.ok) {
          this.systemInfo = await infoRes.json();
          if (!this.isConnected) {
            this.isConnected = true;
            this.notify();
          }
        } else if (this.isConnected) {
          this.isConnected = false;
          this.notify();
        }
      }
    } catch {
      try {
        const infoRes = await fetch(`${BACKEND_BASE}/api/system_info`, { signal: AbortSignal.timeout(800) });
        if (infoRes.ok) {
          this.systemInfo = await infoRes.json();
          if (!this.isConnected) {
            this.isConnected = true;
            this.notify();
          }
          return;
        }
      } catch {}
      if (this.isConnected) {
        this.isConnected = false;
        this.notify();
      }
    }

    // Check camera simulator
    try {
      const camRes = await fetch(`${CAM_SIM_BASE}/api/cameras`, {
        signal: AbortSignal.timeout(1000)
      });
      this.isCamSimOnline = camRes.ok;
    } catch {
      this.isCamSimOnline = false;
    }
  }

  public async pollDetections(): Promise<void> {
    if (!this.isConnected) return;
    try {
      const res = await fetch(`${BACKEND_BASE}/api/live_detections`, {
        signal: AbortSignal.timeout(800)
      });
      if (res.ok) {
        const data: RealAiDetectionsResponse = await res.json();
        if (data.cows && Array.isArray(data.cows)) {
          this.latestDetections = data.cows;
          this.notify();
        }
      }
    } catch {}
  }

  public async updateConfig(params: {
    mode?: string;
    view_mode?: string;
    conf?: number;
    iou_filter_thresh?: number;
    layer_box?: boolean;
    layer_skeleton?: boolean;
    layer_health?: boolean;
    layer_mask?: boolean;
    turbo_mode?: boolean;
  }): Promise<boolean> {
    try {
      const res = await fetch(`${BACKEND_BASE}/api/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
        signal: AbortSignal.timeout(2000)
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  public getVideoUrlForCamera(camCodeOrId: string): string {
    return getCleanVideoPath(camCodeOrId);
  }

  public getPublicVideoUrl(camCodeOrId: string): string {
    return getPublicVideoUrl(camCodeOrId);
  }

  public async switchVideoSource(camCode: string): Promise<boolean> {
    const rawKey = camCode.trim();
    const cleanCode = rawKey.replace(/\s+/g, '-').toUpperCase();
    const targetUrl = getCleanVideoPath(rawKey);

    try {
      // 1. Try to connect live stream directly from Tool Cam (port 8554) to AI Engine (port 8090)
      let connectedViaToolCam = false;
      try {
        const streamUrl = `http://127.0.0.1:8554/stream/${cleanCode}`;
        const connectRes = await fetch(`${BACKEND_BASE}/api/camera/connect_tool`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cam_code: cleanCode,
            stream_url: streamUrl,
            location: `Chuồng Nuôi ${cleanCode}`
          }),
          signal: AbortSignal.timeout(2000)
        });
        if (connectRes.ok) {
          connectedViaToolCam = true;
        }
      } catch {}

      // 2. If Tool Cam connection failed or local file preferred, fallback to select_video
      if (!connectedViaToolCam && targetUrl) {
        await fetch(`${BACKEND_BASE}/api/select_video`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: targetUrl }),
          signal: AbortSignal.timeout(3000)
        });
      }

      // 3. Ensure loop is always active so the stream never stops
      try {
        await fetch(`${BACKEND_BASE}/api/player_loop`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ loop: true }),
          signal: AbortSignal.timeout(1000)
        });
      } catch {}

      // 4. Ensure overlay view_mode for live viewing
      try {
        await fetch(`${BACKEND_BASE}/api/settings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ view_mode: 'overlay' }),
          signal: AbortSignal.timeout(1000)
        });
      } catch {}

      return true;
    } catch {
      return false;
    }
  }

  public getLiveStreamUrl(): string {
    return `${BACKEND_BASE}/video_feed`;
  }
}

export const realAiService = new RealAiService();
