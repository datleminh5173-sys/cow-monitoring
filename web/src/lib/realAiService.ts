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

const BACKEND_BASE = 'http://localhost:8090';
const CAM_SIM_BASE = 'http://localhost:8554';

class RealAiService {
  private isConnected = false;
  private isCamSimOnline = false;
  private systemInfo: RealAiSystemInfo | null = null;
  private latestDetections: RealAiCowDetection[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.pollBackend();
    setInterval(() => this.pollBackend(), 3000);
    setInterval(() => this.pollDetections(), 400); // 2.5 Hz refresh for bounding box & skeleton updates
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

  public async pollBackend(): Promise<void> {
    try {
      const res = await fetch(`${BACKEND_BASE}/api/system_info`, {
        signal: AbortSignal.timeout(1200)
      });
      if (res.ok) {
        const data: RealAiSystemInfo = await res.json();
        this.systemInfo = data;
        if (!this.isConnected) {
          this.isConnected = true;
          this.notify();
        }
      } else {
        if (this.isConnected) {
          this.isConnected = false;
          this.notify();
        }
      }
    } catch {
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

  public async switchVideoSource(camCode: string): Promise<boolean> {
    const camStreamMap: Record<string, string> = {
      'CAM-01': 'http://localhost:8554/stream/CAM-01',
      'CAM 01': 'http://localhost:8554/stream/CAM-01',
      'CAM-02': 'http://localhost:8554/stream/CAM-02',
      'CAM 02': 'http://localhost:8554/stream/CAM-02',
      'CAM-03': 'http://localhost:8554/stream/CAM-03',
      'CAM 03': 'http://localhost:8554/stream/CAM-03',
      'CAM-04': 'http://localhost:8554/stream/CAM-04',
      'CAM 04': 'http://localhost:8554/stream/CAM-04',
      'CAM-05': 'http://localhost:8554/stream/CAM-05',
      'CAM 05': 'http://localhost:8554/stream/CAM-05',
      'CAM-06': 'http://localhost:8554/stream/CAM-06',
      'CAM 06': 'http://localhost:8554/stream/CAM-06',
      'CAM-07': 'http://localhost:8554/stream/CAM-07',
      'CAM 07': 'http://localhost:8554/stream/CAM-07',
      'CAM-08': 'http://localhost:8554/stream/CAM-08',
      'CAM 08': 'http://localhost:8554/stream/CAM-08',
    };

    const targetUrl = camStreamMap[camCode] || camStreamMap[camCode.toUpperCase()];
    if (!targetUrl) return false;

    try {
      const res = await fetch(`${BACKEND_BASE}/api/select_video`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: targetUrl }),
        signal: AbortSignal.timeout(3000)
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  public getLiveStreamUrl(): string {
    return `${BACKEND_BASE}/video_feed`;
  }
}

export const realAiService = new RealAiService();

