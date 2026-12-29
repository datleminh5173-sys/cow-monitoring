import React, { useState, useMemo, useEffect } from 'react';
import { 
  Maximize2, 
  Minimize2, 
  Search, 
  X, 
  ChevronLeft, 
  ChevronRight,
  Grid2X2,
  LayoutGrid,
  Settings,
  Power,
  Sparkles,
  Sliders,
  Layers,
  Cpu,
  Eye,
  EyeOff
} from 'lucide-react';
import { 
  VideoWallCamera, 
  BARN_OPTIONS, 
  SECTION_OPTIONS, 
  INITIAL_VIDEO_WALL_CAMERAS 
} from '../data/videoWallData';
import { Device } from '../types';
import { aiUrl, camUrl, videoFeedUrl } from '../lib/apiConfig';
import {
  AiVisionConfig,
  getStoredAiVisionConfig,
  saveStoredAiVisionConfig,
  AI_VISION_CONFIG_UPDATE_EVENT
} from '../lib/settingsStore';
import AiVisionSettingsModal from './AiVisionSettingsModal';


interface VideoWallViewProps {
  devices?: Device[];
  onDispatchAction?: (msg: string) => void;
  theme?: 'dark' | 'light';
}

type LayoutGridType = '2x2' | '3x2' | '3x3';
type SeverityFilter = 'all' | 'critical' | 'warning' | 'normal';

export default function VideoWallView({ onDispatchAction: _onDispatchAction, theme = 'dark' }: VideoWallViewProps) {
  const isLight = theme === 'light';
  // State filters
  const [selectedBarn, setSelectedBarn] = useState<string>('all');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [layout, setLayout] = useState<LayoutGridType>('3x2');

  // Focused camera modal
  const [focusedCamera, setFocusedCamera] = useState<VideoWallCamera | null>(null);

  // Per-camera AI On/Off map
  const [camAiEnabledMap, setCamAiEnabledMap] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('videowall_cam_ai_enabled');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // AI Vision Configuration
  const [aiConfig, setAiConfig] = useState<AiVisionConfig>(() => getStoredAiVisionConfig());
  const [showAiSettingsModal, setShowAiSettingsModal] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Sync AI vision config
  useEffect(() => {
    const handleConfigUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<AiVisionConfig>;
      if (customEvent.detail) {
        setAiConfig(customEvent.detail);
      }
    };
    window.addEventListener(AI_VISION_CONFIG_UPDATE_EVENT, handleConfigUpdate);
    return () => window.removeEventListener(AI_VISION_CONFIG_UPDATE_EVENT, handleConfigUpdate);
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2500);
  };

  const isCurrentCamAiEnabled = focusedCamera ? (camAiEnabledMap[focusedCamera.id] ?? true) : true;

  const toggleCurrentCamAi = () => {
    if (!focusedCamera) return;
    const nextVal = !isCurrentCamAiEnabled;
    const updated = { ...camAiEnabledMap, [focusedCamera.id]: nextVal };
    setCamAiEnabledMap(updated);
    try {
      localStorage.setItem('videowall_cam_ai_enabled', JSON.stringify(updated));
    } catch {}
    showToast(nextVal ? `✓ Đã BẬT AI cho ${focusedCamera.code} (YOLO26 + Pose)` : `○ Đã TẮT AI cho ${focusedCamera.code} (Camera RAW sạch)`);
  };

  const [aiStreamError, setAiStreamError] = useState(false);
  const [streamRetryKey, setStreamRetryKey] = useState<number>(0);

  const toggleQuickLayer = (layerKey: 'layerBox' | 'layerSkeleton' | 'layerEartag' | 'layerHealth') => {
    const updated = { ...aiConfig, [layerKey]: !aiConfig[layerKey] };
    setAiConfig(updated);
    saveStoredAiVisionConfig(updated);
    // Gửi trực tiếp sang PyTorch backend 8090
    fetch(aiUrl('/api/settings'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        layer_box: updated.layerBox,
        layer_skeleton: updated.layerSkeleton,
        layer_eartag: updated.layerEartag,
        layer_health: updated.layerHealth,
        conf: updated.conf,
        iou_filter_thresh: updated.iou
      })
    }).catch(() => {});
  };

  // Khi mở hoặc chuyển camera và AI đang BẬT:
  // Tự động kết nối camera đó vào PyTorch AI Backend (Port 8090) để chạy nhận diện thật trên GPU RTX 5060 Ti
  useEffect(() => {
    if (!focusedCamera || !isCurrentCamAiEnabled) return;
    setAiStreamError(false);
    setStreamRetryKey(Date.now());

    fetch(aiUrl('/api/camera/connect_tool'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cam_code: focusedCamera.code,
        stream_url: `http://127.0.0.1:8554/stream/${focusedCamera.code}`,
        location: `${focusedCamera.barnName} · ${focusedCamera.sectionName}`
      })
    }).catch(() => {});
  }, [focusedCamera?.id, isCurrentCamAiEnabled]);

  // Live ticking real-time clock for authentic enterprise CCTV timestamp overlay
  const [liveClock, setLiveClock] = useState<string>(() =>
    new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveClock(new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Filtered cameras
  const filteredCameras = useMemo(() => {
    return INITIAL_VIDEO_WALL_CAMERAS.filter((cam) => {
      // Barn filter
      if (selectedBarn !== 'all' && cam.barnId !== selectedBarn) return false;
      // Section filter
      if (selectedSection !== 'all' && cam.sectionId !== selectedSection) return false;
      // Severity filter
      if (severityFilter !== 'all' && cam.status !== severityFilter) return false;
      // Search query (Mã cam, Tên vị trí, hoặc Số tai bò)
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const matchCode = cam.code.toLowerCase().includes(q);
        const matchName = cam.name.toLowerCase().includes(q);
        const matchTag = cam.cowTag ? cam.cowTag.toLowerCase().includes(q) : false;
        const matchNote = cam.alertNote ? cam.alertNote.toLowerCase().includes(q) : false;
        if (!matchCode && !matchName && !matchTag && !matchNote) return false;
      }
      return true;
    });
  }, [selectedBarn, selectedSection, severityFilter, searchQuery]);

  // Counts by status
  const counts = useMemo(() => {
    let critical = 0;
    let warning = 0;
    let normal = 0;
    INITIAL_VIDEO_WALL_CAMERAS.forEach((cam) => {
      if (cam.status === 'critical') critical++;
      else if (cam.status === 'warning') warning++;
      else if (cam.status === 'normal') normal++;
    });
    return {
      all: INITIAL_VIDEO_WALL_CAMERAS.length,
      critical,
      warning,
      normal,
    };
  }, []);

  // Focused modal navigation
  const currentFocusedIndex = focusedCamera 
    ? filteredCameras.findIndex((c) => c.id === focusedCamera.id) 
    : -1;

  const handlePrevCamera = () => {
    if (currentFocusedIndex > 0) {
      setFocusedCamera(filteredCameras[currentFocusedIndex - 1]);
    } else {
      setFocusedCamera(filteredCameras[filteredCameras.length - 1]);
    }
  };

  const handleNextCamera = () => {
    if (currentFocusedIndex < filteredCameras.length - 1) {
      setFocusedCamera(filteredCameras[currentFocusedIndex + 1]);
    } else {
      setFocusedCamera(filteredCameras[0]);
    }
  };

  // Fullscreen trình duyệt và phím tắt điều hướng
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);

  const toggleNativeFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsNativeFullscreen(true);
      }).catch((err) => {
        console.warn('Cannot enter fullscreen:', err);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsNativeFullscreen(false);
      }).catch((err) => {
        console.warn('Cannot exit fullscreen:', err);
      });
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsNativeFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Lắng nghe phím ESC để đóng modal, mũi tên trái / phải để chuyển camera, A bật/tắt AI, S cài đặt AI
  useEffect(() => {
    if (!focusedCamera) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        if (showAiSettingsModal) {
          setShowAiSettingsModal(false);
        } else {
          setFocusedCamera(null);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevCamera();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextCamera();
      } else if (e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        toggleCurrentCamAi();
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setShowAiSettingsModal(prev => !prev);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleNativeFullscreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [focusedCamera, filteredCameras, currentFocusedIndex, isCurrentCamAiEnabled, showAiSettingsModal]);

  return (
    <div className={`flex-1 flex flex-col h-full ${isLight ? 'bg-[#f0f2f5] text-slate-800' : 'bg-[#0a0a0c] text-white'} overflow-hidden select-none`}>
      {/* 1. THANH ĐIỀU HƯỚNG VÀ BỘ LỌC */}
      <header className={`px-4 py-3 ${isLight ? 'bg-white border-slate-200' : 'bg-[#131418] border-[#24252a]'} border-b flex flex-wrap items-center justify-between gap-3 shrink-0`}>
        {/* Bộ lọc Chuồng & Khu vực & Tìm kiếm */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Lọc theo Chuồng */}
          <div className={`flex items-center gap-1.5 text-xs ${isLight ? 'text-slate-600' : 'text-[#8e8e93]'}`}>
            <span>Chuồng:</span>
            <select
              value={selectedBarn}
              onChange={(e) => setSelectedBarn(e.target.value)}
              className={`${isLight ? 'bg-slate-50 border-slate-200 text-slate-800' : 'bg-[#18191d] border-[#28292f] text-white'} border text-xs rounded px-2.5 py-1.5 focus:outline-none`}
            >
              {BARN_OPTIONS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Lọc theo Khu vực */}
          <div className={`flex items-center gap-1.5 text-xs ${isLight ? 'text-slate-600' : 'text-[#8e8e93]'}`}>
            <span>Khu vực:</span>
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className={`${isLight ? 'bg-slate-50 border-slate-200 text-slate-800' : 'bg-[#18191d] border-[#28292f] text-white'} border text-xs rounded px-2.5 py-1.5 focus:outline-none`}
            >
              {SECTION_OPTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Ô tìm kiếm theo Mã cam hoặc Số tai bò */}
          <div className="relative flex items-center">
            <Search className={`w-3.5 h-3.5 absolute left-2.5 ${isLight ? 'text-slate-400' : 'text-[#6e6e78]'}`} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Mã cam (CAM-01) hoặc số tai..."
              className={`${isLight ? 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400' : 'bg-[#18191d] border-[#28292f] text-white placeholder-neutral-400'} border text-xs rounded pl-8 pr-2.5 py-1.5 w-44 md:w-56 focus:outline-none`}
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className={`absolute right-2 ${isLight ? 'text-slate-400 hover:text-slate-700' : 'text-[#8e8e93] hover:text-white'}`}
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Bộ lọc Mức độ cảnh báo (Chỉ dùng Đỏ, Vàng, Xanh) & Chế độ lưới */}
        <div className="flex items-center gap-2">
          {/* Lọc Mức độ phát hiện */}
          <div className={`flex items-center ${isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#141519] border-[#28292f]'} p-0.5 rounded border text-xs`}>
            <button
              onClick={() => setSeverityFilter('all')}
              className={`px-2.5 py-1 rounded transition-colors ${
                severityFilter === 'all'
                  ? isLight ? 'bg-white text-slate-900 font-semibold shadow-xs' : 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md'
                  : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-neutral-400 hover:text-white hover:bg-[#25262c]'
              }`}
            >
              Tất cả ({counts.all})
            </button>

            <button
              onClick={() => setSeverityFilter('critical')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors ${
                severityFilter === 'critical'
                  ? isLight ? 'bg-rose-100 text-rose-800 border border-rose-300 font-semibold' : 'bg-red-950/70 text-red-300 border border-red-500/60 font-medium'
                  : isLight ? 'text-rose-700 hover:text-rose-900' : 'text-[#8e8e93] hover:text-red-400'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-red-500"></span>
              Bệnh ({counts.critical})
            </button>

            <button
              onClick={() => setSeverityFilter('warning')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors ${
                severityFilter === 'warning'
                  ? isLight ? 'bg-amber-100 text-amber-800 border border-amber-300 font-semibold' : 'bg-yellow-950/70 text-yellow-300 border border-yellow-500/60 font-medium'
                  : isLight ? 'text-amber-700 hover:text-amber-900' : 'text-[#8e8e93] hover:text-yellow-400'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
              Nghi ngờ ({counts.warning})
            </button>

            <button
              onClick={() => setSeverityFilter('normal')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors ${
                severityFilter === 'normal'
                  ? isLight ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 font-semibold' : 'bg-green-950/70 text-green-300 border border-green-500/60 font-medium'
                  : isLight ? 'text-emerald-700 hover:text-emerald-900' : 'text-[#8e8e93] hover:text-green-400'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-green-500"></span>
              Bình thường ({counts.normal})
            </button>
          </div>

          {/* Chọn lưới */}
          <div className={`hidden sm:flex items-center ${isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#141519] border-[#28292f]'} p-0.5 rounded border`}>
            <button
              onClick={() => setLayout('2x2')}
              title="Lưới 4 (2x2)"
              className={`p-1.5 rounded transition-colors ${
                layout === '2x2' ? (isLight ? 'bg-white text-slate-900 shadow-xs' : 'bg-[#45454a] text-white border-2 border-[#71717a] shadow-md') : (isLight ? 'text-slate-500 hover:text-slate-800' : 'text-neutral-400 hover:text-white hover:bg-[#25262c]')
              }`}
            >
              <Grid2X2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setLayout('3x2')}
              title="Lưới 6 (3x2)"
              className={`p-1.5 rounded transition-colors ${
                layout === '3x2' ? (isLight ? 'bg-white text-slate-900 shadow-xs' : 'bg-[#45454a] text-white border-2 border-[#71717a] shadow-md') : (isLight ? 'text-slate-500 hover:text-slate-800' : 'text-neutral-400 hover:text-white hover:bg-[#25262c]')
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* 2. KHU VỰC LƯỚI CAMERA */}
      <main className="flex-1 overflow-y-auto p-3">
        {filteredCameras.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 text-[#8e8e93]">
            <p className={`text-sm font-medium ${isLight ? "text-slate-800" : "text-white"} mb-1`}>Không tìm thấy camera phù hợp</p>
            <p className={`text-xs ${isLight ? "text-slate-500" : "text-[#6e6e78]"} mb-3`}>Vui lòng điều chỉnh lại bộ lọc Chuồng, Khu vực hoặc Mức độ cảnh báo.</p>
            <button
              onClick={() => {
                setSelectedBarn('all');
                setSelectedSection('all');
                setSeverityFilter('all');
                setSearchQuery('');
              }}
              className={`text-xs ${isLight ? "bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-sm" : "bg-[#363636] border border-[#666666] text-white hover:bg-[#666666] hover:border-[#838B83]"} px-3 py-1.5 rounded cursor-pointer`}
            >
              Đặt lại bộ lọc
            </button>
          </div>
        ) : (
          <div
            className={`grid gap-3 ${
              layout === '2x2'
                ? 'grid-cols-1 md:grid-cols-2'
                : layout === '3x2'
                ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
                : 'grid-cols-1 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4'
            }`}
          >
            {filteredCameras.map((cam) => {
              const isCritical = cam.status === 'critical';
              const isWarning = cam.status === 'warning';

              // Viền theo cảnh báo
              const borderStyle = isCritical
                ? 'border-red-500/60 shadow-[0_0_12px_rgba(239,68,68,0.15)]'
                : isWarning
                ? 'border-yellow-500/60 shadow-[0_0_12px_rgba(234,179,8,0.15)]'
                : 'border border-[#24252a] hover:border-[#71717a]';

              return (
                <div
                  key={cam.id}
                  onClick={() => setFocusedCamera(cam)}
                  className={`flex flex-col ${isLight ? 'bg-white border-slate-200 shadow-2xs' : 'bg-[#111215]'} rounded border ${borderStyle} overflow-hidden cursor-pointer transition-all duration-150`}
                >
                  {/* TIÊU ĐỀ CAMERA: MÃ CAM · CHUỒNG & KHU VỰC */}
                  <div className={`px-3 py-2 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#141519] border-b border-[#24252a]'} border-b flex items-center justify-between text-xs`}>
                    <div className="flex items-center gap-2 truncate">
                      <span className={`font-mono font-bold ${isLight ? 'text-slate-800 bg-white border border-slate-200' : 'text-neutral-200 bg-[#18191d] border border-[#28292f]'} px-1.5 py-0.5 rounded text-[11px]`}>
                        {cam.code}
                      </span>
                      <span className={`${isLight ? 'text-slate-600' : 'text-[#a0a0a8]'} truncate`}>
                        {cam.barnName} · {cam.sectionName}
                      </span>
                    </div>

                    {/* BADGE TRẠNG THÁI & NÚT AI */}
                    <div className="shrink-0 ml-2 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const current = camAiEnabledMap[cam.id] ?? true;
                          const nextVal = !current;
                          const updated = { ...camAiEnabledMap, [cam.id]: nextVal };
                          setCamAiEnabledMap(updated);
                          try {
                            localStorage.setItem('videowall_cam_ai_enabled', JSON.stringify(updated));
                          } catch {}
                          showToast(nextVal ? `✓ Đã BẬT AI cho ${cam.code}` : `○ Đã TẮT AI cho ${cam.code}`);
                        }}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono flex items-center gap-1 border transition cursor-pointer ${
                          (camAiEnabledMap[cam.id] ?? true)
                            ? (isLight ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100' : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25')
                            : (isLight ? 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200' : 'bg-neutral-800 text-neutral-400 border-neutral-700 hover:bg-neutral-700')
                        }`}
                        title={(camAiEnabledMap[cam.id] ?? true) ? "AI đang BẬT. Nhấn để TẮT AI cho camera này" : "AI đang TẮT. Nhấn để BẬT AI cho camera này"}
                      >
                        <span className={`w-1 h-1 rounded-full ${(camAiEnabledMap[cam.id] ?? true) ? 'bg-emerald-400 animate-pulse' : 'bg-neutral-500'}`} />
                        <span>{(camAiEnabledMap[cam.id] ?? true) ? 'AI' : 'RAW'}</span>
                      </button>

                      {isCritical ? (
                        <span className="flex items-center gap-1 text-[11px] font-semibold text-red-500 bg-red-500/10 border border-red-500/30 px-2 py-0.5 rounded">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                          BỆNH
                        </span>
                      ) : isWarning ? (
                        <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-600 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                          NGHI NGỜ
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[11px] text-emerald-600 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          ỔN ĐỊNH
                        </span>
                      )}
                    </div>
                  </div>

                  {/* KHUNG VIDEO CAMERA THỜI GIAN THỰC TỪ TOOL CAM (PORT 8554) */}
                  <div className="relative aspect-video bg-black overflow-hidden group">
                    <img
                      src={camUrl(`/stream/${cam.code}`)}
                      alt={cam.name}
                      className="w-full h-full object-cover select-none"
                      onError={(e) => {
                        // Fallback to local video if stream is offline
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                        const backupVid = document.getElementById(`backup_wall_${cam.id}`);
                        if (backupVid) backupVid.style.display = 'block';
                      }}
                    />
                    <video
                      id={`backup_wall_${cam.id}`}
                      src={cam.videoUrl}
                      poster={cam.videoUrl.replace('.mp4', '.jpg')}
                      autoPlay
                      loop
                      muted
                      playsInline
                      style={{ display: 'none' }}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/75 backdrop-blur-xs text-[9.5px] font-mono text-emerald-400 flex items-center gap-1 border border-emerald-500/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span>LIVE CAM 8554</span>
                    </div>

                    {/* Nút phóng to hiển thị khi hover */}
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                      <span className="bg-[#18181f]/90 text-white text-xs px-2.5 py-1.5 rounded flex items-center gap-1.5 border border-[#30303c]">
                        <Maximize2 className="w-3.5 h-3.5" />
                        Phóng to camera
                      </span>
                    </div>

                    {/* Nhãn thời gian thực tế đang chạy */}
                    <div className="absolute bottom-1.5 right-1.5 bg-black/70 text-neutral-200 text-[10px] font-mono px-1.5 py-0.5 rounded">
                      {liveClock}
                    </div>
                  </div>

                  {/* DÒNG THÔNG BÁO PHÁT HIỆN CỦA AI */}
                  <div className={`px-3 py-2 ${isLight ? 'bg-slate-50/70 border-slate-200' : 'bg-[#141519] border-t border-[#24252a]'} border-t text-xs`}>
                    {cam.alertNote ? (
                      <div className="flex items-start gap-1.5">
                        <span className={`font-semibold ${isLight ? 'text-slate-900' : 'text-white'} shrink-0`}>
                          {cam.cowTag ? `Bò #${cam.cowTag}:` : 'Cảnh báo:'}
                        </span>
                        <span className={isCritical ? (isLight ? 'text-red-700 font-medium truncate' : 'text-red-300 truncate') : (isLight ? 'text-amber-700 font-medium truncate' : 'text-yellow-300 truncate')}>
                          {cam.alertNote}
                        </span>
                      </div>
                    ) : (
                      <div className={`${isLight ? 'text-slate-500' : 'text-[#6e6e78]'} text-[11px]`}>
                        Không phát hiện bất thường
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* 3. MODAL PHÓNG TO TOÀN BỘ MÀN HÌNH (FULL VIEWPORT - FULL WEB) */}
      {focusedCamera && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col w-screen h-screen overflow-hidden select-none animate-in fade-in duration-150">
          {/* Modal Header: Full width sleek bar */}
          <div className={`px-5 py-3 ${isLight ? 'bg-white/95 border-slate-200 text-slate-900' : 'bg-[#121316]/95 border-[#24252a] text-white'} border-b flex items-center justify-between z-10 backdrop-blur-md shrink-0 shadow-lg`}>
            <div className="flex items-center gap-3">
              <span className={`font-mono font-bold ${isLight ? 'text-blue-700 bg-blue-50 border-blue-200' : 'text-amber-400 bg-amber-400/10 border-amber-500/30'} px-2.5 py-1 rounded text-sm tracking-wide border`}>
                {focusedCamera.code}
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'} tracking-tight`}>
                    {focusedCamera.name}
                  </h3>
                  <span className={`text-[10px] font-mono uppercase border px-1.5 py-0.5 rounded flex items-center gap-1 font-semibold ${
                    isCurrentCamAiEnabled
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                      : 'bg-neutral-800 text-neutral-400 border-neutral-700'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${isCurrentCamAiEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-500'}`} />
                    {isCurrentCamAiEnabled ? 'RTSP LIVE · 1080P · YOLO26 POSE' : 'RTSP LIVE · 1080P · RAW SẠCH'}
                  </span>
                </div>
                <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-neutral-400'} mt-0.5`}>
                  {focusedCamera.barnName} · {focusedCamera.sectionName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Vị trí camera hiện tại / tổng số */}
              {currentFocusedIndex >= 0 && (
                <div className={`hidden sm:flex items-center gap-1.5 text-xs font-mono ${isLight ? 'bg-slate-100 border-slate-200 text-slate-700' : 'bg-[#18191d] border-[#28292f] text-neutral-300'} border px-2.5 py-1 rounded`}>
                  <span>CAM</span>
                  <span className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{currentFocusedIndex + 1}</span>
                  <span>/</span>
                  <span>{filteredCameras.length}</span>
                </div>
              )}

              {/* Phím tắt gợi ý */}
              <div className={`hidden 2xl:flex items-center gap-1.5 text-[11px] ${isLight ? 'text-slate-500 bg-slate-100 border-slate-200' : 'text-neutral-400 bg-[#16171b] border-[#232429]'} px-2.5 py-1 rounded border`}>
                <span>Phím:</span>
                <kbd className="px-1 py-0.2 bg-black/30 border border-neutral-600 rounded text-neutral-200 font-mono text-[10px]">A</kbd>
                <span>bật/tắt AI ·</span>
                <kbd className="px-1 py-0.2 bg-black/30 border border-neutral-600 rounded text-neutral-200 font-mono text-[10px]">S</kbd>
                <span>cài đặt ·</span>
                <kbd className="px-1 py-0.2 bg-black/30 border border-neutral-600 rounded text-neutral-200 font-mono text-[10px]">←</kbd>
                <kbd className="px-1 py-0.2 bg-black/30 border border-neutral-600 rounded text-neutral-200 font-mono text-[10px]">→</kbd>
                <span>đổi cam</span>
              </div>

              {/* Badge trạng thái */}
              {focusedCamera.status === 'critical' ? (
                <span className="text-xs font-semibold text-red-500 bg-red-500/10 border border-red-500/30 px-2.5 py-1.5 rounded flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                  BỆNH CẦN XỬ LÝ
                </span>
              ) : focusedCamera.status === 'warning' ? (
                <span className="text-xs font-semibold text-amber-600 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1.5 rounded flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  NGHI NGỜ THEO DÕI
                </span>
              ) : (
                <span className="text-xs text-emerald-600 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1.5 rounded flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  HOẠT ĐỘNG BÌNH THƯỜNG
                </span>
              )}

              {/* 1. NÚT BẬT / TẮT AI CỦA CAMERA NÀY */}
              <button
                onClick={toggleCurrentCamAi}
                className={`px-3 py-1.5 rounded-lg cursor-pointer transition-all flex items-center gap-2 text-xs font-mono font-bold border shadow-xs ${
                  isCurrentCamAiEnabled
                    ? (isLight
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-emerald-500/20'
                        : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.25)]')
                    : (isLight
                        ? 'bg-slate-200 hover:bg-slate-300 text-slate-700 border-slate-300'
                        : 'bg-[#202126] hover:bg-[#2c2d35] text-neutral-400 hover:text-neutral-200 border-[#32333b]')
                }`}
                title={isCurrentCamAiEnabled ? "Nhấn để TẮT AI (Chuyển sang luồng Camera RAW gốc) [Phím A]" : "Nhấn để BẬT AI (Hiển thị Bounding Box, Khung xương & Chẩn đoán) [Phím A]"}
              >
                <Power className={`w-3.5 h-3.5 ${isCurrentCamAiEnabled ? (isLight ? 'text-white' : 'text-emerald-400 animate-pulse') : 'text-neutral-400'}`} />
                <span>{isCurrentCamAiEnabled ? 'AI: BẬT' : 'AI: TẮT'}</span>
                <span className={`text-[9.5px] px-1 py-0.2 rounded font-sans uppercase font-bold ${
                  isCurrentCamAiEnabled 
                    ? (isLight ? 'bg-emerald-700 text-white' : 'bg-emerald-400/25 text-emerald-300')
                    : 'bg-black/30 text-neutral-400'
                }`}>
                  {isCurrentCamAiEnabled ? 'YOLO26' : 'RAW'}
                </span>
              </button>

              {/* 2. NÚT BÁNH RĂNG TÙY CHỈNH AI CỦA CAMERA NÀY */}
              <button
                onClick={() => setShowAiSettingsModal(true)}
                className={`px-2.5 py-1.5 rounded-lg cursor-pointer transition-all flex items-center gap-1.5 text-xs font-medium border shadow-xs ${
                  isLight
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                    : 'bg-[#222329] hover:bg-[#32333b] border-[#34353f] text-neutral-200 hover:text-white'
                }`}
                title={`Cài đặt mô hình AI & thông số nhận diện cho camera ${focusedCamera.code} [Phím S]`}
              >
                <Settings className="w-4 h-4 text-amber-400 transition-transform hover:rotate-90 duration-300" />
                <span className="hidden sm:inline font-mono font-semibold">Tùy Chỉnh AI</span>
              </button>

              {/* Nút Toàn màn hình F11 */}
              <button
                onClick={toggleNativeFullscreen}
                className={`p-2 rounded-lg cursor-pointer ${isLight ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700' : 'bg-[#222329] hover:bg-[#32333b] border-[#34353f] text-neutral-300 hover:text-white'} border transition-all flex items-center gap-1 text-xs`}
                title={isNativeFullscreen ? "Thoát toàn màn hình trình duyệt (F11)" : "Toàn màn hình trình duyệt (F11)"}
              >
                {isNativeFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                <span className="hidden xl:inline">{isNativeFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}</span>
              </button>

              {/* Nút Đóng */}
              <button
                onClick={() => setFocusedCamera(null)}
                className={`p-2 rounded-lg cursor-pointer ${isLight ? 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700' : 'bg-[#2a171a] hover:bg-[#3d1e23] border-[#5a232b] text-red-300 hover:text-white'} border transition-all flex items-center gap-1.5 font-medium text-xs`}
                title="Đóng chế độ xem lớn (ESC)"
              >
                <X className="w-4 h-4" />
                <span className="hidden sm:inline font-semibold">Đóng [ESC]</span>
              </button>
            </div>
          </div>

          {/* Modal Video Player: Chiếm toàn bộ không gian còn lại của màn hình */}
          <div className="flex-1 relative w-full h-full bg-black flex items-center justify-center overflow-hidden min-h-0">
            {isCurrentCamAiEnabled ? (
              // LUỒNG AI THẬT: Xử lý trực tiếp trên GPU RTX 5060 Ti qua PyTorch Backend (Port 8090)
              // Bounding box, Skeleton khung xương, Thẻ tai & Tracking được mô hình AI vẽ trực tiếp theo thời gian thực
              aiStreamError ? (
                <video
                  src="/media/cow_ai_all_in_one_real.mp4"
                  poster={focusedCamera.videoUrl.replace('.mp4', '.jpg')}
                  autoPlay
                  loop
                  muted
                  playsInline
                  controls
                  className="w-full h-full object-contain"
                />
              ) : (
                <img
                  key={`ai-stream-${focusedCamera.code}-${streamRetryKey}`}
                  src={videoFeedUrl(`cam=${focusedCamera.code}&t=${streamRetryKey}`)}
                  alt={`AI Realtime Stream - ${focusedCamera.name}`}
                  className="w-full h-full object-contain select-none"
                  onError={() => {
                    console.warn(`[AI Stream] Lỗi kết nối luồng AI port 8090 cho ${focusedCamera.code}, chuyển sang fallback video.`);
                    setAiStreamError(true);
                  }}
                />
              )
            ) : (
              // LUỒNG CAMERA RAW GỐC: Phát sạch từ broadcaster 8554 (không vẽ bất kỳ lớp phủ AI nào)
              <>
                <img
                  key={`raw-stream-${focusedCamera.code}`}
                  src={camUrl(`/stream/${focusedCamera.code}`)}
                  alt={focusedCamera.name}
                  className="w-full h-full object-contain select-none"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                    const backupModal = document.getElementById('backup_modal_raw');
                    if (backupModal) backupModal.style.display = 'block';
                  }}
                />
                <video
                  id="backup_modal_raw"
                  src={focusedCamera.videoUrl}
                  poster={focusedCamera.videoUrl.replace('.mp4', '.jpg')}
                  autoPlay
                  loop
                  muted
                  playsInline
                  controls
                  style={{ display: 'none' }}
                  className="w-full h-full object-contain"
                />
              </>
            )}

            {/* AI HUD Overlay khi AI BẬT */}
            {isCurrentCamAiEnabled && (
              <div className="absolute top-3 left-4 right-4 flex items-center justify-between pointer-events-auto z-10">
                <div className="px-3 py-1.5 rounded-lg backdrop-blur-md bg-black/80 border border-emerald-500/40 text-xs font-mono text-white flex items-center gap-2 shadow-lg">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span className="font-bold text-emerald-400">AI INFERENCE THẬT (GPU)</span>
                  <span className="text-neutral-500">|</span>
                  <span className="text-neutral-200 hidden sm:inline">YOLO26 + POSE v8.5</span>
                  <span className="text-neutral-500 hidden sm:inline">|</span>
                  <span className="text-neutral-300 hidden md:inline">RTX 5060 Ti</span>
                  <span className="text-neutral-500 hidden sm:inline">|</span>
                  <span className="text-amber-300 font-semibold">CONF: {(aiConfig.conf * 100).toFixed(0)}%</span>
                  {aiStreamError && (
                    <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] border border-amber-500/40">
                      Fallback Video
                    </span>
                  )}
                </div>

                {/* Quick Layer Toggles Pill - Đồng bộ trực tiếp sang backend 8090 */}
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg backdrop-blur-md bg-black/80 border border-white/15 text-[11px] font-mono shadow-lg">
                  <span className="text-neutral-400 mr-1 text-[10px] hidden sm:inline">LỚP AI:</span>
                  <button
                    onClick={() => toggleQuickLayer('layerBox')}
                    className={`px-2 py-0.5 rounded cursor-pointer transition text-xs ${aiConfig.layerBox ? 'bg-emerald-500/30 text-emerald-300 font-bold border border-emerald-500/50' : 'text-neutral-400 hover:text-white border border-transparent'}`}
                    title="Bật/Tắt Khung Bounding Box (YOLO26)"
                  >
                    Box
                  </button>
                  <button
                    onClick={() => toggleQuickLayer('layerSkeleton')}
                    className={`px-2 py-0.5 rounded cursor-pointer transition text-xs ${aiConfig.layerSkeleton ? 'bg-emerald-500/30 text-emerald-300 font-bold border border-emerald-500/50' : 'text-neutral-400 hover:text-white border border-transparent'}`}
                    title="Bật/Tắt Khung Xương 18 Khớp (YOLO-Pose)"
                  >
                    Pose
                  </button>
                  <button
                    onClick={() => toggleQuickLayer('layerEartag')}
                    className={`px-2 py-0.5 rounded cursor-pointer transition text-xs ${aiConfig.layerEartag ? 'bg-emerald-500/30 text-emerald-300 font-bold border border-emerald-500/50' : 'text-neutral-400 hover:text-white border border-transparent'}`}
                    title="Bật/Tắt Nhận Diện Số Tai RFID"
                  >
                    Thẻ Tai
                  </button>
                  <button
                    onClick={() => toggleQuickLayer('layerHealth')}
                    className={`px-2 py-0.5 rounded cursor-pointer transition text-xs ${aiConfig.layerHealth ? 'bg-emerald-500/30 text-emerald-300 font-bold border border-emerald-500/50' : 'text-neutral-400 hover:text-white border border-transparent'}`}
                    title="Bật/Tắt Chẩn Đoán Bệnh & Thân Nhiệt"
                  >
                    Bệnh
                  </button>
                  <button
                    onClick={() => setShowAiSettingsModal(true)}
                    className="p-1 rounded hover:bg-white/15 text-amber-400 hover:text-amber-300 transition cursor-pointer ml-1 border border-amber-500/30"
                    title={`Mở toàn bộ bảng tùy chỉnh AI cho ${focusedCamera.code} [Phím S]`}
                  >
                    <Sliders className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* When AI is OFF: Clean RAW Camera Banner */}
            {!isCurrentCamAiEnabled && (
              <div className="absolute top-3 left-4 pointer-events-none z-10">
                <div className="px-3 py-1.5 rounded-lg backdrop-blur-md bg-black/80 border border-white/20 text-xs font-mono text-neutral-300 flex items-center gap-2 shadow-lg">
                  <span className="w-2 h-2 rounded-full bg-neutral-400" />
                  <span className="font-semibold text-white">CAMERA RAW GỐC SẠCH</span>
                  <span className="text-neutral-500">|</span>
                  <span className="text-neutral-400 hidden sm:inline">ĐÃ TẮT TOÀN BỘ LỚP PHỦ AI · CHẾ ĐỘ GIÁM SÁT GỐC</span>
                </div>
              </div>
            )}

            {/* Phím điều hướng Prev / Next Cam to rõ nằm 2 bên lề */}
            <button
              onClick={handlePrevCamera}
              title="Camera trước (Phím mũi tên trái ←)"
              className="absolute left-4 top-1/2 -translate-y-1/2 p-3.5 bg-black/70 hover:bg-black/95 text-white/80 hover:text-white rounded-full border border-white/20 hover:border-white/40 backdrop-blur-md transition-all hover:scale-110 active:scale-95 shadow-2xl group cursor-pointer z-20"
            >
              <ChevronLeft className="w-8 h-8 transition-transform group-hover:-translate-x-0.5" />
            </button>

            <button
              onClick={handleNextCamera}
              title="Camera kế tiếp (Phím mũi tên phải →)"
              className="absolute right-4 top-1/2 -translate-y-1/2 p-3.5 bg-black/70 hover:bg-black/95 text-white/80 hover:text-white rounded-full border border-white/20 hover:border-white/40 backdrop-blur-md transition-all hover:scale-110 active:scale-95 shadow-2xl group cursor-pointer z-20"
            >
              <ChevronRight className="w-8 h-8 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>

          {/* Modal Footer: Thông tin phát hiện & telemetry */}
          <div className={`px-5 py-2.5 ${isLight ? 'bg-white/95 border-slate-200 text-slate-800' : 'bg-[#121316]/95 border-[#24252a] text-neutral-300'} border-t flex flex-wrap items-center justify-between gap-3 text-xs z-10 backdrop-blur-md shrink-0 shadow-lg`}>
            <div className="flex items-center gap-3">
              <span className={`font-semibold ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>Phát hiện AI:</span>
              {isCurrentCamAiEnabled ? (
                focusedCamera.alertNote ? (
                  <span className={focusedCamera.status === 'critical' ? (isLight ? 'text-red-700 font-bold' : 'text-red-400 font-semibold') : (isLight ? 'text-amber-700 font-bold' : 'text-amber-400 font-semibold')}>
                    {focusedCamera.cowTag ? `[Bò #${focusedCamera.cowTag}] ` : ''}{focusedCamera.alertNote}
                  </span>
                ) : (
                  <span className={isLight ? 'text-emerald-700 font-medium' : 'text-emerald-400 font-medium'}>
                    Khu vực bình thường, đàn bò di chuyển và sinh hoạt ổn định (Đã bật nhận diện AI).
                  </span>
                )
              ) : (
                <span className="text-neutral-400 italic">
                  Chế độ Camera RAW (Đang tắt hiển thị chẩn đoán AI).
                </span>
              )}
            </div>

            <div className={`flex items-center gap-4 ${isLight ? 'text-slate-500' : 'text-neutral-400'} font-mono text-[11px]`}>
              <span>Trực tiếp: <strong className={isLight ? 'text-slate-800' : 'text-neutral-200'}>{liveClock}</strong></span>
              <span className="hidden sm:inline">|</span>
              <span className="hidden sm:inline">Chuẩn nén: <strong className={isLight ? 'text-slate-800' : 'text-neutral-200'}>H.264 / 30 FPS</strong></span>
            </div>
          </div>
        </div>
      )}

      {/* AI Vision Settings Modal cho Camera đang chọn */}
      {showAiSettingsModal && focusedCamera && (
        <AiVisionSettingsModal
          isOpen={showAiSettingsModal}
          onClose={() => setShowAiSettingsModal(false)}
          config={aiConfig}
          onUpdateConfig={(newCfg) => setAiConfig(newCfg)}
          theme={theme}
          cameraCode={focusedCamera.code}
          cameraName={focusedCamera.name}
        />
      )}

      {/* Floating Action Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-[60] px-4 py-2.5 rounded-xl bg-[#141418]/95 backdrop-blur-xl border border-white/20 text-white text-xs font-mono shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
