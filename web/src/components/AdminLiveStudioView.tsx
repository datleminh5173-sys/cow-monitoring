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
  Camera
} from 'lucide-react';

interface AdminLiveStudioViewProps {
  onBackToClientWeb?: () => void;
  onDispatchAction?: (msg: string) => void;
}

export default function AdminLiveStudioView({ onBackToClientWeb, onDispatchAction }: AdminLiveStudioViewProps) {
  // 1. Sync State & AI Vision Config
  const [cfg, setCfg] = useState<AiVisionConfig>(() => getStoredAiVisionConfig());
  const [syncState, setSyncState] = useState<SyncState>(() => syncService.getState());
  const [activeTab, setActiveTab] = useState<'controls' | 'models' | 'health' | 'feed' | 'media' | 'export'>('controls');

  // 2. Camera & Detected Cow States (Replaces dummy mock data with 100% verified farm cameras)
  const allCameras: CameraDef[] = useMemo(() => getStoredCameras(), []);
  const [selectedCamId, setSelectedCamId] = useState<string>('m-cam-1'); // Default to CAM V-01 (Sân chờ vắt sữa)

  const selectedCam: CameraDef = useMemo(() => {
    return allCameras.find(c => c.id === selectedCamId || c.code === selectedCamId) || allCameras[0];
  }, [allCameras, selectedCamId]);

  const cowsInCam: DetectedCow[] = useMemo(() => {
    return getCowsForCamera(selectedCam.id, selectedCam.code);
  }, [selectedCam.id, selectedCam.code]);

  // Selected Cow within active camera (defaults to cow #59 for CAM V-01 or #30 for CAM 05)
  const [selectedCowId, setSelectedCowId] = useState<string>(() => {
    return selectedCamId === 'm-cam-1' ? '59' : (cowsInCam[0]?.id || '30');
  });

  const activeCow: DetectedCow = useMemo(() => {
    return cowsInCam.find(c => c.id === selectedCowId) || cowsInCam[0];
  }, [cowsInCam, selectedCowId]);

  // 3. Crop-Zoom & Focal Position State (Mặc định chuẩn 1.0x, không méo hình, không vẽ đè khung giả)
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

  // Video source filename & Python live server state
  const [videoFilename, setVideoFilename] = useState<string>('real_model_cbvd700_ai.mp4');
  const [pythonServerAvailable, setPythonServerAvailable] = useState<boolean>(false);
  const [usePythonLive, setUsePythonLive] = useState<boolean>(false);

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
        if (onDispatchAction) onDispatchAction(`Đã kết nối Camera thật [${pairCodeInput}] thành công! AI đang xử lý.`);
      } else {
        if (onDispatchAction) onDispatchAction(`Lỗi kết nối: ${data.message || 'Không thể mở luồng'}`);
      }
    } catch {
      if (onDispatchAction) onDispatchAction('Không thể kết nối Backend port 8090. Hãy đảm bảo webbo.bat đang chạy!');
    } finally {
      setIsConnectingCam(false);
    }
  };

  const handleDisconnectCameraTool = async () => {
    try {
      await fetch('http://localhost:8090/api/camera/disconnect', { method: 'POST' });
      setUsePythonLive(false);
      setRealCamInfo(null);
      if (onDispatchAction) onDispatchAction('Đã ngắt kết nối Camera thật, chuyển về video mẫu.');
    } catch {
      setUsePythonLive(false);
    }
  };

  // Realtime Live Telemetry values
  const [liveFps, setLiveFps] = useState<number>(59.8);

  // Listen to external Sync updates (from SSE or BroadcastChannel)
  useEffect(() => {
    const unsubConfig = syncService.onConfig((newCfg) => {
      setCfg(newCfg);
    });
    const unsubStatus = syncService.onStatus((st) => {
      setSyncState(st);
    });
    return () => {
      unsubConfig();
      unsubStatus();
    };
  }, []);

  // Sync video time when activeCow changes
  useEffect(() => {
    if (activeCow) {
      if (videoRef.current && activeCow.startTime !== undefined) {
        videoRef.current.currentTime = activeCow.startTime;
      }
    }
  }, [activeCow?.id]);

  // Dynamic Focal Point calculation (Interpolates smooth trajectory or bounding box center)
  const getFocalPosition = () => {
    if (!activeCow) return { x: 50, y: 50 };
    if (isAiAutoTrack && activeCow.trajectory && activeCow.trajectory.length > 0) {
      const t = currentTime;
      const traj = activeCow.trajectory;
      for (let i = 0; i < traj.length - 1; i++) {
        if (t >= traj[i].t && t <= traj[i + 1].t) {
          const ratio = (t - traj[i].t) / (traj[i + 1].t - traj[i].t);
          return {
            x: traj[i].x + (traj[i + 1].x - traj[i].x) * ratio,
            y: traj[i].y + (traj[i + 1].y - traj[i].y) * ratio
          };
        }
      }
      if (t <= traj[0].t) return { x: traj[0].x, y: traj[0].y };
      return { x: traj[traj.length - 1].x, y: traj[traj.length - 1].y };
    }
    return {
      x: activeCow.boxCoords ? activeCow.boxCoords.x + activeCow.boxCoords.w / 2 : 50,
      y: activeCow.boxCoords ? activeCow.boxCoords.y + activeCow.boxCoords.h / 2 : 50
    };
  };

  const focal = getFocalPosition();

  // Video time tracking
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const cur = videoRef.current.currentTime;
      const dur = videoRef.current.duration || 56.5;
      setCurrentTime(cur);
      setDuration(dur);
      setCurrentFrame(Math.floor((cur / dur) * totalFrames));
    }
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  const seekTimeline = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    const target = pos * duration;
    videoRef.current.currentTime = target;
    setCurrentTime(target);
  };

  const stepFrame = (frames: number) => {
    if (!videoRef.current) return;
    const frameTime = 1 / 30;
    videoRef.current.currentTime = Math.max(0, Math.min(duration, videoRef.current.currentTime + frames * frameTime));
  };

  const jumpSeconds = (secs: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = Math.max(0, Math.min(duration, videoRef.current.currentTime + secs));
  };

  // Central config updater that immediately broadcasts to Web Khách & Python Backend (:8090)
  const updateAiConfig = (partial: Partial<AiVisionConfig>, label?: string) => {
    const updated: AiVisionConfig = { ...cfg, ...partial };
    setCfg(updated);
    syncService.updateConfig(updated);

    // Sync live stream python server on port 8090
    fetch('http://localhost:8090/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: updated.mode,
        conf: updated.conf,
        conf_kpt: updated.confKpt,
        iou_filter_thresh: updated.iou,
        imgsz: updated.imgsz,
        crop_imgsz: updated.cropImgsz,
        crop_zoom_pose: updated.cropZoomPose,
        turbo_mode: updated.turboMode,
        layer_box: updated.layerBox,
        layer_skeleton: updated.layerSkeleton,
        layer_mask: updated.layerMask,
        layer_depth: updated.layerDepth,
        layer_health: updated.layerHealth,
        layer_eartag: updated.layerEartag,
      }),
    }).catch(() => {});

    if (label && onDispatchAction) {
      onDispatchAction(`[SYNC ADMIN ➔ KHÁCH] ${label}`);
    }
  };

  // Remote Commands sent to Web Khách
  const sendRemoteCommand = (type: RemoteCommandType, payload: any, label: string) => {
    syncService.sendCommand(type, payload);
    if (onDispatchAction) {
      onDispatchAction(`[ĐIỀU KHIỂN KHÁCH] ${label}`);
    }
  };

  // Handler to switch Cow with CAD Zoom-In 4-in-1 inspection & Broadcast to Client
  const handleSelectCowAndZoom = (cow: DetectedCow) => {
    setSelectedCowId(cow.id);
    const zoomVal = cow.zoomScale || 3.8;
    setAiZoomLevel(zoomVal);
    setIsAiAutoTrack(true);
    if (videoRef.current && cow.startTime !== undefined) {
      videoRef.current.currentTime = cow.startTime;
    }
    sendRemoteCommand(
      'SELECT_COW',
      { cowId: cow.id, camId: selectedCam.id, barnType: selectedCam.barnType },
      `Xem chi tiết chẩn đoán bò #${cow.id} (Zoom ${zoomVal.toFixed(1)}x)`
    );
  };

  // Handler to switch Camera
  const handleSelectCamera = (camId: string) => {
    setSelectedCamId(camId);
    const cam = allCameras.find(c => c.id === camId || c.code === camId);
    if (cam) {
      const cows = getCowsForCamera(cam.id, cam.code);
      if (cows.length > 0) {
        setSelectedCowId(cows[0].id);
        setAiZoomLevel(1.0);
      } else {
        setAiZoomLevel(1.0);
      }
      sendRemoteCommand(
        'SELECT_COW',
        { cowId: cows[0]?.id, camId: cam.id, barnType: cam.barnType },
        `Chuyển góc nhìn camera sang ${cam.code} (${cam.name})`
      );
    }
  };

  // Format MM:SS helper
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const effectiveVideoSrc = usePythonLive
    ? undefined
    : (activeCow?.cropVideoUrl || selectedCam?.streamUrl || '/media/real_model_cbvd700_ai.mp4');

  return (
    <div className="flex flex-col h-screen w-screen bg-[#181818] text-neutral-100 font-sans select-none overflow-hidden">
      {/* 👑 1. TOP MASTER APP BAR (SUMO STUDIO BRANDING & LIVE SYNC STATUS) */}
      <header className="h-12 border-b border-[#666666] bg-[#363636] px-3 flex items-center justify-between shrink-0 z-30">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
            <h1 className="text-sm font-extrabold tracking-wide text-amber-400 uppercase font-mono">
              SUMO STUDIO MASTER CONTROLLER
            </h1>
          </div>
          <span className="px-2 py-0.5 rounded bg-amber-400/10 border border-amber-400/30 text-amber-300 text-[10px] font-mono font-bold">
            TH TRUE MILK × SUMO AI LIVE OPS
          </span>
          <span className="hidden md:inline text-neutral-400 text-xs font-mono">
            Trạm Giám Sát Điều Khiển Trực Tiếp Web Khách (Zero Latency)
          </span>
        </div>

        {/* Action Controls & Master Live Sync Status */}
        <div className="flex items-center gap-2">
          {/* File Picker */}
          <label className="px-2.5 py-1 rounded bg-neutral-900 hover:bg-neutral-800 border border-white/10 text-neutral-300 hover:text-white text-xs font-mono flex items-center gap-1.5 cursor-pointer transition-all">
            <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">NẠP VIDEO</span>
            <input
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  const file = e.target.files[0];
                  setVideoFilename(file.name);
                  if (videoRef.current) {
                    videoRef.current.src = URL.createObjectURL(file);
                    videoRef.current.play();
                    setIsPlaying(true);
                  }
                }
              }}
            />
          </label>

          <button
            onClick={() => onDispatchAction && onDispatchAction('Đang xuất video AI gắn nhãn (H.264 60FPS)...')}
            className="px-2.5 py-1 rounded bg-amber-400 text-black hover:bg-amber-300 text-xs font-mono font-extrabold flex items-center gap-1.5 shadow-[0_0_15px_rgba(251,191,36,0.3)] transition-all"
          >
            <FileDown className="w-3.5 h-3.5 text-black" />
            <span>XUẤT VIDEO AI</span>
          </button>

          {/* Master Live Sync Status Pill */}
          <div
            className={`px-3 py-1 rounded-full text-xs font-mono font-bold flex items-center gap-2 border ${
              syncState.isConnected
                ? 'bg-emerald-950/60 border-emerald-500 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.25)]'
                : 'bg-amber-950/60 border-amber-500/60 text-amber-300'
            }`}
            title="Đồng bộ hai chiều với Web Khách (TH True Milk)"
          >
            <span className={`w-2 h-2 rounded-full ${syncState.isConnected ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}`} />
            <span>LIVE SYNC: {syncState.clientsCount} THIẾT BỊ KHÁCH</span>
          </div>

          {/* Quick link to client web */}
          <button
            onClick={() => window.open('/', '_blank')}
            className="hidden sm:flex px-2.5 py-1 rounded bg-sky-950/50 hover:bg-sky-900/60 border border-sky-500/40 text-sky-300 text-xs font-mono items-center gap-1.5 transition-all"
            title="Mở tab Web Khách (TH True Milk) để đối chiếu điều khiển song song"
          >
            <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
            <span>MỞ WEB KHÁCH (TAB RIÊNG)</span>
          </button>

          {onBackToClientWeb && (
            <button
              onClick={onBackToClientWeb}
              className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-mono transition-all"
            >
              VỀ GIAO DIỆN CHÍNH
            </button>
          )}
        </div>
      </header>

      {/* 📡 2. TRẠM KẾT NỐI CAMERA THẬT & LUỒNG LIVE AI REALTIME (SUMO BROADCASTER) */}
      <div className="border-b border-[#555] bg-[#222222] px-3.5 py-2 flex flex-wrap items-center justify-between text-xs font-mono gap-3 shrink-0">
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
              Chưa kết nối Camera thật (Đang dùng video mẫu)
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
                    camId: 'CAM 05',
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

          {/* Quick open broadcaster tool */}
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

      {/* 🎮 3. MASTER REMOTE DISPATCH DOCK (ÉP ĐIỀU KHIỂN & SOI CÁ THỂ WEB KHÁCH) */}
      <div className="h-10 border-b border-[#666666] bg-[#363636] px-3 flex items-center justify-between text-xs font-mono shrink-0 overflow-x-auto no-scrollbar gap-2">
        {/* Quick Camera Selector */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-amber-400 font-bold flex items-center gap-1">
            <Camera className="w-3.5 h-3.5 text-amber-400" />
            <span>CAM:</span>
          </span>
          <button
            onClick={() => handleSelectCamera('m-cam-1')}
            className={`px-2 py-0.5 rounded text-[11px] font-bold transition-all ${
              selectedCamId === 'm-cam-1'
                ? 'bg-amber-400 text-black shadow'
                : 'bg-black/60 text-neutral-300 hover:text-white border border-white/10'
            }`}
          >
            CAM V-01 (Vắt Sữa)
          </button>
          <button
            onClick={() => handleSelectCamera('h-cam-05')}
            className={`px-2 py-0.5 rounded text-[11px] font-bold transition-all ${
              selectedCamId === 'h-cam-05'
                ? 'bg-amber-400 text-black shadow'
                : 'bg-black/60 text-neutral-300 hover:text-white border border-white/10'
            }`}
          >
            CAM 05 (Chuồng 166m)
          </button>
        </div>

        {/* Dynamic Cow Selector Chips (Clicking immediately triggers Crop-Zoom like in 4-in-1) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-neutral-400 text-[10px]">SOI BÒ TRONG CAM ({cowsInCam.length}):</span>
          {cowsInCam.map((c) => {
            const isSelected = activeCow?.id === c.id;
            return (
              <button
                key={c.id}
                onClick={() => handleSelectCowAndZoom(c)}
                className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-400 text-black shadow-[0_0_12px_rgba(52,211,153,0.5)] ring-1 ring-emerald-300'
                    : c.severity === 'critical'
                    ? 'bg-rose-950/40 text-rose-300 border border-rose-500/30 hover:bg-rose-900/50'
                    : c.severity === 'warning'
                    ? 'bg-amber-950/40 text-amber-300 border border-[#666666] hover:bg-amber-900/50'
                    : 'bg-neutral-900 text-neutral-300 border border-white/10 hover:text-white'
                }`}
                title={`Click để phóng to Bò #${c.id} (${c.conditionTitle})`}
              >
                {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-black animate-ping" />}
                <span>#{c.id}</span>
                <span className="text-[9px] opacity-80">
                  {c.conditionType === 'healthy' ? 'Khỏe' : c.conditionType === 'fever' ? 'Sốt' : c.conditionType === 'mastitis' ? 'Vú' : 'Què'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Master Remote Commands to Client Web */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-neutral-500 text-[10px]">LỆNH KHÁCH:</span>
          {/* Ép Web Khách chiếu Intro */}
          <button
            onClick={() => sendRemoteCommand('INTRO', { active: true }, 'Ép Web Khách phát phim Intro')}
            className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-300 font-bold flex items-center gap-1 transition-all"
          >
            <Sparkles className="w-3 h-3 text-amber-400" />
            <span>INTRO</span>
          </button>

          {/* Ép Web Khách chuyển Tab */}
          <button
            onClick={() => sendRemoteCommand('NAVIGATE', { view: 'overview' }, 'Chuyển màn hình Khách sang Tổng Quan')}
            className="px-1.5 py-0.5 rounded bg-black/50 hover:bg-neutral-800 border border-white/10 text-neutral-300 hover:text-white transition-all text-[10.5px]"
          >
            4-in-1
          </button>
          <button
            onClick={() => sendRemoteCommand('NAVIGATE', { view: 'housing_barn' }, 'Chuyển màn hình Khách sang Chuồng Nuôi 166m')}
            className="px-1.5 py-0.5 rounded bg-black/50 hover:bg-neutral-800 border border-white/10 text-neutral-300 hover:text-white transition-all text-[10.5px]"
          >
            Chuồng 166m
          </button>
          <button
            onClick={() => sendRemoteCommand('NAVIGATE', { view: 'video_wall' }, 'Chuyển màn hình Khách sang Dàn Cam 6x')}
            className="px-1.5 py-0.5 rounded bg-black/50 hover:bg-neutral-800 border border-white/10 text-neutral-300 hover:text-white transition-all text-[10.5px]"
          >
            Dàn Cam
          </button>
          <button
            onClick={() => sendRemoteCommand('NAVIGATE', { view: 'cow_health' }, 'Chuyển màn hình Khách sang Hồ Sơ Bệnh')}
            className="px-1.5 py-0.5 rounded bg-black/50 hover:bg-neutral-800 border border-white/10 text-neutral-300 hover:text-white transition-all text-[10.5px]"
          >
            Hồ Sơ
          </button>

          {/* Bắn Cảnh Báo Khẩn sang Khách */}
          <button
            onClick={() =>
              sendRemoteCommand(
                'TRIGGER_ALERT',
                {
                  cowId: activeCow ? activeCow.id : 'VN-7715',
                  title: `BÁO ĐỘNG LÂM SÀNG: ${activeCow ? activeCow.conditionTitle.toUpperCase() : 'BÒ LỆCH TƯ THẾ'}`,
                  severity: activeCow?.severity || 'critical'
                },
                `Bắn cảnh báo khẩn cấp ca bò #${activeCow?.id} sang màn hình Khách`
              )
            }
            className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-extrabold flex items-center gap-1 shadow-[0_0_10px_rgba(225,29,72,0.4)] ml-1 transition-all text-[10.5px]"
          >
            <ShieldAlert className="w-3 h-3 text-white" />
            <span>BÁO ĐỘNG</span>
          </button>
        </div>
      </div>

      {/* 🖥️ 3. MAIN WORKSPACE (LEFT: VIDEO PLAYER STUDIO WITH REAL 4-IN-1 CROP-ZOOM | RIGHT: INSPECTOR) */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* === KHU VỰC TRÁI: VIDEO PLAYER VỚI CƠ CHẾ CROP-ZOOM THỰC TẾ === */}
        <div className="flex-1 flex flex-col bg-[#050608] overflow-hidden relative">
          {/* Vùng Khung hình Video Phóng to Bounding Box hình chữ nhật chuẩn tỷ lệ */}
          <div className="flex-1 relative flex items-center justify-center overflow-hidden bg-black min-h-[260px]">
            {/* Top HUD Controls: Khớp 100% thanh điều khiển Cột 3 trong ảnh 4-in-1 */}
            <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-20 pointer-events-auto">
              {/* Left HUD: LOCK BBOX status pill & Mode */}
              <div className="flex items-center gap-2">
                <div className="px-2.5 py-1 rounded bg-black/85 backdrop-blur border border-emerald-500/40 text-[11px] font-mono text-emerald-300 flex items-center gap-1.5 shadow">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span className="font-bold">LOCK BBOX: {aiZoomLevel}x</span>
                  <span className="text-neutral-500">|</span>
                  <span className="text-white font-bold">{cfg.mode === 'all_in_one' ? '4-IN-1' : cfg.mode.toUpperCase()}</span>
                  <span className="text-neutral-500">|</span>
                  <span className="text-amber-300 font-bold">
                    {activeCow ? `Bò #${activeCow.id} (${activeCow.conditionType === 'healthy' ? 'ỔN ĐỊNH' : activeCow.conditionType === 'fever' ? 'NGHI SỐT' : activeCow.conditionType === 'mastitis' ? 'CĂNG VÚ' : 'QUÈ'})` : selectedCam.code}
                  </span>
                </div>

                {/* Switch Offline / Python Live Mode */}
                <button
                  onClick={() => setUsePythonLive(false)}
                  className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-bold flex items-center gap-1 transition-all ${
                    !usePythonLive
                      ? 'bg-amber-400 text-black border border-amber-300'
                      : 'bg-black/75 backdrop-blur text-neutral-400 hover:text-white border border-white/20'
                  }`}
                >
                  <Video className="w-3 h-3" />
                  <span>Video AI Mẫu</span>
                </button>

                <button
                  onClick={() => {
                    setUsePythonLive(true);
                    if (onDispatchAction) {
                      onDispatchAction(
                        pythonServerAvailable
                          ? 'Đã kết nối trực tiếp Luồng AI Python Port 8090'
                          : 'Đang kết nối luồng http://localhost:8090/video_feed...'
                      );
                    }
                  }}
                  className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-bold flex items-center gap-1 transition-all ${
                    usePythonLive
                      ? 'bg-emerald-500 text-black border border-emerald-400'
                      : pythonServerAvailable
                      ? 'bg-emerald-950/80 backdrop-blur text-emerald-300 hover:text-emerald-200 border border-emerald-500/60 animate-pulse'
                      : 'bg-black/75 backdrop-blur text-neutral-500 hover:text-neutral-300 border border-white/20'
                  }`}
                  title="Kết nối trực tiếp vào luồng stream từ Python live_stream/server.py (Port 8090)"
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${pythonServerAvailable ? 'bg-emerald-400 animate-ping' : 'bg-neutral-500'}`} />
                  <span>Luồng Live :8090</span>
                </button>
              </div>

              {/* Right HUD: Zoom Level Presets (1.0x Chuẩn Toàn Cảnh, 1.5x, 2.0x) */}
              <div className="flex items-center gap-1 bg-black/85 backdrop-blur p-0.5 rounded-lg border border-white/15 shadow">
                <button
                  onClick={() => {
                    setAiZoomLevel(1.0);
                    setIsAiAutoTrack(false);
                    if (onDispatchAction) onDispatchAction('Toàn cảnh camera 1080P (1.0x)');
                  }}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-all cursor-pointer ${
                    aiZoomLevel === 1.0
                      ? 'bg-emerald-500 text-black shadow'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                  title="Toàn cảnh chuẩn 1080P 1.0x"
                >
                  1.0x TOÀN CẢNH
                </button>

                <button
                  onClick={() => {
                    setAiZoomLevel(3.8);
                    setIsAiAutoTrack(true);
                    if (onDispatchAction) onDispatchAction('Zoom In 4-in-1 Cá Thể (3.8x · 600P)');
                  }}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-all cursor-pointer ${
                    Math.abs(aiZoomLevel - 3.8) < 0.2
                      ? 'bg-amber-400 text-black shadow'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                  title="Phóng to cá thể 3.8x (600P)"
                >
                  3.8x CROP-ZOOM
                </button>

                <button
                  onClick={() => {
                    setAiZoomLevel(5.2);
                    setIsAiAutoTrack(true);
                    if (onDispatchAction) onDispatchAction('Siêu cận cảnh móng & bầu vú (5.2x)');
                  }}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-all cursor-pointer ${
                    Math.abs(aiZoomLevel - 5.2) < 0.2
                      ? 'bg-cyan-400 text-black shadow'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                  title="Siêu cận cảnh móng & bầu vú (5.2x)"
                >
                  5.2x CẬN CẢNH
                </button>

                <button
                  onClick={togglePlay}
                  className="p-1.5 rounded text-neutral-300 hover:text-white hover:bg-white/10 cursor-pointer ml-1"
                  title={isPlaying ? "Tạm dừng video" : "Tiếp tục phát"}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Video Player hoặc Python Live Feed (Không vẽ đè khung giả, video đã có AI Bounding Box) */}
            {usePythonLive ? (
              <img
                src="http://localhost:8090/video_feed"
                alt="Livestock Realtime Python AI Feed (:8090)"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transformOrigin: aiZoomLevel > 1.0 ? `${focal.x}% ${focal.y}%` : 'center center',
                  transform: aiZoomLevel > 1.0 ? `scale(${aiZoomLevel})` : 'none',
                  transition: 'transform 0.3s ease-out'
                }}
                className={`max-w-full max-h-full transition-opacity duration-300 ${
                  cfg.viewMode === 'black_canvas' ? 'opacity-0' : 'opacity-100'
                }`}
                onError={() => {
                  setUsePythonLive(false);
                  setPythonServerAvailable(false);
                  if (onDispatchAction) {
                    onDispatchAction('⚠️ Không thể kết nối Port 8090. Hãy bật launchers/start_live_video.bat');
                  }
                }}
              />
            ) : (
              <video
                ref={videoRef}
                key={activeCow ? activeCow.id + effectiveVideoSrc : selectedCam.id}
                src={effectiveVideoSrc}
                autoPlay
                loop={isLoop}
                muted={isMuted}
                playsInline
                onTimeUpdate={handleTimeUpdate}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transformOrigin: aiZoomLevel > 1.0 ? `${focal.x}% ${focal.y}%` : 'center center',
                  transform: aiZoomLevel > 1.0 ? `scale(${aiZoomLevel})` : 'none',
                  transition: 'transform 0.3s ease-out'
                }}
                className={`max-w-full max-h-full transition-opacity duration-300 ${
                  cfg.viewMode === 'black_canvas' ? 'opacity-0' : 'opacity-100'
                }`}
              />
            )}

            {/* Reticle Brackets overlay for CAD Zoom 4-in-1 inspection */}
            {aiZoomLevel > 1.0 && (
              <div className="absolute inset-0 pointer-events-none z-10">
                <div className="absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 border-amber-400" />
                <div className="absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-amber-400" />
                <div className="absolute bottom-16 left-4 w-6 h-6 border-b-2 border-l-2 border-amber-400" />
                <div className="absolute bottom-16 right-4 w-6 h-6 border-b-2 border-r-2 border-amber-400" />
                <div className="absolute top-4 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded bg-black/85 border border-amber-500/50 text-[10px] text-amber-400 font-mono font-bold tracking-wider shadow">
                  🎯 CROP-ZOOM IN 4-IN-1: #{activeCow?.id} ({aiZoomLevel.toFixed(1)}X · 600P)
                </div>
              </div>
            )}

            {/* Bottom HUD Overlay: Chẩn đoán lâm sàng & Khuyến nghị thú y nổi trên video */}
            {activeCow && (
              <div className="absolute bottom-3 left-3 right-3 p-2.5 rounded-lg bg-black/90 backdrop-blur-md border border-emerald-500/30 text-xs font-mono pointer-events-none z-10 shadow-lg space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-2 truncate">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-black font-extrabold text-[10px]">
                      MÃ {activeCow.codeIndex ? (activeCow.codeIndex < 10 ? `0${activeCow.codeIndex}` : activeCow.codeIndex) : '01'} · #{activeCow.id}
                    </span>
                    <span className="text-emerald-400 font-bold">LÂM SÀNG:</span>
                    <span className="text-neutral-100 font-medium truncate">{activeCow.conditionDetail}</span>
                  </div>
                  <span className="text-neutral-300 text-[10px] shrink-0 bg-white/10 px-2 py-0.5 rounded border border-white/10">
                    {activeCow.affectedPartLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] pt-1 border-t border-white/[0.08]">
                  <span className="text-amber-300 truncate font-medium">
                    ⚡ {activeCow.suggestedAction}
                  </span>
                  <span className="text-emerald-400 font-mono text-[9px] shrink-0 font-bold">
                    SPRECHER {activeCow.locomotionScore.toFixed(1)}/5 · {activeCow.bodyTemp}°C · {activeCow.dailyMilkKg}L SỮA · {activeCow.ruminationMin} PHÚT NHAI LẠI
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* SLEEK TIMELINE & DOCK ĐIỀU KHIỂN VIDEO (YOUTUBE / CCTV STYLE) */}
          <div className="h-16 bg-[#363636] border-t border-[#666666] px-3 flex flex-col justify-center shrink-0 z-20">
            {/* Timeline Progress Bar */}
            <div
              onClick={seekTimeline}
              className="h-2 w-full bg-neutral-800 hover:h-3 rounded-full cursor-pointer relative transition-all group mb-1.5"
            >
              <div
                style={{ width: `${(currentTime / duration) * 100}%` }}
                className="h-full bg-amber-400 rounded-full relative"
              >
                <div className="absolute -right-1.5 -top-1 w-4 h-4 rounded-full bg-white border-2 border-amber-400 shadow scale-0 group-hover:scale-100 transition-transform" />
              </div>
            </div>

            {/* Controller Row */}
            <div className="flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-2">
                <button
                  onClick={togglePlay}
                  className="w-7 h-7 rounded bg-amber-400 hover:bg-amber-300 text-black flex items-center justify-center font-bold transition-all shadow"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
                </button>

                <button
                  onClick={() => {
                    if (videoRef.current) {
                      videoRef.current.currentTime = 0;
                      setCurrentTime(0);
                    }
                  }}
                  className="p-1 rounded hover:bg-neutral-800 text-neutral-300 transition-all"
                  title="Phát lại từ đầu"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button onClick={() => stepFrame(-1)} className="p-1 rounded hover:bg-neutral-800 text-neutral-300" title="Lùi 1 Frame">
                  <SkipBack className="w-4 h-4" />
                </button>
                <button onClick={() => stepFrame(1)} className="p-1 rounded hover:bg-neutral-800 text-neutral-300" title="Tới 1 Frame">
                  <SkipForward className="w-4 h-4" />
                </button>

                <button onClick={() => jumpSeconds(-5)} className="px-1.5 py-0.5 rounded bg-neutral-900 border border-white/10 text-neutral-300">
                  -5s
                </button>
                <button onClick={() => jumpSeconds(5)} className="px-1.5 py-0.5 rounded bg-neutral-900 border border-white/10 text-neutral-300">
                  +5s
                </button>

                <div className="ml-2 text-neutral-300 text-xs">
                  <span className="text-amber-400 font-bold">{formatTime(currentTime)}</span>
                  <span className="text-neutral-500 mx-1">/</span>
                  <span>{formatTime(duration)}</span>
                  <span className="ml-2 px-1.5 py-0.2 rounded bg-black/60 border border-white/10 text-[10px] text-neutral-400">
                    F {currentFrame}/{totalFrames}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Loop */}
                <button
                  onClick={() => setIsLoop(!isLoop)}
                  className={`px-2 py-0.5 rounded text-[11px] border ${
                    isLoop ? 'bg-amber-400/20 border-amber-400/50 text-amber-300' : 'bg-neutral-900 border-white/10 text-neutral-400'
                  }`}
                >
                  Lặp: {isLoop ? 'BẬT' : 'TẮT'}
                </button>

                {/* Speed */}
                <div className="flex items-center gap-1 text-[11px]">
                  <span className="text-neutral-400">Tốc độ:</span>
                  <select
                    value={playbackSpeed}
                    onChange={(e) => {
                      const sp = parseFloat(e.target.value);
                      setPlaybackSpeed(sp);
                      if (videoRef.current) videoRef.current.playbackRate = sp;
                    }}
                    className="bg-neutral-900 border border-white/15 rounded px-1.5 py-0.5 text-neutral-200"
                  >
                    <option value={0.25}>0.25x</option>
                    <option value={0.5}>0.5x</option>
                    <option value={1.0}>1.0x</option>
                    <option value={1.5}>1.5x</option>
                    <option value={2.0}>2.0x</option>
                  </select>
                </div>

                {/* Target FPS */}
                <div className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-sky-950/40 border border-sky-500/30">
                  <span className="text-sky-400 font-bold">FPS:</span>
                  <select
                    value={targetFps}
                    onChange={(e) => setTargetFps(parseInt(e.target.value))}
                    className="bg-transparent text-sky-300 font-bold"
                  >
                    <option value={30}>30 FPS</option>
                    <option value={60}>60 FPS (Siêu mượt)</option>
                    <option value={999}>Tối đa GPU</option>
                  </select>
                </div>

                {/* Mute toggle */}
                <button
                  onClick={() => {
                    setIsMuted(!isMuted);
                    if (videoRef.current) videoRef.current.muted = !isMuted;
                  }}
                  className="p-1 rounded hover:bg-neutral-800 text-neutral-300"
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* === KHU VỰC PHẢI: BẢNG THANH TRA AI STUDIO (INSPECTOR SIDEBAR) === */}
        <aside className="w-80 border-l border-[#666666] bg-[#363636] flex flex-col shrink-0 overflow-hidden">
          {/* 6 Tabs Chức Năng Cốt Lõi */}
          <div className="grid grid-cols-6 border-b border-white/10 bg-[#363636] text-[10px] font-mono text-center shrink-0">
            {[
              { id: 'controls', label: 'CÀI ĐẶT' },
              { id: 'health', label: 'CÁ THỂ' },
              { id: 'models', label: 'MODEL' },
              { id: 'feed', label: 'MÁNG ĂN' },
              { id: 'media', label: 'VIDEO' },
              { id: 'export', label: 'XUẤT' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-2 font-bold transition-all border-b-2 cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-amber-400 text-amber-400 bg-amber-400/10'
                    : 'border-transparent text-neutral-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 text-xs font-mono space-y-4 no-scrollbar">
            {/* TAB 1: CÀI ĐẶT AI (CONTROLS) */}
            {activeTab === 'controls' && (
              <div className="space-y-4">
                {/* Chế Độ Mode Switcher */}
                <div className="p-2.5 rounded bg-black/40 border border-white/10 space-y-2">
                  <span className="font-bold text-neutral-200">CHẾ ĐỘ AI HYBRID</span>
                  <div className="grid grid-cols-3 gap-1">
                    {(['all_in_one', 'detect', 'pose', 'seg', 'depth', 'health'] as AiVisionMode[]).map((m) => {
                      const isActive = cfg.mode === m;
                      const labels: Record<string, string> = {
                        all_in_one: '4-IN-1',
                        detect: 'Detect',
                        pose: 'Pose 16',
                        seg: 'Seg Mask',
                        depth: '3D Depth',
                        health: 'Bệnh Lý'
                      };
                      return (
                        <button
                          key={m}
                          onClick={() => {
                            if (m === 'all_in_one') {
                              updateAiConfig({ mode: 'all_in_one', layerBox: true, layerSkeleton: true, layerHealth: true }, 'Chế độ 4-in-1 Hybrid AI');
                            } else if (m === 'detect') {
                              updateAiConfig({ mode: 'detect', layerBox: true, layerSkeleton: false, layerMask: false }, 'Chế độ Detect Bounding Box');
                            } else if (m === 'pose') {
                              updateAiConfig({ mode: 'pose', layerSkeleton: true, layerBox: false }, 'Chế độ Pose Khung Xương 16 Khớp');
                            } else if (m === 'seg') {
                              updateAiConfig({ mode: 'seg', layerMask: !cfg.layerMask }, 'Chế độ Seg Mặt Nạ Thân Bò');
                            } else if (m === 'depth') {
                              updateAiConfig({ mode: 'depth', layerDepth: !cfg.layerDepth }, 'Chế độ 3D Depth Monocular');
                            } else if (m === 'health') {
                              updateAiConfig({ mode: 'health', layerHealth: true, layerSkeleton: true }, 'Chế độ Khám Bệnh (Sprecher & Mastitis)');
                              setActiveTab('health');
                            }
                          }}
                          className={`py-1 rounded font-bold text-center text-[10px] transition-all ${
                            isActive
                              ? 'bg-amber-400 text-black shadow'
                              : 'bg-neutral-900 text-neutral-400 hover:text-white border border-white/5'
                          }`}
                        >
                          {labels[m]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sliders: Confidence & IoU Filter */}
                <div className="p-2.5 rounded bg-black/40 border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-neutral-200">NGƯỠNG TIN CẬY (CONF)</span>
                    <span className="text-amber-400 font-bold">{cfg.conf.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="0.95"
                    step="0.05"
                    value={cfg.conf}
                    onChange={(e) => updateAiConfig({ conf: parseFloat(e.target.value) })}
                    className="w-full accent-amber-400 cursor-pointer"
                  />

                  <div className="flex items-center justify-between pt-1">
                    <span className="font-bold text-neutral-200">LỌC TRÙNG LẮP (IOU)</span>
                    <span className="text-sky-400 font-bold">{cfg.iou.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="0.9"
                    step="0.05"
                    value={cfg.iou}
                    onChange={(e) => updateAiConfig({ iou: parseFloat(e.target.value) })}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </div>

                {/* 3 Preset Nhanh: Bắt Hết Bò / Cân Bằng / Chống Nhiễu */}
                <div className="p-2.5 rounded bg-black/40 border border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-neutral-200 text-[11px]">CẤU HÌNH NHANH (PRESET)</span>
                    <span className="text-[10px] text-amber-400 font-mono font-bold">
                      {cfg.conf === 0.25 && cfg.imgsz === 1080 ? '⭐ CÂN BẰNG' : cfg.conf <= 0.18 ? 'BẮT HẾT BÒ' : 'CHỐNG NHIỄU'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      onClick={() => updateAiConfig({
                        preset: 'max_recall',
                        conf: 0.15,
                        confKpt: 0.15,
                        iou: 0.50,
                        imgsz: 1080,
                        cropImgsz: 600,
                        mode: 'all_in_one'
                      }, 'Preset: Bắt Hết Bò (Conf 0.15 · Độ nhạy tối đa)')}
                      className={`py-1.5 px-1 rounded text-center text-[10px] font-bold border transition-all cursor-pointer ${
                        cfg.conf === 0.15
                          ? 'bg-rose-500 text-white border-rose-400 shadow'
                          : 'bg-neutral-900 text-neutral-400 border-white/5 hover:text-white'
                      }`}
                    >
                      Bắt Hết Bò
                    </button>
                    <button
                      onClick={() => updateAiConfig({
                        preset: 'balanced',
                        conf: 0.25,
                        confKpt: 0.20,
                        iou: 0.55,
                        imgsz: 1080,
                        cropImgsz: 600,
                        cropZoomPose: true,
                        mode: 'all_in_one'
                      }, 'Preset: Cân Bằng ⭐ 1080 Toàn Cảnh / 600 Zoom-in / 4in1')}
                      className={`py-1.5 px-1 rounded text-center text-[10px] font-extrabold border transition-all cursor-pointer ${
                        cfg.conf === 0.25 && cfg.imgsz === 1080
                          ? 'bg-amber-400 text-black border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.4)]'
                          : 'bg-amber-950/40 text-amber-300 border-[#666666] hover:bg-amber-900/50'
                      }`}
                    >
                      ⭐ Cân Bằng (1080/600)
                    </button>
                    <button
                      onClick={() => updateAiConfig({
                        preset: 'anti_jitter',
                        conf: 0.35,
                        confKpt: 0.25,
                        iou: 0.60,
                        imgsz: 1080,
                        cropImgsz: 600,
                        mode: 'all_in_one'
                      }, 'Preset: Chống Nhiễu Khung Hình (Conf 0.35)')}
                      className={`py-1.5 px-1 rounded text-center text-[10px] font-bold border transition-all cursor-pointer ${
                        cfg.conf === 0.35
                          ? 'bg-sky-500 text-white border-sky-400 shadow'
                          : 'bg-neutral-900 text-neutral-400 border-white/5 hover:text-white'
                      }`}
                    >
                      Chống Nhiễu
                    </button>
                  </div>
                </div>

                {/* Độ phân giải Toàn Cảnh 1080 */}
                <div className="p-2.5 rounded bg-black/40 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-neutral-200">1080 TOÀN CẢNH (IMGSZ)</span>
                    <span className="text-emerald-400 font-mono font-bold text-xs">{cfg.imgsz}P</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {[640, 896, 1024, 1080].map((res) => (
                      <button
                        key={res}
                        onClick={() => updateAiConfig({ imgsz: res as any }, `Độ phân giải toàn cảnh ${res}P`)}
                        className={`py-1 rounded font-bold text-center text-[10px] ${
                          cfg.imgsz === res
                            ? 'bg-emerald-500 text-black shadow'
                            : 'bg-neutral-900 text-neutral-400 hover:text-white'
                        }`}
                      >
                        {res}P
                      </button>
                    ))}
                  </div>
                </div>

                {/* Độ phân giải 600 Zoom In */}
                <div className="p-2.5 rounded bg-black/40 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-neutral-200">600 ZOOM-IN CROP (CROP_IMGSZ)</span>
                    <span className="text-cyan-400 font-mono font-bold text-xs">{cfg.cropImgsz}P</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {[384, 480, 600, 720].map((cRes) => (
                      <button
                        key={cRes}
                        onClick={() => updateAiConfig({ cropImgsz: cRes as any }, `Độ phân giải Zoom-In ${cRes}P`)}
                        className={`py-1 rounded font-bold text-center text-[10px] ${
                          cfg.cropImgsz === cRes
                            ? 'bg-cyan-400 text-black shadow'
                            : 'bg-neutral-900 text-neutral-400 hover:text-white'
                        }`}
                      >
                        {cRes}P
                      </button>
                    ))}
                  </div>
                </div>

                {/* Turbo Mode */}
                <button
                  onClick={() => updateAiConfig({ turboMode: !cfg.turboMode }, `Chế độ siêu tốc: ${!cfg.turboMode ? 'BẬT' : 'TẮT'}`)}
                  className="w-full py-2 rounded font-extrabold text-center text-xs bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-400 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.25)] transition-all cursor-pointer"
                >
                  ⚡ Chế Độ Siêu Tốc (Turbo 60 FPS: {cfg.turboMode ? 'BẬT' : 'TẮT'})
                </button>
              </div>
            )}

            {/* TAB 2: CÁ THỂ BÒ & CHẨN ĐOÁN LÂM SÀNG (HEALTH / COWS IN CAM) */}
            {activeTab === 'health' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-neutral-200">BÒ TRONG {selectedCam.code} ({cowsInCam.length} CON)</div>
                  <span className="text-[10px] text-amber-400">Click để Phóng To</span>
                </div>
                {cowsInCam.map((c) => {
                  const isSelected = activeCow?.id === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => handleSelectCowAndZoom(c)}
                      className={`p-2.5 rounded border cursor-pointer transition-all space-y-1.5 ${
                        isSelected
                          ? 'bg-emerald-950/40 border-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.3)] ring-1 ring-emerald-400'
                          : 'bg-black/50 hover:bg-neutral-900 border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-400" />
                          <span className="font-bold text-white text-xs">MÃ {c.codeIndex || '01'} · BÒ #{c.id}</span>
                        </div>
                        <span className={`px-2 py-0.2 rounded text-[10px] font-bold ${
                          c.severity === 'critical'
                            ? 'text-rose-400 bg-rose-950/80 border border-rose-500/30'
                            : c.severity === 'warning'
                            ? 'text-amber-400 bg-amber-950/80 border border-[#666666]'
                            : 'text-emerald-400 bg-emerald-950/80 border border-emerald-500/30'
                        }`}>
                          {c.conditionType === 'healthy' ? 'ỔN ĐỊNH' : c.conditionType === 'fever' ? 'NGHI SỐT' : c.conditionType === 'mastitis' ? 'CĂNG VÚ' : 'QUÈ CHÂN'}
                        </span>
                      </div>

                      <div className="text-[11px] text-neutral-200 font-medium">
                        {c.conditionTitle}
                      </div>

                      <div className="grid grid-cols-2 gap-1 text-[10px] text-neutral-400 pt-1 border-t border-white/5">
                        <div>Thân nhiệt: <span className="text-white font-bold">{c.bodyTemp}°C</span></div>
                        <div>Sprecher: <span className="text-amber-300 font-bold">{c.locomotionScore.toFixed(1)}/5</span></div>
                        <div>Sản lượng sữa: <span className="text-white">{c.dailyMilkKg}L</span></div>
                        <div>Nhai lại: <span className="text-emerald-400">{c.ruminationMin}p</span></div>
                      </div>

                      <div className="text-[9.5px] text-amber-300/90 truncate">
                        ⚡ {c.suggestedAction}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 3: MODEL (AI PIPELINE) */}
            {activeTab === 'models' && (
              <div className="space-y-2">
                <div className="font-bold text-neutral-200">MÔ HÌNH HỌC SÂU THỰC ĐỊA</div>
                {[
                  { name: 'Stage 3 Pose (18 Khớp Vận Động Dáng Đi)', ver: 'v8.4-pose', acc: '98.6%', active: true },
                  { name: 'Optical 3D AI-GOKE Đo Máng Ăn TMR', ver: 'v3.2-tmr', acc: '97.4%', active: true },
                  { name: 'Sprecher Locomotion Lameness Engine', ver: 'v4.1-lam', acc: '95.8%', active: true },
                  { name: 'Phân Vùng Thân Bò & Định Vị Ô Đệm (Instance Mask)', ver: 'v6.3-seg', acc: '89.6%', active: false },
                  { name: 'Nhận Diện Thẻ Tai Tự Động Chống Rung (Neural Vision)', ver: 'v2.1-ocr', acc: '98.2%', active: true },
                ].map((m, idx) => (
                  <div key={idx} className="p-2.5 rounded bg-black/50 border border-white/10 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-white text-xs">{m.name}</div>
                      <div className="text-[10px] text-neutral-400">Phiên bản: {m.ver} · Độ chính xác: {m.acc}</div>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${m.active ? 'bg-emerald-950 border border-emerald-500 text-emerald-400' : 'bg-neutral-800 text-neutral-400'}`}>
                      {m.active ? 'KÍCH HOẠT' : 'CHỜ'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 4: THỨC ĂN (FEED) */}
            {activeTab === 'feed' && (
              <div className="p-3 rounded bg-black/50 border border-white/10 space-y-2">
                <div className="font-bold text-neutral-200">GIÁM SÁT MÁNG ĂN TMR & AGV</div>
                <div className="text-neutral-300 text-[11px] leading-relaxed">
                  Thuật toán quang học 3D AI-GOKE đo thể tích thức ăn TMR tồn đọng tại máng chuồng 166m sai số &lt; 3%.
                  Tự động điều phối Robot cào cỏ tự hành (AGV) khi độ cao lớp cỏ dưới 15cm.
                </div>
              </div>
            )}

            {/* TAB 5: THƯ VIỆN VIDEO (MEDIA) */}
            {activeTab === 'media' && (
              <div className="space-y-2">
                <div className="font-bold text-neutral-200">DANH SÁCH VIDEO CAMERA THỰC TẾ</div>
                {[
                  { name: 'CAM V-01: Sân Chờ Vắt Sữa (Overlay AI)', file: 'real_model_cbvd700_ai.mp4', camId: 'm-cam-1' },
                  { name: 'CAM 05: Chuồng Nuôi 166m (Overlay AI)', file: 'real_model_cbvd100_ai.mp4', camId: 'h-cam-05' },
                  { name: 'CAM V-02: Máng Cào Cỏ TMR AGV', file: 'cbvd5_feedline.mp4', camId: 'm-cam-2' },
                  { name: 'CAM 01: Hành Lang Cửa Tây Chuồng Nuôi', file: 'cbvd5_housing_barn.mp4', camId: 'h-cam-01' },
                ].map((v, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      handleSelectCamera(v.camId);
                      setVideoFilename(v.file);
                    }}
                    className={`w-full text-left p-2.5 rounded border transition-all flex items-center justify-between cursor-pointer ${
                      selectedCamId === v.camId
                        ? 'bg-amber-400/10 border-amber-400 text-amber-300'
                        : 'bg-black/40 hover:bg-neutral-900 border-white/10 text-neutral-300'
                    }`}
                  >
                    <span className="truncate text-xs font-bold">{v.name}</span>
                    <span className="text-[10px] text-amber-400 shrink-0 ml-2">CHỌN</span>
                  </button>
                ))}
              </div>
            )}

            {/* TAB 6: XUẤT FILE (EXPORT) */}
            {activeTab === 'export' && (
              <div className="space-y-2">
                <div className="font-bold text-neutral-200">XUẤT BÁO CÁO & DỮ LIỆU THỰC ĐỊA</div>
                <button
                  onClick={() => onDispatchAction && onDispatchAction('Đã xuất video MP4 gắn nhãn 60 FPS thành công')}
                  className="w-full p-2.5 rounded bg-amber-400 text-black font-bold flex items-center justify-center gap-2 hover:bg-amber-300 transition-all cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  <span>XUẤT VIDEO AI GẮN NHÃN (MP4)</span>
                </button>
                <button
                  onClick={() => onDispatchAction && onDispatchAction('Đã xuất file dữ liệu thống kê Telemetry CSV')}
                  className="w-full p-2.5 rounded bg-black/60 border border-white/20 text-white font-bold flex items-center justify-center gap-2 hover:bg-neutral-800 transition-all cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  <span>XUẤT FILE TELEMETRY (CSV)</span>
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
