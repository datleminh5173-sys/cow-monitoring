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
}

export interface CameraDeepAiConfig {
  isOnline: boolean;
  isAiEnabled: boolean;
  yoloDetect: boolean;
  poseLameness: boolean;
  tagOcr: boolean;
  tmrFeeding: boolean;
  mastitisThermal: boolean;
  confThreshold: number;
  iouThreshold: number;
  targetFps: number;
  showBoundingBox: boolean;
  showSkeleton: boolean;
  showTagId: boolean;
  showHealthMetrics: boolean;
  customStreamUrl?: string;
}

const DEFAULT_DEEP_AI_CONFIG: CameraDeepAiConfig = {
  isOnline: true,
  isAiEnabled: true,
  yoloDetect: true,
  poseLameness: true,
  tagOcr: true,
  tmrFeeding: true,
  mastitisThermal: true,
  confThreshold: 0.45,
  iouThreshold: 0.45,
  targetFps: 30,
  showBoundingBox: true,
  showSkeleton: true,
  showTagId: true,
  showHealthMetrics: true,
};

export default function AdminLiveStudioView({ onBackToClientWeb, onDispatchAction }: AdminLiveStudioViewProps) {
  // 1. Sync State & AI Vision Config
  const [cfg, setCfg] = useState<AiVisionConfig>(() => getStoredAiVisionConfig());
  const [syncState, setSyncState] = useState<SyncState>(() => syncService.getState());
  
  // Master View Mode: 'fleet' (Tất cả camera) | 'studio' (Soi & Tùy chỉnh AI sâu) | 'multiview' (Lưới đa kênh)
  const [adminMainMode, setAdminMainMode] = useState<'fleet' | 'studio' | 'multiview'>('fleet');
  const [activeTab, setActiveTab] = useState<'controls' | 'models' | 'health' | 'feed' | 'media' | 'export'>('controls');

  // 2. Camera Fleet Management
  const rawCameras: CameraDef[] = useMemo(() => getStoredCameras(), []);

  // Real Camera Tool & Broadcaster State (:8554 & :8090)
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
  const [pairCodeInput, setPairCodeInput] = useState<string>('CAM-REAL-8821');
  const [isConnectingCam, setIsConnectingCam] = useState<boolean>(false);
  const [pythonServerAvailable, setPythonServerAvailable] = useState<boolean>(false);
  const [usePythonLive, setUsePythonLive] = useState<boolean>(false);

  // Check Python Server on port 8090 & Real Camera Status
  useEffect(() => {
    let active = true;
    const checkPythonServer = async () => {
      try {
        const res = await fetch('http://localhost:8090/api/state', {
          signal: AbortSignal.timeout(1200)
        });
        if (res.ok && active) {
          setPythonServerAvailable(true);
        } else if (active) {
          setPythonServerAvailable(false);
        }
      } catch {
        if (active) setPythonServerAvailable(false);
      }

      // Check real camera status
      try {
        const cRes = await fetch('http://localhost:8090/api/camera/status', {
          signal: AbortSignal.timeout(1200)
        });
        if (cRes.ok && active) {
          const cData = await cRes.json();
          setRealCamInfo(cData);
          if (cData.is_real_camera) {
            setUsePythonLive(true);
          }
        }
      } catch {}
    };
    checkPythonServer();
    const interval = setInterval(checkPythonServer, 2500);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  // Build complete camera fleet (combining stored cameras with dynamic real camera if connected)
  const allCameras: CameraDef[] = useMemo(() => {
    if (realCamInfo?.is_real_camera) {
      const realCamObj: CameraDef = {
        id: 'real-broadcast-cam',
        code: realCamInfo.code || 'CAM-REAL',
        name: realCamInfo.name || 'Camera Thật (Broadcaster :8554)',
        barnType: 'housing',
        barnNumber: '01',
        zone: 'Luồng Live Thực Địa (Thu trực tiếp từ Webcam / RTSP)',
        streamUrl: 'http://localhost:8090/video_feed',
        aiStreamUrl: 'http://localhost:8090/video_feed',
        rtspUrl: realCamInfo.url,
        status: 'online',
        functionDesc: 'Luồng camera thật được truyền trực tiếp từ Sumo Broadcaster, AI PyTorch GPU phân tích realtime',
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

  // Per-camera deep AI configurations stored in state & localStorage
  const [cameraConfigs, setCameraConfigs] = useState<Record<string, CameraDeepAiConfig>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('sumo_camera_deep_ai_configs');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (typeof parsed === 'object' && parsed !== null) return parsed;
        }
      } catch {}
    }
    // Initialize default per-camera configuration
    const initial: Record<string, CameraDeepAiConfig> = {};
    rawCameras.forEach((c, idx) => {
      // Create realistic initial states (a couple offline or no AI for demonstration)
      const isOffline = idx === 3 || idx === 11;
      const isAiDisabled = idx === 4 || idx === 8;
      initial[c.id] = {
        ...DEFAULT_DEEP_AI_CONFIG,
        isOnline: !isOffline,
        isAiEnabled: !isOffline && !isAiDisabled,
        tmrFeeding: c.zone.includes('Máng') || c.zone.includes('Ăn'),
        mastitisThermal: c.zone.includes('Vắt Sữa') || c.zone.includes('Rotary') || c.id === 'm-cam-1',
        poseLameness: c.zone.includes('Hành lang') || c.zone.includes('Khoang') || c.id === 'h-cam-05'
      };
    });
    return initial;
  });

  // Selected camera for deep studio inspection
  const [selectedCamId, setSelectedCamId] = useState<string>(() => {
    return 'm-cam-1'; // Default to CAM V-01 (Sân chờ vắt sữa)
  });

  const selectedCam: CameraDef = useMemo(() => {
    return allCameras.find(c => c.id === selectedCamId || c.code === selectedCamId) || allCameras[0];
  }, [allCameras, selectedCamId]);

  // Active deep AI config for currently selected camera
  const selectedCamConfig: CameraDeepAiConfig = useMemo(() => {
    return cameraConfigs[selectedCam.id] || {
      ...DEFAULT_DEEP_AI_CONFIG,
      isOnline: true,
      isAiEnabled: true
    };
  }, [cameraConfigs, selectedCam.id]);

  const updateSingleCameraConfig = (camId: string, updates: Partial<CameraDeepAiConfig>) => {
    setCameraConfigs(prev => {
      const current = prev[camId] || { ...DEFAULT_DEEP_AI_CONFIG };
      const next = { ...prev, [camId]: { ...current, ...updates } };
      try {
        localStorage.setItem('sumo_camera_deep_ai_configs', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const toggleCameraPower = (camId: string) => {
    const current = cameraConfigs[camId] || DEFAULT_DEEP_AI_CONFIG;
    const nextOnline = !current.isOnline;
    updateSingleCameraConfig(camId, {
      isOnline: nextOnline,
      isAiEnabled: nextOnline ? current.isAiEnabled : false
    });
    const cam = allCameras.find(c => c.id === camId);
    if (onDispatchAction) {
      onDispatchAction(nextOnline ? `Đã BẬT NGUỒN ${cam?.code || camId}` : `Đã TẮT NGUỒN ${cam?.code || camId}`);
    }
  };

  const toggleCameraAi = (camId: string) => {
    const current = cameraConfigs[camId] || DEFAULT_DEEP_AI_CONFIG;
    if (!current.isOnline) {
      if (onDispatchAction) onDispatchAction('Camera đang tắt nguồn, hãy bật nguồn camera trước khi bật AI!');
      return;
    }
    const nextAi = !current.isAiEnabled;
    updateSingleCameraConfig(camId, { isAiEnabled: nextAi });
    const cam = allCameras.find(c => c.id === camId);
    if (onDispatchAction) {
      onDispatchAction(nextAi ? `Đã KÍCH HOẠT AI cho ${cam?.code || camId}` : `Đã TẮT AI cho ${cam?.code || camId}`);
    }
  };

  const cowsInCam: DetectedCow[] = useMemo(() => {
    return getCowsForCamera(selectedCam.id, selectedCam.code);
  }, [selectedCam.id, selectedCam.code]);

  const [selectedCowId, setSelectedCowId] = useState<string>(() => {
    return selectedCamId === 'm-cam-1' ? '59' : (cowsInCam[0]?.id || '30');
  });

  const activeCow: DetectedCow = useMemo(() => {
    return cowsInCam.find(c => c.id === selectedCowId) || cowsInCam[0];
  }, [cowsInCam, selectedCowId]);

  // Crop-Zoom & Focal Position State
  const [aiZoomLevel, setAiZoomLevel] = useState<number>(1.0);
  const [isAiAutoTrack, setIsAiAutoTrack] = useState<boolean>(false);

  // Video playback & timeline
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(56.5);
  const [currentFrame, setCurrentFrame] = useState<number>(420);
  const [totalFrames] = useState<number>(1680);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [targetFps, setTargetFps] = useState<number>(60);
  const [isLoop, setIsLoop] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [videoFilename, setVideoFilename] = useState<string>('real_model_cbvd700_ai.mp4');

  // Realtime Live Telemetry values
  const [liveFps, setLiveFps] = useState<number>(59.8);

  // Fleet Filter & Search State
  const [fleetFilter, setFleetFilter] = useState<'all' | 'online' | 'offline' | 'ai_on' | 'ai_off' | 'housing' | 'milking' | 'real'>('all');
  const [fleetSearch, setFleetSearch] = useState<string>('');
  const [fleetViewStyle, setFleetViewStyle] = useState<'grid' | 'table'>('grid');

  // Filtered cameras for Fleet Overview
  const filteredCameras = useMemo(() => {
    return allCameras.filter(cam => {
      const conf = cameraConfigs[cam.id] || DEFAULT_DEEP_AI_CONFIG;
      if (fleetFilter === 'online' && !conf.isOnline) return false;
      if (fleetFilter === 'offline' && conf.isOnline) return false;
      if (fleetFilter === 'ai_on' && (!conf.isOnline || !conf.isAiEnabled)) return false;
      if (fleetFilter === 'ai_off' && (conf.isOnline && conf.isAiEnabled)) return false;
      if (fleetFilter === 'housing' && cam.barnType !== 'housing') return false;
      if (fleetFilter === 'milking' && cam.barnType !== 'milking') return false;
      if (fleetFilter === 'real' && cam.id !== 'real-broadcast-cam') return false;

      if (fleetSearch.trim()) {
        const q = fleetSearch.toLowerCase().trim();
        const mCode = cam.code.toLowerCase().includes(q);
        const mName = cam.name.toLowerCase().includes(q);
        const mZone = cam.zone.toLowerCase().includes(q);
        if (!mCode && !mName && !mZone) return false;
      }
      return true;
    });
  }, [allCameras, cameraConfigs, fleetFilter, fleetSearch]);

  // Fleet Statistics Counters
  const fleetStats = useMemo(() => {
    let onlineCount = 0;
    let offlineCount = 0;
    let aiOnCount = 0;
    let aiOffCount = 0;

    allCameras.forEach(cam => {
      const conf = cameraConfigs[cam.id] || DEFAULT_DEEP_AI_CONFIG;
      if (conf.isOnline) {
        onlineCount++;
        if (conf.isAiEnabled) aiOnCount++;
        else aiOffCount++;
      } else {
        offlineCount++;
        aiOffCount++;
      }
    });

    return {
      total: allCameras.length,
      onlineCount,
      offlineCount,
      aiOnCount,
      aiOffCount,
      hasRealCam: !!realCamInfo?.is_real_camera
    };
  }, [allCameras, cameraConfigs, realCamInfo]);

  // Connect & Disconnect Real Camera Tool
  const handleConnectCameraTool = async () => {
    setIsConnectingCam(true);
    try {
      let targetUrl = pairCodeInput.trim();
      if (!targetUrl.startsWith('http') && !targetUrl.startsWith('rtsp') && !targetUrl.startsWith('webcam')) {
        targetUrl = 'http://127.0.0.1:8554/video_feed';
      }
      const res = await fetch('http://localhost:8090/api/camera/connect_tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cam_code: pairCodeInput.trim() || 'CAM-REAL-8821',
          stream_url: targetUrl,
          location: 'Chuồng Nuôi 01 (Camera Thật)'
        })
      });
      const data = await res.json();
      if (res.ok) {
        setUsePythonLive(true);
        setSelectedCamId('real-broadcast-cam');
        if (onDispatchAction) onDispatchAction(`Đã kết nối Camera thật [${pairCodeInput}] thành công! AI đang xử lý.`);
      } else {
        if (onDispatchAction) onDispatchAction(`Lỗi kết nối: ${data.message || 'Không thể mở luồng'}`);
      }
    } catch {
      if (onDispatchAction) onDispatchAction('Không thể kết nối Backend port 8090. Hãy đảm bảo webbo đang chạy!');
    } finally {
      setIsConnectingCam(false);
    }
  };

  const handleDisconnectCameraTool = async () => {
    try {
      await fetch('http://localhost:8090/api/camera/disconnect', { method: 'POST' });
      setUsePythonLive(false);
      setRealCamInfo(null);
      setSelectedCamId('m-cam-1');
      if (onDispatchAction) onDispatchAction('Đã ngắt kết nối Camera thật, quay lại chế độ mặc định.');
    } catch {
      setUsePythonLive(false);
    }
  };

  // Switch to Deep AI Studio for a specific camera
  const handleInspectCameraDeep = (camId: string) => {
    setSelectedCamId(camId);
    setAdminMainMode('studio');
  };

  // Broadcast this camera to Client Web
  const handleBroadcastCamToClient = (cam: CameraDef) => {
    const isReal = cam.id === 'real-broadcast-cam' || !!realCamInfo?.is_real_camera;
    syncService.sendCommand('SELECT_CAMERA', {
      camId: cam.code,
      isReal,
      streamUrl: isReal ? 'http://localhost:8090/video_feed' : (cam.aiStreamUrl || cam.streamUrl)
    });
    if (onDispatchAction) {
      onDispatchAction(`Đã ép phát ${cam.code} sang Web Khách (TH True Milk)!`);
    }
  };

  // Determine effective video source for selected camera
  const effectiveVideoSrc = useMemo(() => {
    if (selectedCam.id === 'real-broadcast-cam' || usePythonLive) {
      return 'http://localhost:8090/video_feed';
    }
    // If AI is disabled for this camera, show clean RAW stream, otherwise AI stream
    if (selectedCamConfig.isAiEnabled && selectedCam.aiStreamUrl) {
      return selectedCam.aiStreamUrl;
    }
    return selectedCam.streamUrl || '/media/cbvd5_housing_barn.mp4';
  }, [selectedCam, selectedCamConfig.isAiEnabled, usePythonLive]);

  return (
    <div className="h-screen w-screen bg-[#111317] text-[#f5f5f5] flex flex-col overflow-hidden font-sans select-none">
      
      {/* 🔝 1. MASTER ADMIN HEADER & MODE SWITCHER */}
      <header className="h-13 border-b border-[#333742] bg-[#181b22] px-4 flex items-center justify-between shrink-0 z-30 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center font-black text-black text-sm shadow-[0_0_15px_rgba(251,191,36,0.4)]">
            AI
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-mono font-black text-sm text-white tracking-wider">
                SUMO ADMIN COMMAND // QUẢN TRỊ VIÊN
              </h1>
              <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-mono font-bold">
                FLEET & DEEP AI CONTROL
              </span>
            </div>
            <p className="text-[10.5px] text-neutral-400 font-mono hidden md:block">
              Quản trị toàn bộ 30 camera, theo dõi ON/OFF, trạng thái AI và tinh chỉnh sâu từng cá thể
            </p>
          </div>
        </div>

        {/* Master Navigation Tabs between Fleet Matrix, Deep Studio, Multi-View */}
        <div className="flex items-center bg-black/50 p-1 rounded-lg border border-white/10 gap-1">
          <button
            onClick={() => setAdminMainMode('fleet')}
            className={`px-3 py-1 rounded text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              adminMainMode === 'fleet'
                ? 'bg-amber-400 text-black shadow'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>TẤT CẢ CAMERA ({allCameras.length})</span>
          </button>

          <button
            onClick={() => setAdminMainMode('studio')}
            className={`px-3 py-1 rounded text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              adminMainMode === 'studio'
                ? 'bg-amber-400 text-black shadow'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>CHỈNH AI SÂU TỪNG CAM</span>
          </button>

          <button
            onClick={() => setAdminMainMode('multiview')}
            className={`px-3 py-1 rounded text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              adminMainMode === 'multiview'
                ? 'bg-amber-400 text-black shadow'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            <span>LƯỚI ĐA KÊNH</span>
          </button>
        </div>

        {/* Right Actions & Sync Status */}
        <div className="flex items-center gap-2">
          {/* Master Live Sync Status Pill */}
          <div
            className={`px-2.5 py-1 rounded text-xs font-mono font-bold flex items-center gap-1.5 border ${
              syncState.isConnected
                ? 'bg-emerald-950/60 border-emerald-500 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                : 'bg-amber-950/60 border-amber-500/60 text-amber-300'
            }`}
            title="Đồng bộ thời gian thực với Web Khách"
          >
            <span className={`w-2 h-2 rounded-full ${syncState.isConnected ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}`} />
            <span className="hidden sm:inline">LIVE SYNC: {syncState.clientsCount} KHÁCH</span>
          </div>

          <button
            onClick={() => window.open('/', '_blank')}
            className="px-2.5 py-1 rounded bg-sky-950/60 hover:bg-sky-900 border border-sky-500/40 text-sky-300 text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer"
            title="Mở Web Khách để đối chiếu song song"
          >
            <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline">MỞ WEB KHÁCH</span>
          </button>

          {onBackToClientWeb && (
            <button
              onClick={onBackToClientWeb}
              className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-mono transition-all cursor-pointer"
            >
              VỀ GIAO DIỆN CHÍNH
            </button>
          )}
        </div>
      </header>

      {/* 📡 2. TRẠM KẾT NỐI CAMERA THẬT & LUỒNG LIVE AI REALTIME (SUMO BROADCASTER) */}
      <div className="border-b border-[#333742] bg-[#14161c] px-4 py-2 flex flex-wrap items-center justify-between text-xs font-mono gap-3 shrink-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full ${realCamInfo?.is_real_camera ? 'bg-rose-500 animate-ping' : 'bg-neutral-500'}`} />
            <span className="font-bold text-white text-[11.5px] flex items-center gap-1">
              <Camera className="w-3.5 h-3.5 text-amber-400" />
              <span>TRẠM CAMERA THẬT:</span>
            </span>
          </div>

          {realCamInfo?.is_real_camera ? (
            <div className="flex items-center gap-2 bg-emerald-950/70 border border-emerald-500/60 px-2.5 py-0.5 rounded text-emerald-300">
              <span className="font-extrabold text-[11px] text-emerald-400">🔴 LIVE: {realCamInfo.code}</span>
              <span className="text-white/40 text-[10px]">|</span>
              <span className="text-white/80 text-[10.5px] truncate max-w-[200px]" title={realCamInfo.url}>
                {realCamInfo.url}
              </span>
              <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 text-[9.5px] font-bold">
                AI ACTIVE (30 FPS)
              </span>
            </div>
          ) : (
            <span className="px-2 py-0.5 rounded bg-black/50 border border-white/10 text-neutral-400 text-[10.5px]">
              Chưa kết nối Camera thật từ Broadcaster Tool
            </span>
          )}
        </div>

        {/* Pairing Input & Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {realCamInfo?.is_real_camera ? (
            <>
              <button
                onClick={() => {
                  syncService.sendCommand('SELECT_CAMERA', {
                    camId: realCamInfo.code,
                    isReal: true,
                    streamUrl: 'http://localhost:8090/video_feed'
                  });
                  if (onDispatchAction) onDispatchAction('Đã ép luồng Camera thật sang Web Khách!');
                }}
                className="px-2.5 py-1 rounded bg-sky-500 text-black hover:bg-sky-400 font-extrabold text-[10.5px] flex items-center gap-1 shadow cursor-pointer"
                title="Chiếu luồng camera thật này sang toàn bộ màn hình Web Khách"
              >
                <Zap className="w-3 h-3" />
                <span>ÉP PHÁT SANG WEB KHÁCH</span>
              </button>

              <button
                onClick={handleDisconnectCameraTool}
                className="px-2.5 py-1 rounded bg-rose-900/60 hover:bg-rose-800 border border-rose-500/50 text-rose-200 text-[10.5px] font-bold cursor-pointer"
              >
                NGẮT KẾT NỐI CAM
              </button>
            </>
          ) : (
            <div className="flex items-center gap-1.5">
              <div className="flex items-center bg-black/60 border border-white/15 rounded px-2 py-0.5">
                <span className="text-neutral-500 text-[10px] mr-1.5 font-bold">MÃ CAM / URL:</span>
                <input
                  type="text"
                  value={pairCodeInput}
                  onChange={(e) => setPairCodeInput(e.target.value)}
                  placeholder="CAM-REAL-8821 hoặc http://localhost:8554/video_feed"
                  className="bg-transparent text-white text-[11px] font-mono outline-hidden w-48 sm:w-60"
                />
              </div>

              <button
                onClick={handleConnectCameraTool}
                disabled={isConnectingCam}
                className="px-2.5 py-1 rounded bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-[10.5px] flex items-center gap-1 shadow-[0_0_12px_rgba(251,191,36,0.3)] cursor-pointer"
              >
                <Zap className="w-3 h-3" />
                <span>{isConnectingCam ? 'ĐANG KẾT NỐI...' : 'KẾT NỐI CAMERA THẬT'}</span>
              </button>
            </div>
          )}

          <button
            onClick={() => window.open('http://localhost:8554', '_blank')}
            className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 border border-white/10 text-neutral-200 text-[10.5px] flex items-center gap-1 cursor-pointer"
            title="Mở Giao diện Sumo Video Broadcaster (Port 8554) để chọn Webcam hoặc RTSP"
          >
            <ExternalLink className="w-3 h-3 text-amber-400" />
            <span>MỞ TOOL PHÁT CAM (:8554)</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          MODE 1: BẢNG QUẢN TRỊ TẤT CẢ CAMERA (FLEET MATRIX)
          Hiển thị toàn bộ camera, camera nào ON, camera nào OFF, camera nào bật AI
         ========================================================================= */}
      {adminMainMode === 'fleet' && (
        <div className="flex-1 flex flex-col overflow-hidden bg-[#0d0f14]">
          {/* KPI Summary Header Ribbon */}
          <div className="border-b border-[#252833] bg-[#14161d] px-4 py-2.5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 shrink-0">
            <div className="bg-black/40 border border-white/5 rounded-lg p-2 flex flex-col">
              <span className="text-[10px] font-mono text-neutral-400 uppercase">TỔNG CAMERA TRẠI</span>
              <span className="text-xl font-bold font-mono text-white mt-0.5">{fleetStats.total} Cam</span>
            </div>

            <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-lg p-2 flex flex-col">
              <span className="text-[10px] font-mono text-emerald-400 uppercase flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>ĐANG ONLINE (ON)</span>
              </span>
              <span className="text-xl font-bold font-mono text-emerald-300 mt-0.5">{fleetStats.onlineCount} Cam</span>
            </div>

            <div className="bg-rose-950/30 border border-rose-500/30 rounded-lg p-2 flex flex-col">
              <span className="text-[10px] font-mono text-rose-400 uppercase flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                <span>ĐANG OFFLINE (OFF)</span>
              </span>
              <span className="text-xl font-bold font-mono text-rose-300 mt-0.5">{fleetStats.offlineCount} Cam</span>
            </div>

            <div className="bg-amber-950/30 border border-amber-500/30 rounded-lg p-2 flex flex-col">
              <span className="text-[10px] font-mono text-amber-400 uppercase flex items-center gap-1">
                <Zap className="w-3 h-3 text-amber-400" />
                <span>ĐANG BẬT AI</span>
              </span>
              <span className="text-xl font-bold font-mono text-amber-300 mt-0.5">{fleetStats.aiOnCount} Cam</span>
            </div>

            <div className="bg-neutral-900 border border-white/10 rounded-lg p-2 flex flex-col">
              <span className="text-[10px] font-mono text-neutral-400 uppercase">AI TẮT (RAW STREAM)</span>
              <span className="text-xl font-bold font-mono text-neutral-300 mt-0.5">{fleetStats.aiOffCount} Cam</span>
            </div>

            <div className="bg-sky-950/30 border border-sky-500/30 rounded-lg p-2 flex flex-col">
              <span className="text-[10px] font-mono text-sky-400 uppercase">GPU AI INFERENCE</span>
              <span className="text-xl font-bold font-mono text-sky-300 mt-0.5">RTX 5060 Ti</span>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="border-b border-[#252833] bg-[#11131a] px-4 py-2 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
            {/* Filter Chips */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={() => setFleetFilter('all')}
                className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition cursor-pointer ${
                  fleetFilter === 'all' ? 'bg-amber-400 text-black' : 'bg-black/40 text-neutral-400 hover:text-white border border-white/10'
                }`}
              >
                Tất Cả ({allCameras.length})
              </button>

              <button
                onClick={() => setFleetFilter('online')}
                className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition flex items-center gap-1 cursor-pointer ${
                  fleetFilter === 'online' ? 'bg-emerald-500 text-black' : 'bg-black/40 text-emerald-400 hover:text-emerald-300 border border-emerald-500/30'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Đang ON ({fleetStats.onlineCount})</span>
              </button>

              <button
                onClick={() => setFleetFilter('offline')}
                className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition flex items-center gap-1 cursor-pointer ${
                  fleetFilter === 'offline' ? 'bg-rose-500 text-white' : 'bg-black/40 text-rose-400 hover:text-rose-300 border border-rose-500/30'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                <span>Đang OFF ({fleetStats.offlineCount})</span>
              </button>

              <button
                onClick={() => setFleetFilter('ai_on')}
                className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition flex items-center gap-1 cursor-pointer ${
                  fleetFilter === 'ai_on' ? 'bg-amber-400 text-black' : 'bg-black/40 text-amber-400 hover:text-amber-300 border border-amber-500/30'
                }`}
              >
                <Zap className="w-3 h-3" />
                <span>Có Bật AI ({fleetStats.aiOnCount})</span>
              </button>

              <button
                onClick={() => setFleetFilter('ai_off')}
                className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition cursor-pointer ${
                  fleetFilter === 'ai_off' ? 'bg-neutral-300 text-black' : 'bg-black/40 text-neutral-400 hover:text-white border border-white/10'
                }`}
              >
                AI Tắt ({fleetStats.aiOffCount})
              </button>

              <button
                onClick={() => setFleetFilter('housing')}
                className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition cursor-pointer ${
                  fleetFilter === 'housing' ? 'bg-blue-500 text-black' : 'bg-black/40 text-blue-400 hover:text-blue-300 border border-blue-500/30'
                }`}
              >
                Chuồng 166m (24)
              </button>

              <button
                onClick={() => setFleetFilter('milking')}
                className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition cursor-pointer ${
                  fleetFilter === 'milking' ? 'bg-purple-500 text-white' : 'bg-black/40 text-purple-400 hover:text-purple-300 border border-purple-500/30'
                }`}
              >
                Khu Vắt Sữa (6)
              </button>
            </div>

            {/* Search Input */}
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-black/60 border border-white/15 rounded-md px-2.5 py-1">
                <Search className="w-3.5 h-3.5 text-neutral-400 mr-2" />
                <input
                  type="text"
                  value={fleetSearch}
                  onChange={(e) => setFleetSearch(e.target.value)}
                  placeholder="Tìm mã hoặc tên camera..."
                  className="bg-transparent text-white text-xs font-mono outline-hidden w-44 sm:w-56"
                />
                {fleetSearch && (
                  <button onClick={() => setFleetSearch('')} className="text-neutral-500 hover:text-white">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Camera Grid View */}
          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredCameras.map((cam) => {
                const conf = cameraConfigs[cam.id] || DEFAULT_DEEP_AI_CONFIG;
                const isReal = cam.id === 'real-broadcast-cam';

                return (
                  <div
                    key={cam.id}
                    className={`rounded-lg border flex flex-col overflow-hidden transition-all duration-200 ${
                      !conf.isOnline
                        ? 'bg-[#15161b]/60 border-neutral-800 opacity-70'
                        : conf.isAiEnabled
                        ? 'bg-[#151821] border-[#384052] hover:border-amber-400/60 shadow-lg'
                        : 'bg-[#151821] border-neutral-700/60 hover:border-neutral-500'
                    }`}
                  >
                    {/* Card Top Banner */}
                    <div className="p-3 border-b border-white/5 flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${conf.isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
                          <h3 className="font-mono font-black text-sm text-white tracking-wider flex items-center gap-1.5">
                            {cam.code}
                            {isReal && (
                              <span className="px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-400 border border-rose-500/40 text-[9.5px]">
                                REAL CAM
                              </span>
                            )}
                          </h3>
                        </div>
                        <p className="text-[11px] text-neutral-400 font-mono mt-0.5 truncate max-w-[200px]" title={cam.name}>
                          {cam.name}
                        </p>
                      </div>

                      {/* Status Badges */}
                      <div className="flex flex-col items-end gap-1">
                        {/* Power ON / OFF Badge & Toggle */}
                        <button
                          onClick={() => toggleCameraPower(cam.id)}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 transition cursor-pointer ${
                            conf.isOnline
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-900'
                              : 'bg-rose-950 text-rose-300 border border-rose-500/40 hover:bg-rose-900'
                          }`}
                          title="Click để Bật / Tắt nguồn camera này"
                        >
                          <Power className="w-2.5 h-2.5" />
                          <span>{conf.isOnline ? 'ON (BẬT)' : 'OFF (TẮT)'}</span>
                        </button>

                        {/* AI Active Badge & Toggle */}
                        <button
                          onClick={() => toggleCameraAi(cam.id)}
                          disabled={!conf.isOnline}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 transition ${
                            !conf.isOnline
                              ? 'bg-neutral-900 text-neutral-600 border border-neutral-800 cursor-not-allowed'
                              : conf.isAiEnabled
                              ? 'bg-amber-950 text-amber-300 border border-amber-400/50 hover:bg-amber-900 cursor-pointer'
                              : 'bg-black/60 text-neutral-400 border border-white/10 hover:text-white cursor-pointer'
                          }`}
                          title="Click để Bật / Tắt mô hình AI cho camera này"
                        >
                          <Zap className="w-2.5 h-2.5 text-amber-400" />
                          <span>{conf.isAiEnabled ? 'AI BẬT' : 'AI TẮT'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Camera Video / Status Screen Thumbnail */}
                    <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden border-b border-white/5">
                      {!conf.isOnline ? (
                        <div className="flex flex-col items-center justify-center gap-2 text-neutral-500 font-mono">
                          <Power className="w-8 h-8 text-rose-500/60" />
                          <span className="text-xs font-bold text-rose-400/80 uppercase">MẤT TÍN HIỆU // CAMERA OFF</span>
                          <button
                            onClick={() => toggleCameraPower(cam.id)}
                            className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[10px]"
                          >
                            Bật Nguồn Lại
                          </button>
                        </div>
                      ) : isReal ? (
                        <img
                          src="http://localhost:8090/video_feed"
                          alt="Live Stream"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <video
                          src={conf.isAiEnabled && cam.aiStreamUrl ? cam.aiStreamUrl : cam.streamUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      )}

                      {/* Video Overlay Telemetry */}
                      {conf.isOnline && (
                        <>
                          <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/80 backdrop-blur-xs text-[9.5px] font-mono text-neutral-300 border border-white/10">
                            {conf.isAiEnabled ? '⚡ AI RUNNING' : 'RAW STREAM'}
                          </div>
                          <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 backdrop-blur-xs text-[9.5px] font-mono text-emerald-400 border border-white/10">
                            30.0 FPS · 24ms
                          </div>
                        </>
                      )}
                    </div>

                    {/* Active AI Modules Pills */}
                    <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10.5px] font-mono">
                          <span className="text-neutral-400">Mô hình AI kích hoạt:</span>
                          <span className="text-amber-400 font-bold">
                            {conf.isAiEnabled ? '5/5 Mô Hình' : '0 (Đang Tắt)'}
                          </span>
                        </div>

                        {/* Module Tags */}
                        <div className="flex items-center gap-1 flex-wrap">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                              conf.isAiEnabled && conf.yoloDetect
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/30'
                                : 'bg-neutral-900 text-neutral-600 border border-neutral-800'
                            }`}
                          >
                            YOLO DETECT
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                              conf.isAiEnabled && conf.poseLameness
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/30'
                                : 'bg-neutral-900 text-neutral-600 border border-neutral-800'
                            }`}
                          >
                            POSE DÁNG ĐI
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                              conf.isAiEnabled && conf.tagOcr
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/30'
                                : 'bg-neutral-900 text-neutral-600 border border-neutral-800'
                            }`}
                          >
                            THẺ TAI OCR
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                              conf.isAiEnabled && conf.tmrFeeding
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/30'
                                : 'bg-neutral-900 text-neutral-600 border border-neutral-800'
                            }`}
                          >
                            MÁNG CỎ TMR
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                              conf.isAiEnabled && conf.mastitisThermal
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/30'
                                : 'bg-neutral-900 text-neutral-600 border border-neutral-800'
                            }`}
                          >
                            VIÊM VÚ SỐT
                          </span>
                        </div>

                        {/* Info details */}
                        <div className="text-[10px] text-neutral-400 font-mono pt-1 border-t border-white/5 space-y-0.5">
                          <div>📍 Khu vực: <span className="text-neutral-200">{cam.zone}</span></div>
                          <div>🐄 Đàn bò theo dõi: <span className="text-white font-bold">{cam.cowCount.total} cá thể</span></div>
                        </div>
                      </div>

                      {/* Card Action Buttons */}
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                        <button
                          onClick={() => handleInspectCameraDeep(cam.id)}
                          className="px-2.5 py-1.5 rounded bg-amber-400 hover:bg-amber-300 text-black font-mono font-black text-[11px] flex items-center justify-center gap-1 transition shadow cursor-pointer"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>TÙY CHỈNH AI SÂU</span>
                        </button>

                        <button
                          onClick={() => handleBroadcastCamToClient(cam)}
                          className="px-2.5 py-1.5 rounded bg-sky-950 hover:bg-sky-900 border border-sky-500/50 text-sky-300 font-mono font-bold text-[11px] flex items-center justify-center gap-1 transition cursor-pointer"
                          title="Ép màn hình Web Khách chuyển sang góc quay camera này"
                        >
                          <Zap className="w-3.5 h-3.5 text-sky-400" />
                          <span>ÉP PHÁT KHÁCH</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODE 2: SOI & TÙY CHỈNH AI CHUYÊN SÂU TỪNG CAMERA (STUDIO INSPECTOR)
          Tùy chỉnh sâu vào camera đang chọn: mô hình AI, threshold, source...
         ========================================================================= */}
      {adminMainMode === 'studio' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Camera Horizontal Quick Switcher Ribbon */}
          <div className="h-10 border-b border-[#252833] bg-[#14161d] px-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 text-xs font-mono">
            <span className="text-amber-400 font-bold flex items-center gap-1 mr-2 shrink-0">
              <Camera className="w-3.5 h-3.5 text-amber-400" />
              <span>CHỌN CAM:</span>
            </span>

            {allCameras.map((cam) => {
              const conf = cameraConfigs[cam.id] || DEFAULT_DEEP_AI_CONFIG;
              const isSelected = selectedCam.id === cam.id;

              return (
                <button
                  key={cam.id}
                  onClick={() => setSelectedCamId(cam.id)}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-amber-400 text-black shadow-[0_0_12px_rgba(251,191,36,0.5)] ring-1 ring-amber-300'
                      : !conf.isOnline
                      ? 'bg-neutral-900 text-rose-400 border border-rose-500/30'
                      : conf.isAiEnabled
                      ? 'bg-black/60 text-emerald-400 border border-emerald-500/30 hover:border-emerald-400'
                      : 'bg-black/60 text-neutral-300 border border-white/10 hover:text-white'
                  }`}
                  title={`${cam.code}: ${cam.name} (${conf.isOnline ? (conf.isAiEnabled ? 'ON + AI' : 'ON (Raw)') : 'OFF'})`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      !conf.isOnline
                        ? 'bg-rose-500'
                        : conf.isAiEnabled
                        ? 'bg-emerald-400'
                        : 'bg-neutral-400'
                    }`}
                  />
                  <span>{cam.code}</span>
                  {isSelected && <span className="text-[9px] font-black uppercase">(ĐANG SOI)</span>}
                </button>
              );
            })}
          </div>

          {/* Sub-bar: Soi cá thể bò trong camera này */}
          <div className="h-9 border-b border-[#252833] bg-[#181b24] px-3 flex items-center justify-between text-xs font-mono shrink-0 overflow-x-auto no-scrollbar gap-2">
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-neutral-400 text-[10.5px]">CÁ THỂ BÒ TRONG {selectedCam.code} ({cowsInCam.length}):</span>
              {cowsInCam.map((c) => {
                const isSelected = activeCow?.id === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => {
                      setSelectedCowId(c.id);
                      setAiZoomLevel(1.5);
                    }}
                    className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-bold transition flex items-center gap-1 cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-400 text-black shadow ring-1 ring-emerald-300'
                        : c.severity === 'critical'
                        ? 'bg-rose-950/60 text-rose-300 border border-rose-500/40'
                        : 'bg-black/60 text-neutral-300 border border-white/10 hover:text-white'
                    }`}
                  >
                    <span>#{c.id}</span>
                    <span className="text-[9px] opacity-75">
                      {c.conditionType === 'healthy' ? 'Khỏe' : c.conditionType === 'fever' ? 'Sốt' : c.conditionType === 'mastitis' ? 'Vú' : 'Què'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleBroadcastCamToClient(selectedCam)}
                className="px-2.5 py-0.5 rounded bg-sky-500 text-black font-extrabold text-[10.5px] flex items-center gap-1 shadow cursor-pointer"
              >
                <Zap className="w-3 h-3" />
                <span>ÉP CHIẾU {selectedCam.code} SANG WEB KHÁCH</span>
              </button>
            </div>
          </div>

          {/* Main 2-Column Split: Video Screen Left (65%) + Deep AI Settings Right (35%) */}
          <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
            {/* LEFT: Live Video Screen & Player */}
            <div className="flex-1 flex flex-col bg-black overflow-hidden relative">
              <div className="flex-1 relative flex items-center justify-center overflow-hidden">
                {!selectedCamConfig.isOnline ? (
                  <div className="flex flex-col items-center justify-center gap-3 text-neutral-400 font-mono p-6 text-center">
                    <Power className="w-16 h-16 text-rose-500 animate-pulse" />
                    <h3 className="text-base font-bold text-rose-400 uppercase">
                      CAMERA {selectedCam.code} HIỆN ĐANG TẮT NGUỒN (OFFLINE)
                    </h3>
                    <p className="text-xs text-neutral-400 max-w-md">
                      Mất tín hiệu kết nối hoặc camera đã bị tắt trong hệ thống. Hãy bật lại nguồn camera để tiếp tục giám sát.
                    </p>
                    <button
                      onClick={() => toggleCameraPower(selectedCam.id)}
                      className="px-4 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs flex items-center gap-2 cursor-pointer shadow"
                    >
                      <Power className="w-4 h-4" />
                      <span>BẬT NGUỒN CAMERA NÀY</span>
                    </button>
                  </div>
                ) : usePythonLive || selectedCam.id === 'real-broadcast-cam' ? (
                  <img
                    src="http://localhost:8090/video_feed"
                    alt="Python AI Live Feed"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      transform: `scale(${aiZoomLevel})`,
                      transition: 'transform 0.25s ease'
                    }}
                  />
                ) : (
                  <video
                    ref={videoRef}
                    key={selectedCam.id + effectiveVideoSrc}
                    src={effectiveVideoSrc}
                    autoPlay
                    loop={isLoop}
                    muted={isMuted}
                    playsInline
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      transform: `scale(${aiZoomLevel})`,
                      transition: 'transform 0.25s ease'
                    }}
                  />
                )}

                {/* Tactical HUD Overlay */}
                {selectedCamConfig.isOnline && (
                  <>
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <div className="px-2.5 py-1 rounded bg-black/85 backdrop-blur-md border border-white/15 text-xs font-mono text-white flex items-center gap-2 shadow">
                        <span className={`w-2 h-2 rounded-full ${selectedCamConfig.isAiEnabled ? 'bg-emerald-400 animate-pulse' : 'bg-neutral-400'}`} />
                        <span className="font-bold">{selectedCam.code}</span>
                        <span className="text-neutral-500">|</span>
                        <span className="text-amber-400 font-bold">{selectedCam.name}</span>
                      </div>

                      <div className="px-2 py-1 rounded bg-black/85 backdrop-blur-md border border-white/15 text-[11px] font-mono text-neutral-300">
                        {selectedCamConfig.isAiEnabled ? '⚡ AI ENGINE ACTIVE' : 'RAW VIDEO FEED'}
                      </div>
                    </div>

                    <div className="absolute top-3 right-3 flex items-center gap-1.5">
                      {/* Zoom Presets */}
                      <div className="flex items-center gap-1 bg-black/85 backdrop-blur p-0.5 rounded-lg border border-white/15 shadow">
                        <button
                          onClick={() => setAiZoomLevel(1.0)}
                          className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-bold ${
                            aiZoomLevel === 1.0 ? 'bg-amber-400 text-black' : 'text-neutral-300 hover:text-white'
                          }`}
                        >
                          1.0x Chuẩn
                        </button>
                        <button
                          onClick={() => setAiZoomLevel(1.5)}
                          className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-bold ${
                            aiZoomLevel === 1.5 ? 'bg-amber-400 text-black' : 'text-neutral-300 hover:text-white'
                          }`}
                        >
                          1.5x Soi
                        </button>
                        <button
                          onClick={() => setAiZoomLevel(2.0)}
                          className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-bold ${
                            aiZoomLevel === 2.0 ? 'bg-amber-400 text-black' : 'text-neutral-300 hover:text-white'
                          }`}
                        >
                          2.0x Cận
                        </button>
                      </div>
                    </div>

                    <div className="absolute bottom-3 left-3 right-3 px-3 py-1.5 rounded-lg bg-black/85 backdrop-blur-md border border-white/15 flex items-center justify-between text-xs font-mono text-white">
                      <div className="flex items-center gap-3">
                        <span className="text-neutral-400">Độ phân giải: <b className="text-white">1080p (1920×1080)</b></span>
                        <span className="text-neutral-400">FPS: <b className="text-emerald-400">{selectedCamConfig.targetFps} FPS</b></span>
                        <span className="text-neutral-400">Độ trễ: <b className="text-sky-300">22ms</b></span>
                      </div>
                      <div className="text-amber-400 font-bold">
                        {cowsInCam.length} Bò Trong Tầm Nhìn // {activeCow ? `Đang soi #${activeCow.id}` : 'Toàn cảnh'}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* RIGHT: DEEP AI CONFIGURATION PANEL FOR SELECTED CAMERA (35%) */}
            <div className="w-full lg:w-96 border-l border-[#2d313c] bg-[#161922] flex flex-col shrink-0 overflow-y-auto p-4 space-y-4">
              {/* Header Box */}
              <div className="p-3 rounded-lg bg-black/40 border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-black text-sm text-white flex items-center gap-1.5">
                    <Settings className="w-4 h-4 text-amber-400" />
                    <span>CẤU HÌNH AI SÂU: {selectedCam.code}</span>
                  </span>
                  <span className="text-[10px] font-mono text-neutral-400">ID: {selectedCam.id}</span>
                </div>
                <p className="text-[11px] font-mono text-neutral-300">
                  {selectedCam.name} ({selectedCam.zone})
                </p>

                {/* Master Power & AI Switch for this specific camera */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                  <button
                    onClick={() => toggleCameraPower(selectedCam.id)}
                    className={`py-1.5 rounded text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      selectedCamConfig.isOnline
                        ? 'bg-emerald-500 text-black shadow'
                        : 'bg-rose-950 text-rose-300 border border-rose-500/50'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{selectedCamConfig.isOnline ? 'NGUỒN: ĐANG BẬT' : 'NGUỒN: ĐANG TẮT'}</span>
                  </button>

                  <button
                    onClick={() => toggleCameraAi(selectedCam.id)}
                    disabled={!selectedCamConfig.isOnline}
                    className={`py-1.5 rounded text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition ${
                      !selectedCamConfig.isOnline
                        ? 'bg-neutral-900 text-neutral-600 border border-neutral-800 cursor-not-allowed'
                        : selectedCamConfig.isAiEnabled
                        ? 'bg-amber-400 text-black shadow cursor-pointer'
                        : 'bg-black/60 text-neutral-300 border border-white/15 hover:text-white cursor-pointer'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>{selectedCamConfig.isAiEnabled ? 'AI: ĐANG BẬT' : 'AI: ĐANG TẮT'}</span>
                  </button>
                </div>
              </div>

              {/* 5 Deep AI Modules Toggle Checkboxes */}
              <div className="p-3 rounded-lg bg-black/40 border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-xs text-neutral-200">
                    MÔ HÌNH AI TRÊN {selectedCam.code}
                  </span>
                  <span className="text-[10.5px] font-mono text-amber-400">Tùy biến riêng</span>
                </div>

                <div className="space-y-2 text-xs font-mono">
                  {/* Module 1: YOLO Detect */}
                  <label className="flex items-center justify-between p-2 rounded bg-black/30 border border-white/5 hover:border-white/15 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedCamConfig.yoloDetect}
                        onChange={(e) => updateSingleCameraConfig(selectedCam.id, { yoloDetect: e.target.checked })}
                        className="rounded accent-amber-400"
                      />
                      <span>Phát hiện cá thể bò (YOLO26m)</span>
                    </div>
                    <span className="text-[10px] text-emerald-400 font-bold">98.9%</span>
                  </label>

                  {/* Module 2: Pose & Lameness */}
                  <label className="flex items-center justify-between p-2 rounded bg-black/30 border border-white/5 hover:border-white/15 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedCamConfig.poseLameness}
                        onChange={(e) => updateSingleCameraConfig(selectedCam.id, { poseLameness: e.target.checked })}
                        className="rounded accent-amber-400"
                      />
                      <span>Khung xương & Tật què dáng đi (Sprecher 1-5)</span>
                    </div>
                    <span className="text-[10px] text-emerald-400 font-bold">98.6%</span>
                  </label>

                  {/* Module 3: Tag OCR */}
                  <label className="flex items-center justify-between p-2 rounded bg-black/30 border border-white/5 hover:border-white/15 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedCamConfig.tagOcr}
                        onChange={(e) => updateSingleCameraConfig(selectedCam.id, { tagOcr: e.target.checked })}
                        className="rounded accent-amber-400"
                      />
                      <span>Nhận diện số thẻ tai (CRNN Ear Tag)</span>
                    </div>
                    <span className="text-[10px] text-emerald-400 font-bold">99.1%</span>
                  </label>

                  {/* Module 4: TMR Feeding */}
                  <label className="flex items-center justify-between p-2 rounded bg-black/30 border border-white/5 hover:border-white/15 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedCamConfig.tmrFeeding}
                        onChange={(e) => updateSingleCameraConfig(selectedCam.id, { tmrFeeding: e.target.checked })}
                        className="rounded accent-amber-400"
                      />
                      <span>Giám sát máng ăn TMR & Tiếp cận cỏ</span>
                    </div>
                    <span className="text-[10px] text-emerald-400 font-bold">97.4%</span>
                  </label>

                  {/* Module 5: Mastitis Thermal */}
                  <label className="flex items-center justify-between p-2 rounded bg-black/30 border border-white/5 hover:border-white/15 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedCamConfig.mastitisThermal}
                        onChange={(e) => updateSingleCameraConfig(selectedCam.id, { mastitisThermal: e.target.checked })}
                        className="rounded accent-amber-400"
                      />
                      <span>Đo thân nhiệt & Cảnh báo bầu vú viêm cấp</span>
                    </div>
                    <span className="text-[10px] text-emerald-400 font-bold">96.8%</span>
                  </label>
                </div>
              </div>

              {/* Sliders: Thresholds per camera */}
              <div className="p-3 rounded-lg bg-black/40 border border-white/10 space-y-3 text-xs font-mono">
                <span className="font-bold text-neutral-200">NGƯỠNG NHẬN DIỆN RIÊNG</span>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Ngưỡng Tin Cậy (Confidence):</span>
                    <span className="text-amber-400 font-bold">{Math.round(selectedCamConfig.confThreshold * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="95"
                    value={Math.round(selectedCamConfig.confThreshold * 100)}
                    onChange={(e) => updateSingleCameraConfig(selectedCam.id, { confThreshold: Number(e.target.value) / 100 })}
                    className="w-full accent-amber-400"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Ngưỡng Lọc Trùng (IOU NMS):</span>
                    <span className="text-amber-400 font-bold">{Math.round(selectedCamConfig.iouThreshold * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="80"
                    value={Math.round(selectedCamConfig.iouThreshold * 100)}
                    onChange={(e) => updateSingleCameraConfig(selectedCam.id, { iouThreshold: Number(e.target.value) / 100 })}
                    className="w-full accent-amber-400"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Tần Số Xử Lý AI (Target FPS):</span>
                    <span className="text-emerald-400 font-bold">{selectedCamConfig.targetFps} FPS</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1 pt-1">
                    {[10, 15, 30, 60].map((fps) => (
                      <button
                        key={fps}
                        onClick={() => updateSingleCameraConfig(selectedCam.id, { targetFps: fps })}
                        className={`py-1 rounded text-[10.5px] font-bold border transition ${
                          selectedCamConfig.targetFps === fps
                            ? 'bg-emerald-500 text-black border-emerald-400 font-black'
                            : 'bg-black/50 text-neutral-400 border-white/10 hover:text-white'
                        }`}
                      >
                        {fps} FPS
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Visual Display Layers for this camera */}
              <div className="p-3 rounded-lg bg-black/40 border border-white/10 space-y-2 text-xs font-mono">
                <span className="font-bold text-neutral-200">LỚP HIỂN THỊ ĐỒ HỌA</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <label className="flex items-center gap-2 p-1.5 rounded bg-black/30 border border-white/5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedCamConfig.showBoundingBox}
                      onChange={(e) => updateSingleCameraConfig(selectedCam.id, { showBoundingBox: e.target.checked })}
                      className="accent-amber-400"
                    />
                    <span>Khung Bounding Box</span>
                  </label>

                  <label className="flex items-center gap-2 p-1.5 rounded bg-black/30 border border-white/5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedCamConfig.showSkeleton}
                      onChange={(e) => updateSingleCameraConfig(selectedCam.id, { showSkeleton: e.target.checked })}
                      className="accent-amber-400"
                    />
                    <span>Khung Xương Pose</span>
                  </label>

                  <label className="flex items-center gap-2 p-1.5 rounded bg-black/30 border border-white/5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedCamConfig.showTagId}
                      onChange={(e) => updateSingleCameraConfig(selectedCam.id, { showTagId: e.target.checked })}
                      className="accent-amber-400"
                    />
                    <span>Số Thẻ Tai OCR</span>
                  </label>

                  <label className="flex items-center gap-2 p-1.5 rounded bg-black/30 border border-white/5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedCamConfig.showHealthMetrics}
                      onChange={(e) => updateSingleCameraConfig(selectedCam.id, { showHealthMetrics: e.target.checked })}
                      className="accent-amber-400"
                    />
                    <span>Điểm Sức Khỏe</span>
                  </label>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2 pt-2">
                <button
                  onClick={() => handleBroadcastCamToClient(selectedCam)}
                  className="w-full py-2.5 rounded bg-sky-500 hover:bg-sky-400 text-black font-mono font-black text-xs flex items-center justify-center gap-2 shadow cursor-pointer"
                >
                  <Zap className="w-4 h-4" />
                  <span>ÉP CHIẾU {selectedCam.code} SANG WEB KHÁCH</span>
                </button>

                <button
                  onClick={() => {
                    syncService.sendCommand('TRIGGER_ALERT', {
                      title: `Cảnh báo thử nghiệm từ ${selectedCam.code}: Bò #VN-8842 đau móng chân độ 3`,
                      severity: 'critical'
                    });
                    if (onDispatchAction) onDispatchAction(`Đã bắn cảnh báo từ ${selectedCam.code} sang Web Khách!`);
                  }}
                  className="w-full py-2 rounded bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 text-rose-200 font-mono font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                  <span>BẮN CẢNH BÁO THỬ SANG KHÁCH</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODE 3: LƯỚI ĐA KÊNH MULTI-VIEW (2x2 / 3x3)
          Màn hình tường camera trực quan thời gian thực
         ========================================================================= */}
      {adminMainMode === 'multiview' && (
        <div className="flex-1 overflow-y-auto p-4 bg-[#0d0f14]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {allCameras.slice(0, 9).map((cam) => {
              const conf = cameraConfigs[cam.id] || DEFAULT_DEEP_AI_CONFIG;
              const isReal = cam.id === 'real-broadcast-cam';

              return (
                <div
                  key={cam.id}
                  className="rounded-lg border border-white/10 bg-black flex flex-col overflow-hidden aspect-video relative group"
                >
                  {/* Thumbnail / Video */}
                  <div className="w-full h-full relative flex items-center justify-center">
                    {!conf.isOnline ? (
                      <div className="flex flex-col items-center justify-center gap-1.5 text-neutral-500 font-mono">
                        <Power className="w-6 h-6 text-rose-500" />
                        <span className="text-[11px] font-bold text-rose-400">CAMERA OFFLINE</span>
                      </div>
                    ) : isReal ? (
                      <img src="http://localhost:8090/video_feed" alt="Real Cam" className="w-full h-full object-cover" />
                    ) : (
                      <video
                        src={conf.isAiEnabled && cam.aiStreamUrl ? cam.aiStreamUrl : cam.streamUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>

                  {/* Overlays */}
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/80 backdrop-blur-xs text-[10.5px] font-mono text-white flex items-center gap-1.5 border border-white/15">
                    <span className={`w-2 h-2 rounded-full ${conf.isOnline ? 'bg-emerald-400' : 'bg-rose-500'}`} />
                    <span className="font-bold">{cam.code}</span>
                  </div>

                  <div className="absolute top-2 right-2 flex items-center gap-1">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold ${
                        conf.isAiEnabled ? 'bg-amber-400 text-black' : 'bg-neutral-800 text-neutral-400'
                      }`}
                    >
                      {conf.isAiEnabled ? 'AI BẬT' : 'AI TẮT'}
                    </span>
                  </div>

                  {/* Bottom hover bar */}
                  <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black via-black/80 to-transparent flex items-center justify-between opacity-90 group-hover:opacity-100 transition">
                    <span className="text-[10.5px] font-mono text-neutral-300 truncate max-w-[180px]">
                      {cam.name}
                    </span>
                    <button
                      onClick={() => handleInspectCameraDeep(cam.id)}
                      className="px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-black text-[10.5px] font-mono font-bold cursor-pointer"
                    >
                      CHỈNH AI SÂU
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}
