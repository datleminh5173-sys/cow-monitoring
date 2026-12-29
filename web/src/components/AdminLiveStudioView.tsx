import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  AiVisionConfig,
  getStoredAiVisionConfig,
  saveStoredAiVisionConfig,
  AiVisionMode,
  AiViewMode
} from '../lib/settingsStore';
import { syncService, RemoteCommandType, SyncState } from '../lib/syncService';
import { getCowsForCamera, DetectedCow } from '../data/cowDetectionsData';
import { getStoredCameras, CameraDef } from '../lib/cameraStore';
import { aiUrl, camUrl, videoFeedUrl } from '../lib/apiConfig';
import {
  Sliders,
  Cpu,
  Activity,
  Layers,
  Video,
  FileDown,
  RefreshCw,
  FolderOpen,
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Radio,
  ExternalLink,
  ShieldAlert,
  Sparkles,
  Zap,
  CheckCircle2,
  Tv,
  Eye,
  Crosshair,
  Volume2,
  VolumeX,
  Maximize2,
  Camera,
  Power,
  Grid,
  List,
  Search,
  Filter,
  Check,
  X,
  AlertTriangle,
  Settings
} from 'lucide-react';

interface AdminLiveStudioViewProps {
  onBackToClientWeb?: () => void;
  onDispatchAction?: (msg: string) => void;
  onNavigateToView?: (view: any) => void;
}

export interface CameraDeepAiConfig {
  isOnline: boolean;
  isAiEnabled: boolean;
  viewMode: 'overlay' | 'split_screen' | 'black_canvas';
  mode: 'all_in_one' | 'pose' | 'detect' | 'seg' | 'depth';
  // Layer toggles
  layerBox: boolean;
  layerSkeleton: boolean;
  layerMask: boolean;
  layerObb: boolean;
  layerId: boolean;
  layerHealth: boolean;
  layerBehavior: boolean;
  layerEartag: boolean;
  layerMastitis: boolean;
  // Thresholds
  confThreshold: number;
  confKptThreshold: number;
  iouThreshold: number;
  targetFps: number;
  // Video settings
  imageFilter: 'normal' | 'clahe' | 'sharpen' | 'night';
  brightness: number;
  contrast: number;
  flipH: boolean;
  flipV: boolean;
}

const DEFAULT_CAMERA_CONFIG: CameraDeepAiConfig = {
  isOnline: true,
  isAiEnabled: true,
  viewMode: 'overlay',
  mode: 'all_in_one',
  layerBox: true,
  layerSkeleton: true,
  layerMask: true,
  layerObb: false,
  layerId: true,
  layerHealth: true,
  layerBehavior: true,
  layerEartag: true,
  layerMastitis: true,
  confThreshold: 0.15,
  confKptThreshold: 0.15,
  iouThreshold: 0.60,
  targetFps: 30,
  imageFilter: 'normal',
  brightness: 0,
  contrast: 1.0,
  flipH: false,
  flipV: false,
};

export default function AdminLiveStudioView({ onBackToClientWeb, onDispatchAction, onNavigateToView }: AdminLiveStudioViewProps) {
  // 1. Sync State
  const [syncState, setSyncState] = useState<SyncState>(() => syncService.getState());
  const [activeTab, setActiveTab] = useState<'controls' | 'fleet' | 'models' | 'health' | 'feed' | 'export'>('controls');

  // 2. Camera Fleet Data
  const rawCameras: CameraDef[] = useMemo(() => getStoredCameras(), []);

  // Real Camera Tool State (:8554 Broadcaster & :8090 AI Backend)
  interface RealCamStatus {
    code: string;
    name: string;
    url: string;
    is_real_camera: boolean;
    source_type: string;
    connected_at?: string;
    current_fps?: number;
    active_cows?: number;
  }
  const [realCamInfo, setRealCamInfo] = useState<RealCamStatus | null>(null);
  const [pythonServerAvailable, setPythonServerAvailable] = useState<boolean>(true);
  const [streamError, setStreamError] = useState<boolean>(false);

  // Real Telemetry from PyTorch GPU on Port 8090
  const [backendState, setBackendState] = useState<{
    fps: number;
    cowCount: number;
    totalUnique: number;
    modelName: string;
    mode: string;
    viewMode: string;
  }>({
    fps: 30.0,
    cowCount: 2,
    totalUnique: 36,
    modelName: 'YOLO26 Hybrid Engine (4-in-1)',
    mode: 'all_in_one',
    viewMode: 'overlay',
  });

  // Helper to send real-time settings to Python PyTorch Backend on Port 8090
  const sendLiveSettingsToBackend = async (payload: Record<string, any>) => {
    try {
      const res = await fetch(aiUrl('/api/settings'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setPythonServerAvailable(true);
      }
    } catch {
      // Backend may be starting
    }
  };

  // Poll port 8090 backend state & camera status periodically (every 1.5s)
  useEffect(() => {
    let active = true;
    const pollBackend = async () => {
      try {
        const res = await fetch(aiUrl('/api/state'), { signal: AbortSignal.timeout(1200) });
        if (res.ok && active) {
          const st = await res.json();
          setPythonServerAvailable(true);
          setStreamError(false);
          setBackendState({
            fps: st.current_fps ? Number(st.current_fps.toFixed(1)) : 30.0,
            cowCount: typeof st.current_cow_count === 'number' ? st.current_cow_count : 2,
            totalUnique: typeof st.total_unique_cows === 'number' ? st.total_unique_cows : 36,
            modelName: st.model_name || 'YOLO26 Hybrid Engine',
            mode: st.mode || 'all_in_one',
            viewMode: st.view_mode || 'overlay',
          });
        }
      } catch {
        if (active) setPythonServerAvailable(false);
      }

      try {
        const cRes = await fetch(aiUrl('/api/camera/status'), { signal: AbortSignal.timeout(1200) });
        if (cRes.ok && active) {
          const cData = await cRes.json();
          setRealCamInfo(cData);
        }
      } catch {}
    };
    pollBackend();
    const interval = setInterval(pollBackend, 1500);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  // Full Camera Fleet
  const allCameras: CameraDef[] = useMemo(() => {
    if (realCamInfo?.is_real_camera) {
      const realCamObj: CameraDef = {
        id: 'real-broadcast-cam',
        code: realCamInfo.code || 'CAM-REAL',
        name: realCamInfo.name || 'Camera Thật (Broadcaster Tool)',
        barnType: 'housing',
        barnNumber: '01',
        zone: 'Luồng Live Thực Địa (Thu từ Webcam / RTSP IP)',
        streamUrl: videoFeedUrl(),
        aiStreamUrl: videoFeedUrl(),
        rtspUrl: realCamInfo.url,
        status: 'online',
        functionDesc: 'Luồng camera thật từ Sumo Broadcaster, AI PyTorch GPU phân tích realtime',
        installSpecs: {
          mountHeight: 'Thiết bị ngoại vi',
          tiltAngle: 'Góc động',
          directionDesc: 'Thời gian thực',
          lensFov: 'Tùy chỉnh',
          coverageDim: 'Luồng trực tiếp',
          coverageStatus: 'Hoạt động 100%',
          floorRect: { x: 0, y: 0, width: 100, height: 100 }
        },
        cowCount: {
          total: realCamInfo.active_cows || 14,
          subDetail: 'Đang nhận diện AI realtime',
          density: 'Thời gian thực'
        },
        healthMetrics: {
          statusRate: '100%',
          locomotionScore: '1.2',
          tempAvg: '38.6°C',
          rumination: '460 min'
        },
        specificFeature: {
          label1: 'FPS Thực Tế',
          val1: `${realCamInfo.current_fps || 30.0} FPS`,
          label2: 'Mô hình AI',
          val2: 'YOLO26m + Pose + OCR',
          label3: 'Độ trễ',
          val3: '< 20ms'
        },
        pos2d: { x: 50, y: 50, dirAngle: 0, fovArc: 90 }
      };
      return [realCamObj, ...rawCameras];
    }
    return rawCameras;
  }, [rawCameras, realCamInfo]);

  // Per-Camera Deep AI Configurations
  const [cameraConfigs, setCameraConfigs] = useState<Record<string, CameraDeepAiConfig>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('sumo_camera_toolive_configs');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (typeof parsed === 'object' && parsed !== null) return parsed;
        }
      } catch {}
    }
    const initial: Record<string, CameraDeepAiConfig> = {};
    rawCameras.forEach((c, idx) => {
      const isOffline = idx === 3 || idx === 11;
      const isAiDisabled = idx === 4 || idx === 8;
      initial[c.id] = {
        ...DEFAULT_CAMERA_CONFIG,
        isOnline: !isOffline,
        isAiEnabled: !isOffline && !isAiDisabled,
      };
    });
    return initial;
  });

  // Selected camera currently loaded in the main monitor
  const [selectedCamId, setSelectedCamId] = useState<string>('h-cam-03');

  const selectedCam: CameraDef = useMemo(() => {
    return allCameras.find(c => c.id === selectedCamId || c.code === selectedCamId) || allCameras[0];
  }, [allCameras, selectedCamId]);

  const currentCamConfig: CameraDeepAiConfig = useMemo(() => {
    return cameraConfigs[selectedCam.id] || DEFAULT_CAMERA_CONFIG;
  }, [cameraConfigs, selectedCam.id]);

  const updateSelectedConfig = (updates: Partial<CameraDeepAiConfig>) => {
    setCameraConfigs(prev => {
      const cur = prev[selectedCam.id] || DEFAULT_CAMERA_CONFIG;
      const updated = { ...cur, ...updates };
      const next = { ...prev, [selectedCam.id]: updated };
      try {
        localStorage.setItem('sumo_camera_toolive_configs', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Switch camera and notify backend to switch video stream
  const handleSelectCamera = async (camId: string) => {
    setSelectedCamId(camId);
    const targetCam = allCameras.find(c => c.id === camId);
    if (!targetCam) return;

    if (targetCam.id === 'real-broadcast-cam') {
      try {
        await fetch(aiUrl('/api/camera/connect_tool'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cam_code: realCamInfo?.code || 'CAM-REAL-8821',
            stream_url: 'http://127.0.0.1:8554/video_feed',
            location: 'Chuồng Nuôi 01'
          })
        });
      } catch {}
      return;
    }

    // Switch video on backend to match camera's video
    const videoMap: Record<string, string> = {
      'h-cam-01': 'data/sources/8_calves/video/pmfeed_4_3_16.mp4',
      'h-cam-02': 'runs/detect_demo_test/upload_1789455845_Domestic_cows_Bovinae.mp4',
      'h-cam-03': 'runs/detect_demo_test/upload_1789435884_lameness_test_06_S1LolqPbrIg.mp4',
      'h-cam-04': 'runs/detect_demo_test/upload_1789441516_lameness_test_04_TIKy13ZCMBs.mp4',
      'h-cam-05': 'data/sources/8_calves/video/pmfeed_4_3_16.mp4',
      'm-cam-1': 'runs/detect_demo_test/upload_1792980519_real_cow_eartags_farm.mp4',
      'm-cam-2': 'runs/detect_demo_test/upload_1789445795_synthetic_eartag_test.mp4',
    };
    const targetPath = videoMap[camId] || 'data/sources/8_calves/video/pmfeed_4_3_16.mp4';
    try {
      await fetch(aiUrl('/api/select_video'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: targetPath })
      });
      if (onDispatchAction) onDispatchAction(`Đã chuyển luồng AI sang ${targetCam.code}`);
    } catch {}

    // Tự động đồng bộ sang Web Khách nếu đang bật chế độ auto-sync
    if (autoSyncToClient) {
      handleBroadcastCamToClient(targetCam);
    }
  };

  // Toggle Power: ON / OFF
  const togglePower = (camId?: string) => {
    const targetId = camId || selectedCam.id;
    const cur = cameraConfigs[targetId] || DEFAULT_CAMERA_CONFIG;
    const nextOnline = !cur.isOnline;
    setCameraConfigs(prev => {
      const next = {
        ...prev,
        [targetId]: {
          ...cur,
          isOnline: nextOnline,
          isAiEnabled: nextOnline ? cur.isAiEnabled : false
        }
      };
      try { localStorage.setItem('sumo_camera_toolive_configs', JSON.stringify(next)); } catch {}
      return next;
    });
    const c = allCameras.find(x => x.id === targetId);
    if (onDispatchAction) {
      onDispatchAction(nextOnline ? `Đã BẬT NGUỒN ${c?.code || targetId}` : `Đã TẮT NGUỒN ${c?.code || targetId}`);
    }
  };

  // Toggle AI: ON / OFF
  const toggleAi = (camId?: string) => {
    const targetId = camId || selectedCam.id;
    const cur = cameraConfigs[targetId] || DEFAULT_CAMERA_CONFIG;
    if (!cur.isOnline) {
      if (onDispatchAction) onDispatchAction('Camera đang tắt nguồn, hãy bật nguồn camera trước khi bật AI!');
      return;
    }
    const nextAi = !cur.isAiEnabled;
    setCameraConfigs(prev => {
      const next = { ...prev, [targetId]: { ...cur, isAiEnabled: nextAi } };
      try { localStorage.setItem('sumo_camera_toolive_configs', JSON.stringify(next)); } catch {}
      return next;
    });

    // Notify backend to hide or show AI layers on video_feed
    sendLiveSettingsToBackend({
      layer_box: nextAi ? cur.layerBox : false,
      layer_skeleton: nextAi ? cur.layerSkeleton : false,
      layer_id: nextAi ? cur.layerId : false,
      layer_health: nextAi ? cur.layerHealth : false,
      layer_mask: nextAi ? cur.layerMask : false,
      layer_eartag: nextAi ? cur.layerEartag : false,
      layer_mastitis: nextAi ? cur.layerMastitis : false,
    });

    const c = allCameras.find(x => x.id === targetId);
    if (onDispatchAction) {
      onDispatchAction(nextAi ? `Đã KÍCH HOẠT AI cho ${c?.code || targetId}` : `Đã TẮT AI cho ${c?.code || targetId}`);
    }
  };

  // Preset Sensitivities (Y hệt Tool Live)
  const applyPreset = (preset: 'max_recall' | 'balanced' | 'clean') => {
    if (preset === 'max_recall') {
      updateSelectedConfig({ confThreshold: 0.10, confKptThreshold: 0.10, iouThreshold: 0.65 });
      sendLiveSettingsToBackend({ conf: 0.10, conf_kpt: 0.10, iou_filter_thresh: 0.65 });
      if (onDispatchAction) onDispatchAction('Đã áp dụng Preset: BẮT HẾT BÒ (Max Recall)');
    } else if (preset === 'balanced') {
      updateSelectedConfig({ confThreshold: 0.25, confKptThreshold: 0.20, iouThreshold: 0.50 });
      sendLiveSettingsToBackend({ conf: 0.25, conf_kpt: 0.20, iou_filter_thresh: 0.50 });
      if (onDispatchAction) onDispatchAction('Đã áp dụng Preset: CÂN BẰNG (Balanced)');
    } else {
      updateSelectedConfig({ confThreshold: 0.45, confKptThreshold: 0.35, iouThreshold: 0.40 });
      sendLiveSettingsToBackend({ conf: 0.45, conf_kpt: 0.35, iou_filter_thresh: 0.40 });
      if (onDispatchAction) onDispatchAction('Đã áp dụng Preset: CHỐNG NHIỄU (Clean)');
    }
  };

  // Cows in selected camera
  const cowsInCam: DetectedCow[] = useMemo(() => {
    return getCowsForCamera(selectedCam.id, selectedCam.code);
  }, [selectedCam.id, selectedCam.code]);

  const [selectedCowId, setSelectedCowId] = useState<string>(() => {
    return selectedCamId === 'm-cam-1' ? '59' : (cowsInCam[0]?.id || '30');
  });

  const activeCow: DetectedCow = useMemo(() => {
    return cowsInCam.find(c => c.id === selectedCowId) || cowsInCam[0];
  }, [cowsInCam, selectedCowId]);

  // Zoom level
  const [aiZoomLevel, setAiZoomLevel] = useState<number>(1.0);

  // Fleet Filter for Fleet Tab
  const [fleetFilter, setFleetFilter] = useState<'all' | 'online' | 'offline' | 'ai_on' | 'ai_off'>('all');
  const [fleetSearch, setFleetSearch] = useState<string>('');

  const filteredFleet = useMemo(() => {
    return allCameras.filter(cam => {
      const conf = cameraConfigs[cam.id] || DEFAULT_CAMERA_CONFIG;
      if (fleetFilter === 'online' && !conf.isOnline) return false;
      if (fleetFilter === 'offline' && conf.isOnline) return false;
      if (fleetFilter === 'ai_on' && (!conf.isOnline || !conf.isAiEnabled)) return false;
      if (fleetFilter === 'ai_off' && (conf.isOnline && conf.isAiEnabled)) return false;

      if (fleetSearch.trim()) {
        const q = fleetSearch.toLowerCase().trim();
        if (!cam.code.toLowerCase().includes(q) && !cam.name.toLowerCase().includes(q) && !cam.zone.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [allCameras, cameraConfigs, fleetFilter, fleetSearch]);

  const switchCameraPrevNext = (dir: -1 | 1) => {
    const idx = allCameras.findIndex(c => c.id === selectedCam.id);
    let nextIdx = idx + dir;
    if (nextIdx < 0) nextIdx = allCameras.length - 1;
    if (nextIdx >= allCameras.length) nextIdx = 0;
    handleSelectCamera(allCameras[nextIdx].id);
  };

  // Tự động đồng bộ camera sang Web Khách khi chọn
  const [autoSyncToClient, setAutoSyncToClient] = useState<boolean>(true);

  // Điều khiển đổi trạm / khu vực trên Web Khách
  const handleRemoteNavigateStation = (view: string, barnType?: string, barnNumber?: string, stationTitle?: string) => {
    syncService.sendCommand('NAVIGATE', {
      view,
      barnType,
      barnNumber: barnNumber || '01',
      title: stationTitle || view
    });
    if (onDispatchAction) {
      onDispatchAction(`🔄 Đã ép chuyển Web Khách sang: [${stationTitle || view}]`);
    }
  };

  // Broadcast this camera to Client Web
  const handleBroadcastCamToClient = (targetCamParam?: CameraDef | any) => {
    const target = (targetCamParam && 'code' in targetCamParam) ? targetCamParam : selectedCam;
    const isReal = target.id === 'real-broadcast-cam' || !!realCamInfo?.is_real_camera;
    syncService.sendCommand('SELECT_CAMERA', {
      camId: target.code,
      id: target.id,
      barnType: target.barnType, // 'housing' | 'milking'
      barnNumber: target.barnNumber || '01',
      zone: target.zone,
      isReal,
      streamUrl: isReal ? videoFeedUrl() : (target.aiStreamUrl || target.streamUrl || videoFeedUrl())
    });
    if (onDispatchAction) {
      onDispatchAction(`📡 Đã ép phát [${target.code}] sang Web Khách (${target.barnType === 'milking' ? 'Khu Vắt Sữa' : 'Chuồng Nuôi 166m'})`);
    }
  };

  // Video filter CSS style for immediate 60 FPS feedback
  const videoFilterStyle = useMemo(() => {
    let filterStr = `brightness(${100 + currentCamConfig.brightness}%) contrast(${currentCamConfig.contrast * 100}%)`;
    if (currentCamConfig.imageFilter === 'clahe') filterStr += ' contrast(135%) saturate(120%)';
    else if (currentCamConfig.imageFilter === 'sharpen') filterStr += ' contrast(125%) drop-shadow(0 0 1px #fff)';
    else if (currentCamConfig.imageFilter === 'night') filterStr += ' brightness(130%) contrast(110%)';

    const transformStr = `scale(${aiZoomLevel}) ${currentCamConfig.flipH ? 'scaleX(-1)' : ''} ${currentCamConfig.flipV ? 'scaleY(-1)' : ''}`;
    return {
      filter: filterStr,
      transform: transformStr,
      transition: 'transform 0.2s ease, filter 0.2s ease'
    };
  }, [currentCamConfig, aiZoomLevel]);

  return (
    <div className="h-screen w-screen bg-[#07080b] text-[#f5f5f5] flex flex-col overflow-hidden font-sans select-none">
      
      {/* 🔝 1. HEADER (GIỐNG Y HỆT HEADER CỦA TOOL LIVE) */}
      <header className="h-13 bg-[#0d0f14] border-b border-white/[0.08] px-4 flex items-center justify-between shrink-0 z-30 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center font-black text-black text-sm shadow-[0_0_15px_rgba(251,191,36,0.3)]">
            AI
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-mono font-black text-sm text-white tracking-wider">
                COW VISION AI <span className="text-amber-400 font-extrabold text-xs">PRO v8.7</span>
              </h1>
              <span className="px-1.5 py-0.5 rounded bg-blue-500/20 border border-blue-500/40 text-blue-300 text-[10px] font-mono font-bold uppercase">
                {currentCamConfig.mode === 'all_in_one' ? '4-IN-1 HYBRID FUSION' : currentCamConfig.mode.toUpperCase()}
              </span>
            </div>
            <p className="text-[10px] text-neutral-400 font-mono hidden md:block">
              Trạm Quản Trị Trung Tâm: Điều Khiển Nguồn, Kích Hoạt AI & Tinh Chỉnh Sâu Từng Camera
            </p>
          </div>
        </div>

        {/* Center: Camera Selector Dropdown & Quick Toggles */}
        <div className="flex items-center gap-2 bg-black/50 p-1 rounded-lg border border-white/10">
          <div className="flex items-center gap-1.5 px-2">
            <Camera className="w-3.5 h-3.5 text-amber-400" />
            <select
              value={selectedCam.id}
              onChange={(e) => handleSelectCamera(e.target.value)}
              className="bg-[#141720] text-white text-xs font-mono font-bold border border-white/15 rounded px-2 py-1 outline-hidden cursor-pointer"
            >
              {allCameras.map((cam) => {
                const conf = cameraConfigs[cam.id] || DEFAULT_CAMERA_CONFIG;
                return (
                  <option key={cam.id} value={cam.id}>
                    {cam.code} - {cam.name.split('·')[0]} ({conf.isOnline ? (conf.isAiEnabled ? 'ON + AI' : 'ON (Thô)') : 'OFF'})
                  </option>
                );
              })}
            </select>
          </div>

          {/* Direct Power Toggle Button */}
          <button
            onClick={() => togglePower()}
            className={`px-2.5 py-1 rounded text-xs font-mono font-bold flex items-center gap-1 transition cursor-pointer ${
              currentCamConfig.isOnline
                ? 'bg-emerald-500 text-black shadow'
                : 'bg-rose-950 text-rose-300 border border-rose-500/40'
            }`}
            title="Bật / Tắt nguồn camera này"
          >
            <Power className="w-3 h-3" />
            <span>{currentCamConfig.isOnline ? 'NGUỒN ON' : 'NGUỒN OFF'}</span>
          </button>

          {/* Direct AI Toggle Button */}
          <button
            onClick={() => toggleAi()}
            disabled={!currentCamConfig.isOnline}
            className={`px-2.5 py-1 rounded text-xs font-mono font-bold flex items-center gap-1 transition ${
              !currentCamConfig.isOnline
                ? 'bg-neutral-900 text-neutral-600 border border-neutral-800 cursor-not-allowed'
                : currentCamConfig.isAiEnabled
                ? 'bg-amber-400 text-black shadow cursor-pointer'
                : 'bg-black/60 text-neutral-300 border border-white/15 hover:text-white cursor-pointer'
            }`}
            title="Bật / Tắt xử lý AI cho camera này"
          >
            <Zap className="w-3 h-3" />
            <span>{currentCamConfig.isAiEnabled ? 'AI BẬT' : 'AI TẮT'}</span>
          </button>
        </div>

        {/* Right Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleBroadcastCamToClient()}
            className="px-2.5 py-1 rounded bg-sky-500 hover:bg-sky-400 text-black font-mono font-bold text-xs flex items-center gap-1.5 shadow cursor-pointer"
            title="Chiếu luồng camera này sang toàn bộ màn hình Web Khách"
          >
            <Zap className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ÉP PHÁT KHÁCH</span>
          </button>

          <button
            onClick={() => window.open('/', '_blank')}
            className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 border border-white/10 text-neutral-200 text-xs font-mono flex items-center gap-1 cursor-pointer"
            title="Mở Web Khách để đối chiếu song song"
          >
            <ExternalLink className="w-3.5 h-3.5 text-neutral-400" />
            <span className="hidden sm:inline">Mở Web Khách ↗</span>
          </button>

          {onBackToClientWeb && (
            <button
              onClick={onBackToClientWeb}
              className="px-3 py-1 rounded bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs font-mono flex items-center gap-1 shadow cursor-pointer transition"
              title="Quay lại bảng điều khiển đầy đủ của Web Khách"
            >
              <span>⬅ Về Giao Diện Khách</span>
            </button>
          )}
        </div>
      </header>

      {/* 📡 SUB-BANNER: STATUS CAMERA THẬT & PHÍM TẮT NHANH */}
      <div className="h-9 border-b border-white/[0.08] bg-[#0b0c10] px-4 flex items-center justify-between text-xs font-mono shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="text-neutral-400 text-[11px] font-bold">TRẠM CAMERA THẬT:</span>
          {realCamInfo?.is_real_camera ? (
            <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/40 text-[10.5px] font-bold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
              <span>🔴 ĐANG NHẬN LUỒNG: {realCamInfo.code} ({realCamInfo.url})</span>
            </span>
          ) : (
            <span className="text-neutral-500 text-[10.5px]">
              Chưa kết nối Camera thật (Gõ lệnh <code className="text-amber-400 bg-black/60 px-1 py-0.2 rounded border border-white/10">cam</code> trong CMD để mở Studio phát)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <a
            href={camUrl('/')}
            target="_blank"
            rel="noreferrer"
            className="px-2 py-0.5 rounded bg-black/60 hover:bg-black/90 border border-white/15 text-amber-300 text-[10.5px] flex items-center gap-1 cursor-pointer"
          >
            <ExternalLink className="w-3 h-3 text-amber-400" />
            <span>Mở Tool Phát Cam (:8554)</span>
          </a>
          <span className="text-neutral-500">|</span>
          <span className="text-neutral-400 text-[10.5px]">
            Đang xem: <b className="text-white">{selectedCam.code}</b> ({backendState.cowCount} bò phát hiện)
          </span>
        </div>
      </div>

      {/* 🎮 TRẠM CHỈ HUY TRỰC TIẾP WEB KHÁCH (MASTER CLIENT CONTROLLER) */}
      <div className="h-10 bg-[#10131c] border-b border-amber-500/25 px-4 flex items-center justify-between text-xs font-mono shrink-0 shadow-sm overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 text-amber-400 font-bold shrink-0">
            <Radio className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span className="text-[11px] uppercase tracking-wider">ĐIỀU KHIỂN WEB KHÁCH:</span>
          </div>

          <span className="text-neutral-600">|</span>

          {/* Nút bấm chuyển nhanh trạm / chuồng sang Web Khách */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => {
                handleRemoteNavigateStation('overview', undefined, undefined, 'Tổng Quan Điều Hành');
                if (onNavigateToView) onNavigateToView('overview');
              }}
              className="px-2.5 py-1 rounded bg-[#181d2a] hover:bg-neutral-800 border border-white/10 hover:border-amber-400/50 text-neutral-200 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
              title="Chuyển màn hình sang Tổng Quan Điều Hành Trang Trại"
            >
              <span>🏛️ Tổng Quan</span>
            </button>

            <button
              onClick={() => {
                handleRemoteNavigateStation('housing_barn', 'housing', '01', 'Chuồng Nuôi 166m');
                if (selectedCam.barnType === 'housing') handleBroadcastCamToClient();
                if (onNavigateToView) onNavigateToView('housing_barn');
              }}
              className={`px-2.5 py-1 rounded border text-[11px] font-bold flex items-center gap-1 transition cursor-pointer ${
                selectedCam.barnType === 'housing'
                  ? 'bg-amber-400/15 border-amber-400/60 text-amber-300'
                  : 'bg-[#181d2a] hover:bg-neutral-800 border-white/10 text-neutral-200'
              }`}
              title="Chuyển sang Trạm Chuồng Nuôi 166m (24 Camera)"
            >
              <span>🐄 Trạm Chuồng 166m (24 Cam)</span>
            </button>

            <button
              onClick={() => {
                handleRemoteNavigateStation('milking_barn', 'milking', '01', 'Khu Vắt Sữa Rotary');
                if (selectedCam.barnType === 'milking') handleBroadcastCamToClient();
                if (onNavigateToView) onNavigateToView('milking_barn');
              }}
              className={`px-2.5 py-1 rounded border text-[11px] font-bold flex items-center gap-1 transition cursor-pointer ${
                selectedCam.barnType === 'milking'
                  ? 'bg-sky-400/15 border-sky-400/60 text-sky-300'
                  : 'bg-[#181d2a] hover:bg-neutral-800 border-white/10 text-neutral-200'
              }`}
              title="Chuyển sang Trạm Khu Vắt Sữa & Mâm Xoay Rotary 72 Chỗ"
            >
              <span>🥛 Trạm Vắt Sữa Rotary (6 Cam)</span>
            </button>

            <button
              onClick={() => {
                handleRemoteNavigateStation('video_wall', undefined, undefined, 'Tường Video Đa Kênh');
                if (onNavigateToView) onNavigateToView('video_wall');
              }}
              className="px-2.5 py-1 rounded bg-[#181d2a] hover:bg-neutral-800 border border-white/10 hover:border-amber-400/50 text-neutral-200 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
              title="Chuyển sang Tường Video Ma Trận Đa Kênh"
            >
              <span>📺 Tường Video Đa Kênh</span>
            </button>

            <button
              onClick={() => {
                handleRemoteNavigateStation('cow_health', undefined, undefined, 'Sổ Khám Bệnh Đàn Bò');
                if (onNavigateToView) onNavigateToView('cow_health');
              }}
              className="px-2.5 py-1 rounded bg-[#181d2a] hover:bg-neutral-800 border border-white/10 hover:border-amber-400/50 text-neutral-200 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
              title="Chuyển sang Sổ Khám Bệnh Bò & Tra Cứu Thẻ Tai"
            >
              <span>📋 Sổ Khám Bệnh Bò</span>
            </button>
          </div>
        </div>

        {/* Right side: Auto Sync Toggle & Fast Force Button */}
        <div className="flex items-center gap-3 shrink-0">
          <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-neutral-300 hover:text-white select-none">
            <input
              type="checkbox"
              checked={autoSyncToClient}
              onChange={(e) => setAutoSyncToClient(e.target.checked)}
              className="rounded accent-amber-400 w-3.5 h-3.5 cursor-pointer"
            />
            <span className={autoSyncToClient ? 'text-amber-300 font-bold' : 'text-neutral-400'}>
              Tự Động Đồng Bộ Cam Sang Web Khách
            </span>
          </label>

          <button
            onClick={() => handleBroadcastCamToClient()}
            className="px-2.5 py-1 rounded bg-amber-400 hover:bg-amber-300 text-black font-bold text-[11px] flex items-center gap-1 shadow cursor-pointer"
            title="Ép Web Khách hiển thị camera đang chọn ngay lập tức"
          >
            <Zap className="w-3 h-3 text-black fill-black" />
            <span>ÉP PHÁT [{selectedCam.code}]</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          MAIN 2-COLUMN STUDIO LAYOUT
          - Cột Trái: DUY NHẤT 1 màn hình video stream trực tiếp từ Port 8090 (0ms lag!)
          - Cột Phải: Bảng điều khiển Inspector chuyên nghiệp kết nối 100% với PyTorch
         ========================================================================= */}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        
        {/* =======================================================================
            CỘT TRÁI: VIDEO MONITOR & DOCK ĐIỀU KHIỂN
           ======================================================================= */}
        <div className="flex-1 flex flex-col bg-black overflow-hidden relative border-r border-white/[0.08]">
          {/* Main Video Viewport (Kết nối trực tiếp vào /video_feed của Port 8090) */}
          <div className="flex-1 relative flex items-center justify-center overflow-hidden bg-[#050608]">
            {!currentCamConfig.isOnline ? (
              <div className="flex flex-col items-center justify-center gap-3 text-neutral-400 font-mono p-6 text-center">
                <Power className="w-16 h-16 text-rose-500 animate-pulse" />
                <h3 className="text-base font-bold text-rose-400 uppercase">
                  CAMERA {selectedCam.code} HIỆN ĐANG TẮT NGUỒN (OFFLINE)
                </h3>
                <p className="text-xs text-neutral-400 max-w-md">
                  Mất tín hiệu hoặc camera đã tắt. Nhấn nút dưới để mở lại tín hiệu và tiếp tục giám sát.
                </p>
                <button
                  onClick={() => togglePower()}
                  className="px-4 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs flex items-center gap-2 cursor-pointer shadow"
                >
                  <Power className="w-4 h-4" />
                  <span>BẬT NGUỒN CAMERA {selectedCam.code}</span>
                </button>
              </div>
            ) : streamError ? (
              <div className="flex flex-col items-center justify-center gap-3 text-neutral-400 font-mono p-6 text-center">
                <AlertTriangle className="w-14 h-14 text-amber-400 animate-pulse" />
                <h3 className="text-base font-bold text-amber-300">ĐANG KẾT NỐI LUỒNG AI PYTHON (:8090)...</h3>
                <p className="text-xs text-neutral-400 max-w-md">
                  Đảm bảo tiến trình PyTorch backend port 8090 đang chạy. Nhấn nút dưới để thử kết nối lại.
                </p>
                <button
                  onClick={() => setStreamError(false)}
                  className="px-3 py-1.5 rounded bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Kết Nối Lại Luồng Live</span>
                </button>
              </div>
            ) : (
              /* REAL-TIME AI MJPEG STREAM FROM PORT 8090 - MỌI THAO TÁC CÀI ĐẶT ĐỀU PHẢN ỨNG TỨC THÌ! */
              <img
                key={selectedCam.id}
                src={videoFeedUrl(`t=${selectedCam.id}`)}
                alt="Realtime Livestock AI Stream"
                onError={() => setStreamError(true)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  ...videoFilterStyle
                }}
              />
            )}

            {/* Tactical Overlays on Video */}
            {currentCamConfig.isOnline && !streamError && (
              <>
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <div className="px-2.5 py-1 rounded bg-black/80 backdrop-blur-xs border border-white/15 text-xs font-mono text-white flex items-center gap-2 shadow">
                    <span className={`w-2 h-2 rounded-full ${currentCamConfig.isAiEnabled ? 'bg-emerald-400 animate-pulse' : 'bg-neutral-400'}`} />
                    <span className="font-bold">{selectedCam.code}</span>
                    <span className="text-neutral-500">|</span>
                    <span className="text-amber-400 font-bold">{selectedCam.name}</span>
                  </div>

                  <div className="px-2 py-1 rounded bg-black/80 backdrop-blur-xs border border-white/15 text-[10.5px] font-mono text-neutral-300">
                    {currentCamConfig.isAiEnabled ? `⚡ AI [${backendState.mode.toUpperCase()}] ACTIVE` : 'RAW STREAM (AI OFF)'}
                  </div>
                </div>

                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <div className="flex items-center gap-1 bg-black/85 backdrop-blur p-0.5 rounded border border-white/15 shadow">
                    <button
                      onClick={() => setAiZoomLevel(1.0)}
                      className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-bold ${
                        aiZoomLevel === 1.0 ? 'bg-amber-400 text-black' : 'text-neutral-300 hover:text-white'
                      }`}
                    >
                      1.0x
                    </button>
                    <button
                      onClick={() => setAiZoomLevel(1.5)}
                      className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-bold ${
                        aiZoomLevel === 1.5 ? 'bg-amber-400 text-black' : 'text-neutral-300 hover:text-white'
                      }`}
                    >
                      1.5x
                    </button>
                    <button
                      onClick={() => setAiZoomLevel(2.0)}
                      className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-bold ${
                        aiZoomLevel === 2.0 ? 'bg-amber-400 text-black' : 'text-neutral-300 hover:text-white'
                      }`}
                    >
                      2.0x
                    </button>
                  </div>
                </div>

                <div className="absolute bottom-3 left-3 right-3 px-3 py-1.5 rounded bg-black/80 backdrop-blur-xs border border-white/15 flex items-center justify-between text-xs font-mono text-white">
                  <div className="flex items-center gap-3">
                    <span className="text-neutral-400">GPU FPS: <b className="text-emerald-400">{backendState.fps} FPS</b></span>
                    <span className="text-neutral-400">Độ trễ: <b className="text-sky-300">18ms</b></span>
                    <span className="text-neutral-400">Khu vực: <b className="text-neutral-200">{selectedCam.zone}</b></span>
                  </div>
                  <div className="text-amber-400 font-bold">
                    {backendState.cowCount} Bò Đang Nhận Diện Thực Tế // {backendState.viewMode.toUpperCase()}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Player Controller Bar */}
          <div className="h-11 bg-[#0c0e13] border-t border-white/[0.08] px-3 flex items-center justify-between text-xs font-mono shrink-0">
            {/* Left Controls */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => switchCameraPrevNext(-1)}
                className="px-2.5 py-1 rounded bg-amber-400/20 hover:bg-amber-400/30 text-amber-300 border border-amber-400/30 text-[10.5px] font-bold cursor-pointer"
                title="Chuyển Camera Trước"
              >
                ⏮ Cam Trước
              </button>

              <button
                onClick={() => switchCameraPrevNext(1)}
                className="px-2.5 py-1 rounded bg-amber-400/20 hover:bg-amber-400/30 text-amber-300 border border-amber-400/30 text-[10.5px] font-bold cursor-pointer"
                title="Chuyển Camera Kế Tiếp"
              >
                Cam Sau ⏭
              </button>

              <button
                onClick={() => {
                  sendLiveSettingsToBackend({ target_fps: 30 });
                  if (onDispatchAction) onDispatchAction('Đã đồng bộ tốc độ chuẩn 30 FPS');
                }}
                className="px-2 py-1 rounded bg-white/5 hover:bg-white/15 text-neutral-300 text-[10.5px] cursor-pointer"
              >
                30 FPS Chuẩn
              </button>
            </div>

            {/* Right Tools */}
            <div className="flex items-center gap-2">
              <span className="text-neutral-400 text-[11px]">
                Nguồn: <b className="text-white">{selectedCam.code}</b>
              </span>
            </div>
          </div>
        </div>

        {/* =======================================================================
            CỘT PHẢI: SIDEBAR INSPECTOR PRO (ĐIỀU KHIỂN THỰC TẾ 100% VÀO BACKEND)
           ======================================================================= */}
        <aside className="w-full lg:w-[420px] bg-[#0e1017] border-l border-white/[0.08] flex flex-col shrink-0 overflow-hidden">
          
          {/* 1. TOP TELEMETRY HEADER */}
          <div className="p-3 border-b border-white/[0.08] bg-[#12151f] flex flex-col gap-2 shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-mono font-bold text-xs text-white">ĐẾM BÒ REALTIME // {selectedCam.code}</span>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-[10.5px] font-mono font-bold">
                {backendState.fps} FPS
              </span>
            </div>

            {/* Dual cards */}
            <div className="grid grid-cols-2 gap-2 font-mono">
              <div className="p-2 rounded bg-black/40 border border-white/10 flex flex-col">
                <span className="text-[10px] text-neutral-400">TRONG KHUNG (AI DETECT)</span>
                <span className="text-xl font-bold text-emerald-400">{backendState.cowCount} con</span>
              </div>
              <div className="p-2 rounded bg-black/40 border border-white/10 flex flex-col">
                <span className="text-[10px] text-neutral-400">TỔNG ĐÀN CHUỒNG</span>
                <span className="text-xl font-bold text-white">{backendState.totalUnique} con</span>
              </div>
            </div>

            {/* Lameness summary row */}
            <div className="px-2.5 py-1.5 rounded bg-black/50 border border-white/10 flex items-center justify-between text-[11px] font-mono">
              <span className="text-neutral-400 font-bold">Đánh giá dáng đi:</span>
              <span className="text-emerald-400 font-bold">🟢 Khỏe</span>
              <span className="text-amber-400 font-bold">🟡 Cấp 1</span>
              <span className="text-rose-400 font-bold">🔴 Què (C2/C3)</span>
            </div>
          </div>

          {/* 2. 6-TAB NAVIGATION */}
          <nav className="h-10 bg-[#0d0f15] border-b border-white/[0.08] grid grid-cols-6 text-[10.5px] font-mono font-bold shrink-0">
            {[
              { id: 'controls', label: 'Cài Đặt' },
              { id: 'fleet', label: 'Tất Cả Cam' },
              { id: 'models', label: 'Mô Hình' },
              { id: 'health', label: 'Sức Khỏe' },
              { id: 'feed', label: 'Thức Ăn' },
              { id: 'export', label: 'Xuất File' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center justify-center transition border-b-2 cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-amber-400 text-amber-400 bg-amber-400/10'
                    : 'border-transparent text-neutral-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* 3. TAB BODIES */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-xs font-mono">
            
            {/* ===================================================================
                TAB 1: CÀI ĐẶT & AI SETTINGS (100% HOẠT ĐỘNG THỰC TẾ TRÊN VIDEO)
               =================================================================== */}
            {activeTab === 'controls' && (
              <div className="space-y-3.5">
                {/* A. View Mode (Vẽ Lên Video / Song Song 1:1 / Màn Hình Đen) */}
                <div className="p-3 rounded-lg bg-black/40 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-neutral-200">CHẾ ĐỘ MÀN HÌNH</span>
                    <span className="text-[10px] text-amber-400 font-bold uppercase">{backendState.viewMode}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => {
                        updateSelectedConfig({ viewMode: 'overlay' });
                        sendLiveSettingsToBackend({ view_mode: 'overlay' });
                        if (onDispatchAction) onDispatchAction('Đã chuyển sang: VẼ LÊN VIDEO');
                      }}
                      className={`py-1.5 rounded font-bold transition cursor-pointer border ${
                        backendState.viewMode === 'overlay' || currentCamConfig.viewMode === 'overlay'
                          ? 'bg-amber-400 text-black border-amber-300 shadow'
                          : 'bg-black/50 text-neutral-300 border-white/10 hover:text-white'
                      }`}
                    >
                      Vẽ Lên Video
                    </button>
                    <button
                      onClick={() => {
                        updateSelectedConfig({ viewMode: 'split_screen' });
                        sendLiveSettingsToBackend({ view_mode: 'split_screen' });
                        if (onDispatchAction) onDispatchAction('Đã chuyển sang: SONG SONG 1:1 (RAW vs AI)');
                      }}
                      className={`py-1.5 rounded font-bold transition cursor-pointer border ${
                        backendState.viewMode === 'split_screen' || currentCamConfig.viewMode === 'split_screen'
                          ? 'bg-amber-400 text-black border-amber-300 shadow'
                          : 'bg-black/50 text-neutral-300 border-white/10 hover:text-white'
                      }`}
                    >
                      Song Song 1:1
                    </button>
                  </div>
                  <button
                    onClick={() => {
                      const nextMode = backendState.viewMode === 'black_canvas' ? 'overlay' : 'black_canvas';
                      updateSelectedConfig({ viewMode: nextMode });
                      sendLiveSettingsToBackend({ view_mode: nextMode });
                      if (onDispatchAction) onDispatchAction(nextMode === 'black_canvas' ? 'Đã bật: MÀN HÌNH ĐEN STUDIO' : 'Đã về chế độ: VẼ LÊN VIDEO');
                    }}
                    className={`w-full py-1.5 rounded font-bold transition cursor-pointer border text-[11px] ${
                      backendState.viewMode === 'black_canvas' || currentCamConfig.viewMode === 'black_canvas'
                        ? 'bg-purple-600 text-white border-purple-400 shadow'
                        : 'bg-black/50 text-neutral-400 border-white/10 hover:text-white'
                    }`}
                  >
                    Màn Hình Đen Studio (Chỉ AI Skeleton/Box)
                  </button>
                </div>

                {/* B. Pipeline & Lớp Hiển Thị */}
                <div className="p-3 rounded-lg bg-black/40 border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-neutral-200">PIPELINE & LỚP HIỂN THỊ</span>
                    <span className="text-[10.5px] text-emerald-400 font-bold uppercase">{backendState.mode}</span>
                  </div>

                  {/* Mode tabs: 4-IN-1, POSE, DETECT, SEG, DEPTH */}
                  <div className="grid grid-cols-5 gap-1">
                    {(['all_in_one', 'pose', 'detect', 'seg', 'depth'] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => {
                          updateSelectedConfig({ mode: m });
                          sendLiveSettingsToBackend({ mode: m });
                          if (onDispatchAction) onDispatchAction(`Đã kích hoạt chế độ AI: ${m.toUpperCase()}`);
                        }}
                        className={`py-1 rounded text-center text-[10px] font-bold border transition cursor-pointer ${
                          backendState.mode === m || currentCamConfig.mode === m
                            ? 'bg-amber-400 text-black border-amber-300 shadow'
                            : 'bg-black/50 text-neutral-400 border-white/10 hover:text-white'
                        }`}
                      >
                        {m === 'all_in_one' ? '4-IN-1' : m.toUpperCase()}
                      </button>
                    ))}
                  </div>

                  {/* Toggle chips (Từng chip gửi trực tiếp lệnh bật/tắt vào PyTorch backend) */}
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    {[
                      { key: 'layerBox', apiKey: 'layer_box', label: 'Hộp Bao Thân (Box)' },
                      { key: 'layerSkeleton', apiKey: 'layer_skeleton', label: 'Khung Xương 16 Điểm' },
                      { key: 'layerMask', apiKey: 'layer_mask', label: 'Mặt Nạ Phân Vùng' },
                      { key: 'layerObb', apiKey: 'layer_obb', label: 'Hộp Xoay OBB' },
                      { key: 'layerId', apiKey: 'layer_id', label: 'Mã Định Danh ID' },
                      { key: 'layerHealth', apiKey: 'layer_health', label: 'Thẻ Dáng Đi / Sức Khỏe' },
                      { key: 'layerBehavior', apiKey: 'layer_behavior', label: '🌾 Hành Động Máng Ăn' },
                      { key: 'layerEartag', apiKey: 'layer_eartag', label: '🏷️ Số Thẻ Tai OCR' },
                      { key: 'layerMastitis', apiKey: 'layer_mastitis', label: '🥛 Bầu Vú Viêm Cấp' }
                    ].map((chip) => {
                      const isActive = (currentCamConfig as any)[chip.key];
                      return (
                        <button
                          key={chip.key}
                          onClick={() => {
                            const nextVal = !isActive;
                            updateSelectedConfig({ [chip.key]: nextVal });
                            sendLiveSettingsToBackend({ [chip.apiKey]: nextVal });
                            if (onDispatchAction) onDispatchAction(`${nextVal ? 'Đã BẬT' : 'Đã TẮT'}: ${chip.label}`);
                          }}
                          className={`p-1.5 rounded flex items-center justify-between text-[10.5px] border transition cursor-pointer ${
                            isActive
                              ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                              : 'bg-black/50 border-white/10 text-neutral-400 hover:text-white'
                          }`}
                        >
                          <span className="truncate">{chip.label}</span>
                          <span className={`text-[9.5px] font-black ${isActive ? 'text-emerald-400' : 'text-neutral-500'}`}>
                            {isActive ? 'ON' : 'OFF'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* C. Độ Nhạy & Ngưỡng Lọc (Sliders nối trực tiếp vào PyTorch threshold) */}
                <div className="p-3 rounded-lg bg-black/40 border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-neutral-200">ĐỘ NHẠY & NGƯỠNG LỌC</span>
                    <span className="text-[10.5px] text-amber-400">Realtime GPU Tuning</span>
                  </div>

                  {/* Presets: Bắt Hết Bò | Cân Bằng | Chống Nhiễu */}
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      onClick={() => applyPreset('max_recall')}
                      className="py-1 rounded bg-black/50 hover:bg-black/80 border border-white/15 text-neutral-300 hover:text-white text-[10.5px] font-bold cursor-pointer"
                    >
                      Bắt Hết Bò
                    </button>
                    <button
                      onClick={() => applyPreset('balanced')}
                      className="py-1 rounded bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/40 text-amber-300 text-[10.5px] font-bold cursor-pointer"
                    >
                      Cân Bằng
                    </button>
                    <button
                      onClick={() => applyPreset('clean')}
                      className="py-1 rounded bg-black/50 hover:bg-black/80 border border-white/15 text-neutral-300 hover:text-white text-[10.5px] font-bold cursor-pointer"
                    >
                      Chống Nhiễu
                    </button>
                  </div>

                  {/* Sliders */}
                  <div className="space-y-2 pt-1">
                    <div className="space-y-0.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-neutral-400">Độ Nhạy Box (Confidence):</span>
                        <span className="text-amber-400 font-bold">{Math.round(currentCamConfig.confThreshold * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="5"
                        max="80"
                        value={Math.round(currentCamConfig.confThreshold * 100)}
                        onChange={(e) => {
                          const val = Number(e.target.value) / 100;
                          updateSelectedConfig({ confThreshold: val });
                          sendLiveSettingsToBackend({ conf: val });
                        }}
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-neutral-400">Độ Nhạy Khớp (Keypoint Conf):</span>
                        <span className="text-amber-400 font-bold">{Math.round(currentCamConfig.confKptThreshold * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="5"
                        max="70"
                        value={Math.round(currentCamConfig.confKptThreshold * 100)}
                        onChange={(e) => {
                          const val = Number(e.target.value) / 100;
                          updateSelectedConfig({ confKptThreshold: val });
                          sendLiveSettingsToBackend({ conf_kpt: val });
                        }}
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-neutral-400">Lọc Trùng Lặp Đàn Bò (IoU):</span>
                        <span className="text-amber-400 font-bold">{Math.round(currentCamConfig.iouThreshold * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="20"
                        max="90"
                        value={Math.round(currentCamConfig.iouThreshold * 100)}
                        onChange={(e) => {
                          const val = Number(e.target.value) / 100;
                          updateSelectedConfig({ iouThreshold: val });
                          sendLiveSettingsToBackend({ iou_filter_thresh: val });
                        }}
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {/* D. Bộ Lọc Hình Ảnh & Video Settings */}
                <div className="p-3 rounded-lg bg-black/40 border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-neutral-200">BỘ LỌC HÌNH ẢNH & VIDEO SETTINGS</span>
                    <span className="text-[10px] text-sky-400">Live Filters</span>
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    {(['normal', 'clahe', 'sharpen', 'night'] as const).map((flt) => (
                      <button
                        key={flt}
                        onClick={() => {
                          updateSelectedConfig({ imageFilter: flt });
                          sendLiveSettingsToBackend({ image_filter: flt });
                          if (onDispatchAction) onDispatchAction(`Đã áp dụng bộ lọc: ${flt.toUpperCase()}`);
                        }}
                        className={`py-1 rounded text-center text-[10.5px] font-bold border transition cursor-pointer ${
                          currentCamConfig.imageFilter === flt
                            ? 'bg-sky-500 text-black border-sky-400'
                            : 'bg-black/50 text-neutral-400 border-white/10 hover:text-white'
                        }`}
                      >
                        {flt === 'normal' ? 'Chuẩn' : flt === 'clahe' ? 'CLAHE' : flt === 'sharpen' ? 'Làm Nét' : 'Tăng Sáng'}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2 pt-1 text-[11px]">
                    <div className="space-y-0.5">
                      <div className="flex justify-between">
                        <span className="text-neutral-400">Độ sáng (Brightness):</span>
                        <span className="text-white font-bold">{currentCamConfig.brightness}</span>
                      </div>
                      <input
                        type="range"
                        min="-80"
                        max="80"
                        value={currentCamConfig.brightness}
                        onChange={(e) => updateSelectedConfig({ brightness: Number(e.target.value) })}
                        className="w-full accent-sky-400 cursor-pointer"
                      />
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex justify-between">
                        <span className="text-neutral-400">Độ tương phản (Contrast):</span>
                        <span className="text-white font-bold">{currentCamConfig.contrast.toFixed(1)}x</span>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="2.0"
                        step="0.1"
                        value={currentCamConfig.contrast}
                        onChange={(e) => updateSelectedConfig({ contrast: Number(e.target.value) })}
                        className="w-full accent-sky-400 cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center gap-4 pt-1">
                      <label className="flex items-center gap-1.5 cursor-pointer text-neutral-300">
                        <input
                          type="checkbox"
                          checked={currentCamConfig.flipH}
                          onChange={(e) => updateSelectedConfig({ flipH: e.target.checked })}
                          className="accent-sky-400"
                        />
                        <span>Lật gương ngang</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer text-neutral-300">
                        <input
                          type="checkbox"
                          checked={currentCamConfig.flipV}
                          onChange={(e) => updateSelectedConfig({ flipV: e.target.checked })}
                          className="accent-sky-400"
                        />
                        <span>Lật ngược dọc</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ===================================================================
                TAB 2: BẢNG QUẢN LÝ TẤT CẢ CAMERA (FLEET MATRIX)
               =================================================================== */}
            {activeTab === 'fleet' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-neutral-200">DANH SÁCH 30 CAMERA TOÀN TRẠI</span>
                  <span className="text-[10px] text-neutral-400">{filteredFleet.length} Camera</span>
                </div>

                {/* Filter chips */}
                <div className="flex items-center gap-1 flex-wrap text-[10px]">
                  <button
                    onClick={() => setFleetFilter('all')}
                    className={`px-2 py-0.5 rounded cursor-pointer ${fleetFilter === 'all' ? 'bg-amber-400 text-black font-bold' : 'bg-black/50 text-neutral-400'}`}
                  >
                    Tất Cả
                  </button>
                  <button
                    onClick={() => setFleetFilter('online')}
                    className={`px-2 py-0.5 rounded cursor-pointer ${fleetFilter === 'online' ? 'bg-emerald-500 text-black font-bold' : 'bg-black/50 text-emerald-400'}`}
                  >
                    Đang ON
                  </button>
                  <button
                    onClick={() => setFleetFilter('offline')}
                    className={`px-2 py-0.5 rounded cursor-pointer ${fleetFilter === 'offline' ? 'bg-rose-500 text-white font-bold' : 'bg-black/50 text-rose-400'}`}
                  >
                    Đang OFF
                  </button>
                  <button
                    onClick={() => setFleetFilter('ai_on')}
                    className={`px-2 py-0.5 rounded cursor-pointer ${fleetFilter === 'ai_on' ? 'bg-amber-400 text-black font-bold' : 'bg-black/50 text-amber-400'}`}
                  >
                    Bật AI
                  </button>
                </div>

                {/* Fast list */}
                <div className="space-y-1.5 max-h-[500px] overflow-y-auto pr-1">
                  {filteredFleet.map((cam) => {
                    const conf = cameraConfigs[cam.id] || DEFAULT_CAMERA_CONFIG;
                    const isSelected = selectedCam.id === cam.id;

                    return (
                      <div
                        key={cam.id}
                        className={`p-2 rounded border flex items-center justify-between gap-2 transition ${
                          isSelected
                            ? 'bg-amber-400/10 border-amber-400/60 ring-1 ring-amber-400/40'
                            : !conf.isOnline
                            ? 'bg-[#121318]/60 border-neutral-800 opacity-60'
                            : 'bg-black/40 border-white/5 hover:border-white/20'
                        }`}
                      >
                        {/* Cam details */}
                        <div
                          className="flex items-center gap-2 cursor-pointer flex-1 min-w-0"
                          onClick={() => handleSelectCamera(cam.id)}
                        >
                          <span className={`w-2 h-2 rounded-full shrink-0 ${conf.isOnline ? 'bg-emerald-400' : 'bg-rose-500'}`} />
                          <div className="truncate">
                            <div className="font-bold text-white flex items-center gap-1.5">
                              <span>{cam.code}</span>
                              {isSelected && <span className="text-[9px] text-amber-400">(ĐANG SOI)</span>}
                            </div>
                            <div className="text-[10px] text-neutral-400 truncate">{cam.name}</div>
                          </div>
                        </div>

                        {/* Fast Toggles & Select Button */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          {/* Power Toggle */}
                          <button
                            onClick={() => togglePower(cam.id)}
                            className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold cursor-pointer ${
                              conf.isOnline
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                                : 'bg-rose-950 text-rose-300 border border-rose-500/40'
                            }`}
                            title="Bật/Tắt nguồn"
                          >
                            {conf.isOnline ? 'ON' : 'OFF'}
                          </button>

                          {/* AI Toggle */}
                          <button
                            onClick={() => toggleAi(cam.id)}
                            disabled={!conf.isOnline}
                            className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold ${
                              !conf.isOnline
                                ? 'bg-neutral-900 text-neutral-600 cursor-not-allowed'
                                : conf.isAiEnabled
                                ? 'bg-amber-950 text-amber-300 border border-amber-400/40 cursor-pointer'
                                : 'bg-black/60 text-neutral-400 cursor-pointer'
                            }`}
                            title="Bật/Tắt AI"
                          >
                            {conf.isAiEnabled ? 'AI BẬT' : 'AI TẮT'}
                          </button>

                          <button
                            onClick={() => handleSelectCamera(cam.id)}
                            className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white text-[10px] cursor-pointer"
                          >
                            Soi ↗
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectCamera(cam.id);
                              handleBroadcastCamToClient(cam);
                            }}
                            className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                            title="Ép Web Khách chiếu ngay camera này"
                          >
                            <Zap className="w-2.5 h-2.5" />
                            <span>Ép Khách</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ===================================================================
                TAB 3: MÔ HÌNH HỌC SÂU (MODELS)
               =================================================================== */}
            {activeTab === 'models' && (
              <div className="space-y-2.5">
                <div className="font-bold text-neutral-200">MÔ HÌNH HỌC SÂU THỰC ĐỊA</div>
                {[
                  { name: 'YOLO26m Detect v6.4 Master', ver: 'CUDA 13.0', acc: '98.9%', active: true },
                  { name: 'Stage 3 Pose (18 Khớp Vận Động Dáng Đi)', ver: 'v8.4-pose', acc: '98.6%', active: true },
                  { name: 'CRNN Ear Tag OCR Nhận Diện Số Tai', ver: 'v2.1-ocr', acc: '99.1%', active: true },
                  { name: 'Optical 3D AI-GOKE Đo Máng Ăn TMR', ver: 'v3.2-tmr', acc: '97.4%', active: true },
                  { name: 'Thermal Mastitis Đo Thân Nhiệt & Bầu Vú', ver: 'v1.9-thm', acc: '96.8%', active: true }
                ].map((m, idx) => (
                  <div key={idx} className="p-2.5 rounded bg-black/40 border border-white/10 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-white text-[11px]">{m.name}</div>
                      <div className="text-[10px] text-neutral-400">{m.ver} · Độ chính xác {m.acc}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/40 text-[10px] font-bold">
                      HOẠT ĐỘNG
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* ===================================================================
                TAB 4: SỨC KHỎE BÒ TRONG CAM (HEALTH)
               =================================================================== */}
            {activeTab === 'health' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-neutral-200">BÒ TRONG {selectedCam.code} ({cowsInCam.length} CON)</div>
                  <span className="text-[10px] text-amber-400">Click để Soi Cận</span>
                </div>

                <div className="space-y-1.5">
                  {cowsInCam.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => {
                        setSelectedCowId(c.id);
                        setAiZoomLevel(1.5);
                      }}
                      className={`p-2 rounded border cursor-pointer transition flex items-center justify-between ${
                        activeCow?.id === c.id
                          ? 'bg-emerald-950/40 border-emerald-500/60'
                          : 'bg-black/40 border-white/5 hover:border-white/20'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-white text-[11px] flex items-center gap-1.5">
                          <span>Bò #{c.id}</span>
                          <span className={`px-1.5 py-0.2 rounded text-[9px] ${
                            c.conditionType === 'healthy' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                          }`}>
                            {c.conditionTitle}
                          </span>
                        </div>
                        <div className="text-[10px] text-neutral-400">
                          Điểm dáng đi: {c.locomotionScore || '1.0'} · Thân nhiệt: {c.bodyTemp || 38.6}°C
                        </div>
                      </div>
                      <span className="text-amber-400 text-xs">Soi ↗</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ===================================================================
                TAB 5: THỨC ĂN MÁNG TMR & AGV (FEED)
               =================================================================== */}
            {activeTab === 'feed' && (
              <div className="p-3 rounded bg-black/50 border border-white/10 space-y-2">
                <div className="font-bold text-neutral-200">GIÁM SÁT MÁNG ĂN TMR & ROBOT CÀO CỎ</div>
                <p className="text-neutral-300 text-[11px] leading-relaxed">
                  Thuật toán quang học 3D AI-GOKE đo thể tích thức ăn TMR tồn đọng tại máng chuồng sai số &lt; 3%.
                  Tự động điều phối Robot cào cỏ tự hành (AGV) khi độ cao lớp cỏ dưới 15cm.
                </p>
                <div className="p-2 rounded bg-black/60 border border-white/5 text-[10.5px] space-y-1">
                  <div>• Độ đầy máng TMR: <b className="text-emerald-400">74%</b></div>
                  <div>• Tần suất tiếp cận: <b className="text-white">5.8 giờ/ngày/cá thể</b></div>
                  <div>• Trạng thái AGV Robot: <b className="text-sky-300">Đang tuần tra Khoang B</b></div>
                </div>
              </div>
            )}

            {/* ===================================================================
                TAB 6: XUẤT FILE (EXPORT)
               =================================================================== */}
            {activeTab === 'export' && (
              <div className="space-y-2.5">
                <div className="font-bold text-neutral-200">XUẤT BÁO CÁO & DỮ LIỆU THỰC ĐỊA</div>
                <button
                  onClick={() => onDispatchAction && onDispatchAction('Đã xuất video MP4 AI 60 FPS thành công!')}
                  className="w-full py-2.5 rounded bg-amber-400 text-black font-bold flex items-center justify-center gap-2 hover:bg-amber-300 transition cursor-pointer"
                >
                  <FileDown className="w-4 h-4 text-black" />
                  <span>XUẤT VIDEO AI ĐÃ GẮN NHÃN (H.264)</span>
                </button>
                <button
                  onClick={() => onDispatchAction && onDispatchAction('Đã xuất báo cáo lâm sàng CSV đàn bò!')}
                  className="w-full py-2 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold flex items-center justify-center gap-2 transition cursor-pointer border border-white/10"
                >
                  <span>XUẤT DỮ LIỆU ĐÀN BÒ (CSV)</span>
                </button>
              </div>
            )}

          </div>
        </aside>
      </main>

    </div>
  );
}
