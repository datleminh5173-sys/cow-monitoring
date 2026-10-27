import React, { useState, useEffect } from 'react';
import {
  Video,
  Compass, 
  Edit3, 
  Check, 
  Volume2, 
  VolumeX,
  ZoomIn,
  ZoomOut,
  Crosshair,
  ArrowRight,
  Activity,
  AlertTriangle,
  Stethoscope,
  HeartPulse
} from 'lucide-react';
import Barn3dWalkthroughModal from './Barn3dWalkthroughModal';
import {
  CameraDef,
  BarnType,
  getStoredCameras,
  getStoredBarnNames,
  saveStoredBarnNames,
  CAMERA_UPDATE_EVENT
} from '../lib/cameraStore';
import {
  BarnZone,
  HOUSING_BARN_ZONES,
  MILKING_BARN_ZONES
} from '../data/barnZonesData';
import {
  DetectedCow,
  getCowsForCamera
} from '../data/cowDetectionsData';

interface BarnOverviewProps {
  initialType?: BarnType;
  lockType?: boolean;
}

export default function BarnOverview({ initialType = 'housing', lockType = false }: BarnOverviewProps) {
  // Tab state: 'housing' (Chuồng nuôi 166m x 33.3m) | 'milking' (Chuồng vắt sữa Rotary)
  const [barnType, setBarnType] = useState<BarnType>(() => {
    const urlTab = new URLSearchParams(window.location.search).get('tab');
    if (urlTab === 'milking') return 'milking';
    if (urlTab === 'housing') return 'housing';
    return initialType;
  });

  useEffect(() => {
    if (initialType && initialType !== barnType) {
      handleBarnTypeChange(initialType);
    }
  }, [initialType]);

  // Hovered zone state for 3D glass elevation effect
  const [hoveredZone, setHoveredZone] = useState<BarnZone | null>(null);
  const [show3dModal, setShow3dModal] = useState<boolean>(false);
  const currentBarnZones = barnType === 'housing' ? HOUSING_BARN_ZONES : MILKING_BARN_ZONES;

  // Zoom scale level for 166m CAD diagram (1x, 1.3x, 1.6x, 2x)
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  // Barn number selection ('01', '02', '03', '04', '05', '06')
  const [barnNumber, setBarnNumber] = useState<string>('01');

  // Barn names dictionary persisted in localStorage
  const [barnNames, setBarnNames] = useState<Record<string, string>>(() => getStoredBarnNames());

  // Inline rename states
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const currentKey = `${barnType}-${barnNumber}`;
  const currentBarnName = barnNames[currentKey] || (barnType === 'housing' ? `Chuồng Nuôi ${barnNumber} (166m x 33.3m)` : `Chuồng Vắt Sữa ${barnNumber}`);
  const [tempName, setTempName] = useState<string>(currentBarnName);

  // Active Camera selection: defaults to CAM 05 or pending jump camera
  const [selectedCam, setSelectedCam] = useState<CameraDef>(() => {
    const stored = getStoredCameras();
    if (typeof window !== 'undefined') {
      const pending = sessionStorage.getItem('cow_pending_jump');
      if (pending) {
        try {
          const { camId } = JSON.parse(pending);
          const found = stored.find(c => c.id === camId || c.code === camId);
          if (found) return found;
        } catch (e) {}
      }
      const camId = new URLSearchParams(window.location.search).get('cam');
      if (camId) {
        const found = stored.find(c => c.id === camId || c.code === camId);
        if (found) return found;
      }
    }
    return stored.find(c => c.id === 'h-cam-05') || stored[0];
  });

  // Selected cow ID for AI Zoom & Tracking in Column 3
  const [selectedCowId, setSelectedCowId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const pending = sessionStorage.getItem('cow_pending_jump');
      if (pending) {
        try {
          const { cowId } = JSON.parse(pending);
          if (cowId) return cowId;
        } catch (e) {}
      }
    }
    return 'VN-8842';
  });

  // Action toast state for vet dispatch and sorting gate
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showActionToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Hovered Camera (for FOV cone and orientation angle display on 2D diagram)
  const [hoveredCam, setHoveredCam] = useState<CameraDef | null>(null);

  // Toggle showing all 16 camera optical coverage footprints simultaneously
  const [showAllCoverage, setShowAllCoverage] = useState<boolean>(false);

  // Sound mute state for live video
  const [isMuted, setIsMuted] = useState<boolean>(true);

  // Cameras list loaded from shared store
  const [allCameras, setAllCameras] = useState<CameraDef[]>(() => getStoredCameras());

  const refreshCameras = () => {
    setAllCameras(getStoredCameras());
  };

  useEffect(() => {
    const handleUpdate = () => refreshCameras();
    window.addEventListener(CAMERA_UPDATE_EVENT, handleUpdate);
    return () => window.removeEventListener(CAMERA_UPDATE_EVENT, handleUpdate);
  }, []);

  // Listen to camera jump events from Notifications Center & Overview Queue
  useEffect(() => {
    // Check if there was a pending jump from OverviewView
    if (typeof window !== 'undefined') {
      const pending = sessionStorage.getItem('cow_pending_jump');
      if (pending) {
        sessionStorage.removeItem('cow_pending_jump');
        try {
          const { camId, cowId, barnType: targetType } = JSON.parse(pending);
          if (targetType && targetType !== barnType) {
            handleBarnTypeChange(targetType);
          }
          if (camId) {
            const found = allCameras.find(c => c.id === camId || c.code === camId);
            if (found) {
              if (found.barnNumber && found.barnNumber !== barnNumber) {
                setBarnNumber(found.barnNumber);
              }
              setSelectedCam(found);
              if (cowId) setSelectedCowId(cowId);
            }
          }
        } catch (e) {}
      }
    }

    const handleSelectCamEvent = (e: any) => {
      const { camId, cowId, barnType: targetType } = e.detail || {};
      if (targetType && targetType !== barnType) {
        handleBarnTypeChange(targetType);
      }
      if (camId) {
        const found = allCameras.find(c => c.id === camId || c.code === camId);
        if (found) {
          if (found.barnNumber && found.barnNumber !== barnNumber) {
            setBarnNumber(found.barnNumber);
          }
          setSelectedCam(found);
          if (cowId) setSelectedCowId(cowId);
        }
      }
    };
    window.addEventListener('cow_select_camera', handleSelectCamEvent);
    return () => window.removeEventListener('cow_select_camera', handleSelectCamEvent);
  }, [allCameras, barnType, barnNumber]);

  // Filter cameras according to current barn type and barn number
  // If no custom camera matches the specific barn number, fall back to matching barnType
  const barnCameras = allCameras.filter(c => c.barnType === barnType && c.barnNumber === barnNumber);
  const activeCameras = barnCameras.length > 0 ? barnCameras : allCameras.filter(c => c.barnType === barnType);

  const handleSaveName = () => {
    if (tempName.trim()) {
      const updated = { ...barnNames, [currentKey]: tempName.trim() };
      setBarnNames(updated);
      saveStoredBarnNames(updated);
    }
    setIsEditingName(false);
  };

  // Keep selectedCam valid when barnCameras / activeCameras update
  useEffect(() => {
    if (!activeCameras.some(c => c.id === selectedCam.id)) {
      const nextCam = activeCameras.find(c => c.id === 'h-cam-05') || activeCameras[0];
      if (nextCam) setSelectedCam(nextCam);
    }
  }, [activeCameras, selectedCam.id]);

  // Keep selectedCowId updated when selectedCam changes
  useEffect(() => {
    if (selectedCam) {
      const cows = getCowsForCamera(selectedCam.id, selectedCam.code);
      if (cows.length > 0) {
        if (!cows.some(c => c.id === selectedCowId)) {
          const priority = cows.find(c => c.severity === 'critical') || cows.find(c => c.severity === 'warning') || cows[0];
          setSelectedCowId(priority.id);
        }
      }
    }
  }, [selectedCam.id]);

  const cowsInCam = getCowsForCamera(selectedCam.id, selectedCam.code);
  const activeCow = cowsInCam.find(c => c.id === selectedCowId) || cowsInCam[0];

  const handleBarnTypeChange = (type: BarnType) => {
    setBarnType(type);
    const nextCams = allCameras.filter(c => c.barnType === type);
    const nextCam = nextCams.find(c => c.id === 'h-cam-05') || nextCams[0];
    if (nextCam) setSelectedCam(nextCam);
    setHoveredCam(null);
    setHoveredZone(null);
    setIsEditingName(false);
    const newKey = `${type}-${barnNumber}`;
    setTempName(barnNames[newKey] || (type === 'housing' ? `Chuồng Nuôi ${barnNumber} (166m x 33.3m)` : `Chuồng Vắt Sữa ${barnNumber}`));
  };

  const handleBarnNumberChange = (num: string) => {
    setBarnNumber(num);
    const barnCams = allCameras.filter(c => c.barnType === barnType && c.barnNumber === num);
    const nextCam = barnCams[0] || activeCameras[0];
    if (nextCam) setSelectedCam(nextCam);
    setHoveredCam(null);
    setHoveredZone(null);
    setIsEditingName(false);
    const newKey = `${barnType}-${num}`;
    setTempName(barnNames[newKey] || (barnType === 'housing' ? `Chuồng Nuôi ${num} (166m x 33.3m)` : `Chuồng Vắt Sữa ${num}`));
  };

  // Helper to compute optical radius for radial gradient
  const getFovRadius = (cam: CameraDef) => {
    const rect = cam.installSpecs?.floorRect;
    if (!rect) return 380;
    return barnType === 'housing'
      ? Math.min(Math.max(rect.width, 360) * 0.95, 410)
      : Math.min(Math.max(rect.width, rect.height) * 0.75, 260);
  };

  // Helper to compute exact clipped 2D optical frustum matching camera angle and FOV
  const getClippedFrustumPath = (cam: CameraDef) => {
    const { x: cx, y: cy, dirAngle, fovArc = 85 } = cam.pos2d;
    const rect = cam.installSpecs?.floorRect;

    // For Housing Barn corridors, use precision corridor boundary clipping
    if (barnType === 'housing' && rect) {
      const { x: rx, y: ry, width: rw, height: rh } = rect;

      if (dirAngle === 0) {
        const xHit = Math.min(rx + rw, cx + 48);
        return `M ${cx} ${cy} L ${xHit} ${ry} L ${rx + rw} ${ry} L ${rx + rw} ${ry + rh} L ${xHit} ${ry + rh} Z`;
      }
      if (dirAngle === 180) {
        const xHit = Math.max(rx, cx - 48);
        return `M ${cx} ${cy} L ${xHit} ${ry} L ${rx} ${ry} L ${rx} ${ry + rh} L ${xHit} ${ry + rh} Z`;
      }
      if (dirAngle === 90) {
        const yHit = Math.min(ry + rh, cy + 36);
        return `M ${cx} ${cy} L ${rx} ${yHit} L ${rx} ${ry + rh} L ${rx + rw} ${ry + rh} L ${rx + rw} ${yHit} Z`;
      }
      if (dirAngle === 270) {
        const yHit = Math.max(ry, cy - 36);
        return `M ${cx} ${cy} L ${rx} ${yHit} L ${rx} ${ry} L ${rx + rw} ${ry} L ${rx + rw} ${yHit} Z`;
      }
    }

    // For open spaces (Milking Barn / Rotary), render real optical fan frustum
    const halfFov = (fovArc / 2) * (Math.PI / 180);
    const centerRad = (dirAngle * Math.PI) / 180;
    const radius = rect ? Math.min(Math.max(rect.width, rect.height) * 0.75, 260) : 180;

    const a1 = centerRad - halfFov;
    const a2 = centerRad + halfFov;
    const x1 = cx + radius * Math.cos(a1);
    const y1 = cy + radius * Math.sin(a1);
    const x2 = cx + radius * Math.cos(a2);
    const y2 = cy + radius * Math.sin(a2);

    return `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${radius} ${radius} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0a0a] text-white select-none overflow-hidden relative font-sans">
      
      {/* ============================================================== */}
      {/* 1. TOP BAR: 2 TABS + CHỌN SỐ CHUỒNG + ĐẶT/SỬA TÊN              */}
      {/* ============================================================== */}
      <div className="px-4 py-2 bg-[#0e0e0e] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 shrink-0">
        
        {/* Left: Status Header or 2 Tabs */}
        {!lockType ? (
          <div className="flex items-center gap-1.5 bg-[#141414] p-1 rounded-xl">
            <button
              onClick={() => setShow3dModal(true)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border border-white/20 bg-[#1e1e26] hover:bg-[#282834] text-white flex items-center gap-1.5 shadow-[0_4px_12px_rgba(0,0,0,0.6)]"
              title="Khám phá chi tiết kiến trúc 3D & xem video thực tế chuồng"
            >
              <Video className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <span>3D & VIDEO THỰC TẾ</span>
            </button>

            <button
              onClick={() => handleBarnTypeChange('housing')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border-0 ${
                barnType === 'housing'
                  ? 'bg-[#282828] text-white shadow-[0_6px_16px_rgba(0,0,0,0.85)]'
                  : 'bg-[#181818] hover:bg-[#222222] text-neutral-300 hover:text-white shadow-[0_2px_8px_rgba(0,0,0,0.5)] hover:shadow-[0_6px_16px_rgba(0,0,0,0.7)] hover:-translate-y-0.5'
              }`}
            >
              CHUỒNG NUÔI (166m × 33.3m)
            </button>

            <button
              onClick={() => handleBarnTypeChange('milking')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border-0 ${
                barnType === 'milking'
                  ? 'bg-[#282828] text-white shadow-[0_6px_16px_rgba(0,0,0,0.85)]'
                  : 'bg-[#181818] hover:bg-[#222222] text-neutral-300 hover:text-white shadow-[0_2px_8px_rgba(0,0,0,0.5)] hover:shadow-[0_6px_16px_rgba(0,0,0,0.7)] hover:-translate-y-0.5'
              }`}
            >
              CHUỒNG VẮT SỮA
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-xl bg-[#141414] border border-white/[0.08] flex items-center gap-2.5">
              <span className={`w-2 h-2 rounded-full ${barnType === 'milking' ? 'bg-cyan-400 animate-pulse' : 'bg-emerald-400'}`} />
              <span className="text-xs font-mono font-bold tracking-wider text-white uppercase">
                {barnType === 'housing'
                  ? 'CHUỒNG NUÔI BÒ SỮA (166M × 33.3M)'
                  : 'TRUNG TÂM VẮT SỮA · MÂM XOAY 72 CHỖ'}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-white/[0.08] text-neutral-300">
                {barnType === 'housing' ? '16 CAMERAS' : '6 CAMERAS · DELAVAL / GEA'}
              </span>
            </div>
          </div>
        )}

        {/* Center: Chọn chuồng số mấy + Đặt & Sửa tên chuồng */}
        <div className="flex items-center gap-3">
          {/* Barn number / Shift selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-neutral-400 font-mono">
              {barnType === 'housing' ? 'Dãy:' : 'Ca vắt:'}
            </span>
            <div className="flex items-center gap-1">
              {(barnType === 'housing' 
                ? ['01', '02', '03', '04', '05', '06'] 
                : ['01', '02', '03']
              ).map((num) => (
                <button
                  key={num}
                  onClick={() => handleBarnNumberChange(num)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer border-0 ${
                    barnNumber === num
                      ? 'bg-[#2c2c2c] text-white shadow-[0_6px_14px_rgba(0,0,0,0.85)]'
                      : 'bg-[#181818] hover:bg-[#242424] text-neutral-300 hover:text-white shadow-[0_2px_6px_rgba(0,0,0,0.5)] hover:shadow-[0_6px_14px_rgba(0,0,0,0.7)] hover:-translate-y-0.5'
                  }`}
                >
                  {barnType === 'milking' 
                    ? (num === '01' ? 'Ca 1 (04:30)' : (num === '02' ? 'Ca 2 (11:30)' : 'Ca 3 (17:30)'))
                    : num}
                </button>
              ))}
            </div>
          </div>

          <div className="h-4 w-[1px] bg-white/10 hidden sm:block" />

          {/* Sửa tên chuồng trực tiếp */}
          <div className="flex items-center gap-2">
            {isEditingName ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                  className="bg-[#181818] text-white px-2.5 py-1 rounded-lg text-xs border-0 focus:outline-none focus:ring-1 focus:ring-white/40 w-64 font-medium shadow-inner"
                  autoFocus
                />
                <button
                  onClick={handleSaveName}
                  className="px-2.5 py-1 bg-[#242424] hover:bg-[#303030] text-white text-xs font-bold rounded-lg shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_6px_16px_rgba(0,0,0,0.8)] hover:-translate-y-0.5 cursor-pointer border-0 transition-all"
                  title="Lưu tên"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-bold text-white tracking-wide">
                  {currentBarnName}
                </span>
                <button
                  onClick={() => {
                    setTempName(currentBarnName);
                    setIsEditingName(true);
                  }}
                  className="p-1.5 rounded-lg bg-[#181818] hover:bg-[#242424] text-neutral-300 hover:text-white transition-all cursor-pointer border-0 shadow-[0_2px_6px_rgba(0,0,0,0.5)] hover:shadow-[0_6px_14px_rgba(0,0,0,0.7)] hover:-translate-y-0.5"
                  title="Sửa tên chuồng"
                >
                  <Edit3 className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right status info */}
        <div className="hidden xl:flex items-center gap-3 text-xs font-mono text-neutral-400">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>{activeCameras.length} Camera AI phủ kín</span>
          </span>
          <span>·</span>
          <span>Kích thước: 166m × 33.3m</span>
          <span>·</span>
          <span>Sức khỏe đàn: 98.6%</span>
        </div>

      </div>

      {/* ============================================================== */}
      {/* 2. MAIN WORKSPACE: TOP 2D BARN + BOTTOM 3-COLUMN CONSOLE       */}
      {/* ============================================================== */}
      <div className="flex-1 flex flex-col overflow-y-auto scrollbar-thin p-2.5 gap-2.5 min-h-0">
        
        {/* ========================================================== */}
        {/* KHỐI TRÊN: SƠ ĐỒ 2D KIẾN TRÚC TOÀN CẢNH (166M × 33.3M)      */}
        {/* ========================================================== */}
        <div className="w-full shrink-0 bg-[#0d0d10] rounded-xl border border-white/[0.08] flex flex-col overflow-hidden relative shadow-lg">
          
          {/* Thanh nút Phân Khu tối giản + Zoom controls */}
          <div className="px-3 py-1.5 bg-[#0a0a0d] border-b border-white/[0.06] flex items-center justify-between gap-2 overflow-x-auto scrollbar-thin shrink-0">
            <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
              <span className="text-[10px] font-mono text-neutral-400 font-bold shrink-0 mr-1">
                PHÂN KHU:
              </span>
              {currentBarnZones.map((zone) => {
                const isHovered = hoveredZone?.id === zone.id;
                return (
                  <button
                    key={zone.id}
                    onMouseEnter={() => setHoveredZone(zone)}
                    onMouseLeave={() => setHoveredZone(null)}
                    className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-medium transition-colors cursor-pointer border shrink-0 ${
                      isHovered
                        ? 'bg-[#282830] text-white border-white/40 shadow-sm'
                        : 'bg-[#141418] hover:bg-[#1e1e24] text-neutral-400 hover:text-white border-white/[0.08]'
                    }`}
                  >
                    <span>{zone.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Điều khiển Zoom & Lưới phủ sóng tối giản */}
            {barnType === 'housing' && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setShow3dModal(true)}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-all border cursor-pointer bg-white text-black hover:bg-neutral-200 border-white flex items-center gap-1.5 shadow-sm"
                  title="Xem mô phỏng 3D mặt cắt kiến trúc & video thực tế CCTV bên trong chuồng"
                >
                  <Video className="w-3 h-3" />
                  <span>3D & VIDEO THỰC TẾ</span>
                </button>
                <button
                  onClick={() => setShowAllCoverage((prev) => !prev)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors border cursor-pointer ${
                    showAllCoverage
                      ? 'bg-white/20 text-white border-white/40'
                      : 'bg-[#18181e] text-neutral-400 hover:text-white border-white/10'
                  }`}
                  title="Bật/tắt lưới phủ sóng toàn bộ camera"
                >
                  {showAllCoverage ? 'ẨN LƯỚI PHỦ' : 'LƯỚI PHỦ 100%'}
                </button>

                <div className="flex items-center bg-[#18181e] rounded border border-white/10 text-[10px] font-mono">
                  <button
                    onClick={() => setZoomLevel((prev) => Math.max(1, +(prev - 0.3).toFixed(1)))}
                    disabled={zoomLevel <= 1}
                    className="px-1.5 py-0.5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-neutral-300 hover:text-white cursor-pointer"
                    title="Thu nhỏ"
                  >
                    <ZoomOut className="w-2.5 h-2.5" />
                  </button>
                  <span className="px-1.5 font-bold text-white min-w-[28px] text-center text-[10px]">
                    {zoomLevel === 1 ? 'Fit' : `${zoomLevel}x`}
                  </span>
                  <button
                    onClick={() => setZoomLevel((prev) => Math.min(2.2, +(prev + 0.3).toFixed(1)))}
                    disabled={zoomLevel >= 2.2}
                    className="px-1.5 py-0.5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-neutral-300 hover:text-white cursor-pointer"
                    title="Phóng to"
                  >
                    <ZoomIn className="w-2.5 h-2.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sơ đồ 2D dạng SVG kỹ thuật cao */}
          <div className={`w-full relative flex items-center ${zoomLevel > 1 ? 'overflow-x-auto scrollbar-thin justify-start' : 'overflow-hidden justify-center'}`}>

            <svg
                viewBox="0 0 1685 366"
                style={{
                  minWidth: zoomLevel > 1 ? `${zoomLevel * 100}%` : '100%'
                }}
                className="w-full h-auto block select-none transition-all duration-200"
              >
                <defs>
                  {/* Subtle Technical CAD Grid */}
                  <pattern id="cadGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <line x1="0" y1="0" x2="20" y2="0" stroke="rgba(255,255,255,0.025)" strokeWidth="0.8" />
                    <line x1="0" y1="0" x2="0" y2="20" stroke="rgba(255,255,255,0.025)" strokeWidth="0.8" />
                  </pattern>

                  {/* Glass Elevation Filter for 3D Zone Highlight */}
                  <filter id="glassElevation" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="6" stdDeviation="12" floodColor="#000000" floodOpacity="0.95" />
                    <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#000000" floodOpacity="0.7" />
                  </filter>

                  {/* Boundary clip path so optical beams are sliced flush at barn exterior walls */}
                  <clipPath id="barnBoundsClip">
                    <rect x="20" y="18" width="1660" height="333" rx="6" />
                  </clipPath>

                  {/* Gradient for FOV light cone anchored at camera coordinates */}
                  {(hoveredCam || selectedCam) && (
                    <radialGradient
                      id="fovGlow"
                      gradientUnits="userSpaceOnUse"
                      cx={(hoveredCam || selectedCam).pos2d.x}
                      cy={(hoveredCam || selectedCam).pos2d.y}
                      r={getFovRadius(hoveredCam || selectedCam)}
                    >
                      <stop offset="0%" stopColor="rgba(255, 255, 255, 0.40)" />
                      <stop offset="45%" stopColor="rgba(255, 255, 255, 0.12)" />
                      <stop offset="100%" stopColor="rgba(255, 255, 255, 0.0)" />
                    </radialGradient>
                  )}
                </defs>

                {/* ==================================================== */}
                {/* 2D LAYOUT 1: CHUỒNG NUÔI 166M X 33.3M (HOUSING BARN) */}
                {/* Tỷ lệ thực 1:10 (1660 x 333 units = 166m x 33.3m)    */}
                {/* ==================================================== */}
                {barnType === 'housing' && (
                  <g>
                    {/* NỀN TOÀN NHÀ CHUỒNG (1660 x 333) */}
                    <rect x="20" y="18" width="1660" height="333" rx="8" fill="#0c0c0c" stroke="rgba(255,255,255,0.25)" strokeWidth="1.8" />
                    <rect x="20" y="18" width="1660" height="333" fill="url(#cadGrid)" />

                    {/* KÍCH THƯỚC KỸ THUẬT CAD BÊN TRÊN (166.0 METERS) */}
                    <line x1="20" y1="9" x2="1680" y2="9" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                    <line x1="20" y1="5" x2="20" y2="13" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <line x1="1680" y1="5" x2="1680" y2="13" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <text x="850" y="7" textAnchor="middle" fill="#a3a3a3" fontSize="8" fontFamily="monospace" fontWeight="700">
                      ◀ CHIỀU DÀI 166.0 MÉT (22 NHỊP KHUNG THÉP TIỀN CHẾ I-BEAM × 7.55M · 4 KHOANG DỌC A/B/C/D) ▶
                    </text>

                    {/* KÍCH THƯỚC KỸ THUẬT CAD BÊN TRÁI (33.3 METERS) */}
                    <line x1="11" y1="18" x2="11" y2="351" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                    <line x1="7" y1="18" x2="15" y2="18" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <line x1="7" y1="351" x2="15" y2="351" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <text
                      x="-184"
                      y="9"
                      transform="rotate(-90)"
                      textAnchor="middle"
                      fill="#a3a3a3"
                      fontSize="7.5"
                      fontFamily="monospace"
                      fontWeight="700"
                    >
                      ◀ RỘNG 33.3 MÉT (CHUỒNG 6 HÀNG Ô FREESTALL TH TRUE MILK) ▶
                    </text>

                    {/* 22 NHỊP CỘT THÉP I-BEAM & DẦM KÈO THÉP NÓC CHUỒNG (TRUSSES) */}
                    {Array.from({ length: 23 }).map((_, i) => {
                      const cx = 20 + i * (1660 / 22);
                      return (
                        <g key={`truss-${i}`}>
                          {/* Dầm kèo nóc chạy ngang */}
                          <line
                            x1={cx}
                            y1="18"
                            x2={cx}
                            y2="351"
                            stroke="rgba(255,255,255,0.035)"
                            strokeWidth="1"
                            strokeDasharray="6 4"
                          />
                          {/* Cột I-Beam tường Bắc */}
                          <rect x={cx - 3.5} y="15" width="7" height="6" rx="1" fill="#2e2e2e" stroke="#777777" strokeWidth="0.8" />
                          {/* Cột I-Beam tường Nam */}
                          <rect x={cx - 3.5} y="348" width="7" height="6" rx="1" fill="#2e2e2e" stroke="#777777" strokeWidth="0.8" />
                        </g>
                      );
                    })}

                    {/* ================================================= */}
                    {/* 3 LỐI SANG NGANG CROSSOVERS (CẮT QUA DÃY Ô NẰM BẮC & NAM) */}
                    {/* Bò đi lại giữa ô nằm & máng ăn trong cùng dãy - KHÔNG BĂNG QUA MÁNG TMR */}
                    {/* ================================================= */}

                    {/* Crossover 1: Mốc 40m (x = 420 - 450) */}
                    {/* Nhánh Bắc: Nối ô nằm Bắc ra lối cào phân Bắc */}
                    <rect x="420" y="20" width="30" height="138" rx="2" fill="#141414" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
                    {/* Nhánh Nam: Nối ô nằm Nam ra lối cào phân Nam */}
                    <rect x="420" y="210" width="30" height="138" rx="2" fill="#141414" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
                    <text x="435" y="14" textAnchor="middle" fill="#737373" fontSize="6.5" fontFamily="monospace" fontWeight="700">MỐC 40M</text>
                    <text x="435" y="360" textAnchor="middle" fill="#737373" fontSize="6.5" fontFamily="monospace" fontWeight="700">CROSSOVER 1</text>

                    {/* Máng nước phao cơ Bắc & Chổi massage #1 tại Crossover 1 Bắc */}
                    <g transform="translate(423, 40)">
                      <rect width="24" height="12" rx="2" fill="#242424" stroke="#666666" strokeWidth="0.8" />
                      <line x1="4" y1="6" x2="20" y2="6" stroke="#444444" strokeWidth="0.8" strokeDasharray="2 1" />
                    </g>
                    {/* Chổi xoay massage #1 (Dãy Bắc) */}
                    <g transform="translate(435, 80)">
                      <circle r="14" fill="#1e1e1e" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                      {Array.from({ length: 8 }).map((_, bi) => (
                        <line
                          key={`b1-${bi}`}
                          x1="0"
                          y1="0"
                          x2={14 * Math.cos((bi * 45 * Math.PI) / 180)}
                          y2={14 * Math.sin((bi * 45 * Math.PI) / 180)}
                          stroke="rgba(255,255,255,0.2)"
                          strokeWidth="0.9"
                        />
                      ))}
                      <circle r="4" fill="#383838" stroke="#ffffff" strokeWidth="0.8" />
                    </g>
                    {/* Máng nước phao cơ Nam tại Crossover 1 Nam */}
                    <g transform="translate(423, 305)">
                      <rect width="24" height="12" rx="2" fill="#242424" stroke="#666666" strokeWidth="0.8" />
                      <line x1="4" y1="6" x2="20" y2="6" stroke="#444444" strokeWidth="0.8" strokeDasharray="2 1" />
                    </g>

                    {/* Crossover 2: Lối Sang Ngang Trung Tâm Mốc 83m (x = 845 - 885) */}
                    {/* Nhánh Bắc */}
                    <rect x="845" y="20" width="40" height="138" rx="2" fill="#141414" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
                    {/* Nhánh Nam */}
                    <rect x="845" y="210" width="40" height="138" rx="2" fill="#141414" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
                    <text x="865" y="14" textAnchor="middle" fill="#737373" fontSize="6.5" fontFamily="monospace" fontWeight="700">MỐC 83M (GIỮA)</text>
                    <text x="865" y="360" textAnchor="middle" fill="#737373" fontSize="6.5" fontFamily="monospace" fontWeight="700">CROSSOVER 2</text>
                    {/* Cụm máng nước đôi inox trung tâm Bắc */}
                    <g transform="translate(850, 40)">
                      <rect width="30" height="13" rx="2" fill="#242424" stroke="#666666" strokeWidth="0.8" />
                      <line x1="4" y1="6.5" x2="26" y2="6.5" stroke="#444444" strokeWidth="0.8" strokeDasharray="2 1" />
                    </g>
                    {/* Cụm máng nước đôi inox trung tâm Nam */}
                    <g transform="translate(850, 305)">
                      <rect width="30" height="13" rx="2" fill="#242424" stroke="#666666" strokeWidth="0.8" />
                      <line x1="4" y1="6.5" x2="26" y2="6.5" stroke="#444444" strokeWidth="0.8" strokeDasharray="2 1" />
                    </g>

                    {/* Crossover 3: Mốc 126m (x = 1275 - 1305) */}
                    {/* Nhánh Bắc */}
                    <rect x="1275" y="20" width="30" height="138" rx="2" fill="#141414" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
                    {/* Nhánh Nam */}
                    <rect x="1275" y="210" width="30" height="138" rx="2" fill="#141414" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
                    <text x="1290" y="14" textAnchor="middle" fill="#737373" fontSize="6.5" fontFamily="monospace" fontWeight="700">MỐC 126M</text>
                    <text x="1290" y="360" textAnchor="middle" fill="#737373" fontSize="6.5" fontFamily="monospace" fontWeight="700">CROSSOVER 3</text>
                    {/* Máng nước phao cơ Bắc */}
                    <g transform="translate(1278, 40)">
                      <rect width="24" height="12" rx="2" fill="#242424" stroke="#666666" strokeWidth="0.8" />
                      <line x1="4" y1="6" x2="20" y2="6" stroke="#444444" strokeWidth="0.8" strokeDasharray="2 1" />
                    </g>
                    {/* Chổi xoay massage #2 (Dãy Nam) */}
                    <g transform="translate(1290, 275)">
                      <circle r="14" fill="#1e1e1e" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                      {Array.from({ length: 8 }).map((_, bi) => (
                        <line
                          key={`b2-${bi}`}
                          x1="0"
                          y1="0"
                          x2={14 * Math.cos((bi * 45 * Math.PI) / 180)}
                          y2={14 * Math.sin((bi * 45 * Math.PI) / 180)}
                          stroke="rgba(255,255,255,0.2)"
                          strokeWidth="0.9"
                        />
                      ))}
                      <circle r="4" fill="#383838" stroke="#ffffff" strokeWidth="0.8" />
                    </g>
                    {/* Máng nước phao cơ Nam */}
                    <g transform="translate(1278, 305)">
                      <rect width="24" height="12" rx="2" fill="#242424" stroke="#666666" strokeWidth="0.8" />
                      <line x1="4" y1="6" x2="20" y2="6" stroke="#444444" strokeWidth="0.8" strokeDasharray="2 1" />
                    </g>

                    {/* ================================================= */}
                    {/* DÃY BẮC (14.1M = 141PX · Y: 18 - 159)             */}
                    {/* 3 Hàng ô nằm đệm cát Bắc + Hành lang cào phân Bắc */}
                    {/* ================================================= */}
                    
                    {/* 3 HÀNG Ô NẰM ĐỆM CÁT BẮC (y: 18 - 118, 100px) */}
                    <rect x="22" y="20" width="1656" height="98" fill="#111111" />
                    
                    {/* Vách ngăn ô nằm chữ U inox DeLaval trên toàn bộ dãy Bắc */}
                    {Array.from({ length: 76 }).map((_, i) => {
                      const cx = 35 + i * 21.6;
                      // Don't render inside crossovers
                      if ((cx > 415 && cx < 455) || (cx > 840 && cx < 890) || (cx > 1270 && cx < 1310)) return null;
                      return (
                        <g key={`cubicle-top-${i}`}>
                          {/* Hàng 1 sát tường */}
                          <path
                            d={`M ${cx} 20 L ${cx} 50 A 3 3 0 0 0 ${cx + 5} 50 L ${cx + 5} 20`}
                            stroke="rgba(255,255,255,0.18)"
                            strokeWidth="0.9"
                            fill="none"
                          />
                          {/* Hàng 2 & 3 úp đầu vào nhau */}
                          <path
                            d={`M ${cx} 60 L ${cx} 115 A 3 3 0 0 0 ${cx + 5} 115 L ${cx + 5} 60`}
                            stroke="rgba(255,255,255,0.18)"
                            strokeWidth="0.9"
                            fill="none"
                          />
                        </g>
                      );
                    })}
                    {/* Thanh cản vai (Neck rails) & Chặn ngực (Brisket boards) */}
                    <line x1="22" y1="38" x2="1678" y2="38" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
                    <line x1="22" y1="85" x2="1678" y2="85" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />


                    {/* 6 Quạt trần thông gió HVLS (7.3m) Dãy Bắc */}
                    {[220, 560, 750, 980, 1170, 1490].map((fx) => (
                      <g key={`hvls-top-${fx}`} transform={`translate(${fx}, 68)`}>
                        <circle r="16" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" strokeDasharray="3 2" />
                        <line x1="-14" y1="0" x2="14" y2="0" stroke="rgba(255,255,255,0.25)" strokeWidth="1.2" />
                        <line x1="0" y1="-14" x2="0" y2="14" stroke="rgba(255,255,255,0.25)" strokeWidth="1.2" />
                        <circle r="2.8" fill="#404040" stroke="#ffffff" strokeWidth="0.6" />
                      </g>
                    ))}

                    {/* Nhãn phân khu Dãy Ô Nằm Cát Bắc */}
                    <rect x="35" y="24" width="160" height="15" rx="3" fill="#1b1b1b" stroke="rgba(255,255,255,0.15)" strokeWidth="0.7" />
                    <text x="42" y="34.5" fill="#e5e5e5" fontSize="8" fontWeight="800">DÃY Ô NẰM CÁT (BẮC · 3 HÀNG)</text>
                    <text x="180" y="34.5" fill="#888888" fontSize="7" fontFamily="monospace">150 Ô</text>

                    {/* HÀNH LANG CÀO PHÂN BẮC (y: 118 - 159, 41px) */}
                    <rect x="22" y="118" width="1656" height="41" fill="#0f0f0f" stroke="rgba(255,255,255,0.06)" strokeWidth="0.8" />
                    {/* Bê tông xẻ rãnh chống trượt */}
                    {Array.from({ length: 42 }).map((_, i) => (
                      <line
                        key={`groove-north-${i}`}
                        x1={30 + i * 40}
                        y1="120"
                        x2={30 + i * 40}
                        y2="157"
                        stroke="rgba(255,255,255,0.025)"
                        strokeWidth="0.8"
                      />
                    ))}
                    {/* Rãnh cáp và cánh cào phân tự động Bắc */}
                    <line x1="22" y1="138.5" x2="1678" y2="138.5" stroke="rgba(255,255,255,0.1)" strokeWidth="1" strokeDasharray="6 4" />
                    <path d="M 680 126 L 695 138.5 L 680 151" stroke="rgba(255,255,255,0.3)" strokeWidth="1.6" fill="none" strokeLinecap="round" />
                    <text x="702" y="141" fill="#666666" fontSize="6.5" fontFamily="monospace">CÁNH CÀO TỰ ĐỘNG BẮC</text>

                    {/* ================================================= */}
                    {/* TRỤC MÁNG ĂN TMR TRUNG TÂM (5.1M = 51PX · Y: 159 - 210) */}
                    {/* ================================================= */}
                    <rect x="22" y="159" width="1656" height="51" fill="#141414" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
                    
                    {/* Lòng đường máng ăn bê tông mài phẳng */}
                    <rect x="22" y="171" width="1656" height="27" fill="#101010" />
                    {/* Tim đường phân làn xe TMR */}
                    <line x1="22" y1="184.5" x2="1678" y2="184.5" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" strokeDasharray="8 6" />

                    {/* Thảm cỏ tươi TMR xanh 2 mép máng ăn */}
                    <rect x="22" y="160" width="1656" height="11" fill="#1a2918" />
                    <rect x="22" y="198" width="1656" height="11" fill="#1a2918" />
                    {/* Hạt cỏ xanh tự nhiên */}
                    {Array.from({ length: 65 }).map((_, i) => (
                      <g key={`feed-grass-${i}`}>
                        <circle cx={30 + i * 25.5} cy="165" r="1.1" fill="#22c55e" opacity="0.4" />
                        <circle cx={35 + i * 25.5} cy="204" r="1.1" fill="#22c55e" opacity="0.4" />
                      </g>
                    ))}

                    {/* Rào tự khóa Headlock (Self-locking Headlocks) 2 bên trục ăn */}
                    {Array.from({ length: 90 }).map((_, i) => {
                      const hx = 28 + i * 18.2;
                      if ((hx > 418 && hx < 452) || (hx > 842 && hx < 888) || (hx > 1272 && hx < 1308)) return null;
                      return (
                        <g key={`feed-headlock-${i}`}>
                          <line x1={hx} y1="159" x2={hx + 3} y2="169" stroke="rgba(255,255,255,0.28)" strokeWidth="0.9" />
                          <line x1={hx + 6} y1="159" x2={hx + 3} y2="169" stroke="rgba(255,255,255,0.28)" strokeWidth="0.9" />
                          <line x1={hx} y1="210" x2={hx + 3} y2="200" stroke="rgba(255,255,255,0.28)" strokeWidth="0.9" />
                          <line x1={hx + 6} y1="210" x2={hx + 3} y2="200" stroke="rgba(255,255,255,0.28)" strokeWidth="0.9" />
                        </g>
                      );
                    })}


                    {/* Robot AGV vun cỏ tự động (DeLaval OptiDuo / Lely Juno) */}
                    <g transform="translate(780, 184.5)">
                      <circle r="12" fill="#181818" stroke="#ffffff" strokeWidth="1.2" />
                      <circle r="6" fill="#262626" />
                      <circle cx="0" cy="0" r="2.2" fill="#ffffff" />
                      <rect x="-24" y="14" width="48" height="11" rx="3" fill="#101010" stroke="rgba(255,255,255,0.2)" strokeWidth="0.6" />
                      <text x="0" y="22" textAnchor="middle" fill="#d4d4d4" fontSize="6" fontWeight="800" fontFamily="monospace">AGV OPTIDUO</text>
                    </g>

                    {/* Nhãn trục giữa máng ăn TMR */}
                    <rect x="520" y="177" width="105" height="15" rx="3" fill="#1e1e1e" stroke="rgba(255,255,255,0.18)" strokeWidth="0.7" />
                    <text x="572" y="187.5" textAnchor="middle" fill="#ffffff" fontSize="7.5" fontWeight="800">TRỤC MÁNG ĂN TMR</text>

                    {/* ================================================= */}
                    {/* DÃY NAM (14.1M = 141PX · Y: 210 - 351)            */}
                    {/* Hành lang cào phân Nam + 3 Hàng ô nằm đệm cát Nam */}
                    {/* ================================================= */}
                    
                    {/* HÀNH LANG CÀO PHÂN NAM (y: 210 - 251, 41px) */}
                    <rect x="22" y="210" width="1656" height="41" fill="#0f0f0f" stroke="rgba(255,255,255,0.06)" strokeWidth="0.8" />
                    {Array.from({ length: 42 }).map((_, i) => (
                      <line
                        key={`groove-south-${i}`}
                        x1={30 + i * 40}
                        y1="212"
                        x2={30 + i * 40}
                        y2="249"
                        stroke="rgba(255,255,255,0.025)"
                        strokeWidth="0.8"
                      />
                    ))}
                    <line x1="22" y1="230.5" x2="1678" y2="230.5" stroke="rgba(255,255,255,0.1)" strokeWidth="1" strokeDasharray="6 4" />
                    <path d="M 680 218 L 695 230.5 L 680 243" stroke="rgba(255,255,255,0.3)" strokeWidth="1.6" fill="none" strokeLinecap="round" />
                    <text x="702" y="233" fill="#666666" fontSize="6.5" fontFamily="monospace">CÁNH CÀO TỰ ĐỘNG NAM</text>

                    {/* 3 HÀNG Ô NẰM ĐỆM CÁT NAM (y: 251 - 349, 98px) */}
                    <rect x="22" y="251" width="1656" height="98" fill="#111111" />
                    
                    {/* Vách ngăn ô nằm chữ U inox DeLaval trên toàn bộ dãy Nam */}
                    {Array.from({ length: 76 }).map((_, i) => {
                      const cx = 35 + i * 21.6;
                      if ((cx > 415 && cx < 455) || (cx > 840 && cx < 890) || (cx > 1270 && cx < 1310)) return null;
                      return (
                        <g key={`cubicle-bot-${i}`}>
                          {/* Hàng 1 & 2 úp đầu vào nhau */}
                          <path
                            d={`M ${cx} 308 L ${cx} 255 A 3 3 0 0 1 ${cx + 5} 255 L ${cx + 5} 308`}
                            stroke="rgba(255,255,255,0.18)"
                            strokeWidth="0.9"
                            fill="none"
                          />
                          {/* Hàng 3 sát tường Nam */}
                          <path
                            d={`M ${cx} 349 L ${cx} 318 A 3 3 0 0 1 ${cx + 5} 318 L ${cx + 5} 349`}
                            stroke="rgba(255,255,255,0.18)"
                            strokeWidth="0.9"
                            fill="none"
                          />
                        </g>
                      );
                    })}
                    <line x1="22" y1="284" x2="1678" y2="284" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
                    <line x1="22" y1="330" x2="1678" y2="330" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />


                    {/* 6 Quạt trần thông gió HVLS (7.3m) Dãy Nam */}
                    {[220, 560, 750, 980, 1170, 1490].map((fx) => (
                      <g key={`hvls-bot-${fx}`} transform={`translate(${fx}, 300)`}>
                        <circle r="16" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" strokeDasharray="3 2" />
                        <line x1="-14" y1="0" x2="14" y2="0" stroke="rgba(255,255,255,0.25)" strokeWidth="1.2" />
                        <line x1="0" y1="-14" x2="0" y2="14" stroke="rgba(255,255,255,0.25)" strokeWidth="1.2" />
                        <circle r="2.8" fill="#404040" stroke="#ffffff" strokeWidth="0.6" />
                      </g>
                    ))}

                    {/* Nhãn phân khu Dãy Ô Nằm Cát Nam */}
                    <rect x="35" y="328" width="160" height="15" rx="3" fill="#1b1b1b" stroke="rgba(255,255,255,0.15)" strokeWidth="0.7" />
                    <text x="42" y="338.5" fill="#e5e5e5" fontSize="8" fontWeight="800">DÃY Ô NẰM CÁT (NAM · 3 HÀNG)</text>
                    <text x="180" y="338.5" fill="#888888" fontSize="7" fontFamily="monospace">150 Ô</text>

                    {/* ================================================= */}
                    {/* HAI ĐẦU HỒI ĐÔNG & TÂY (CỬA CUỐN XE RẢI TMR VÀO/RA) */}
                    {/* ================================================= */}
                    
                    {/* Đầu hồi Tây (x: 20) */}
                    <rect x="20" y="165" width="6" height="39" rx="1.5" fill="#2d2d2d" stroke="#ffffff" strokeWidth="0.8" />
                    <text x="27" y="156" fill="#a3a3a3" fontSize="6.5" fontFamily="monospace" fontWeight="700">CỬA TÂY (VÀO)</text>

                    {/* Đầu hồi Đông (x: 1674) */}
                    <rect x="1674" y="165" width="6" height="39" rx="1.5" fill="#2d2d2d" stroke="#ffffff" strokeWidth="0.8" />
                    <text x="1673" y="156" textAnchor="end" fill="#a3a3a3" fontSize="6.5" fontFamily="monospace" fontWeight="700">CỬA ĐÔNG (RA)</text>

                    {/* NHÃN 4 PHÂN KHOANG A, B, C, D DƯỚI ĐÁY */}
                    <text x="220" y="365" textAnchor="middle" fill="#737373" fontSize="7.5" fontFamily="monospace" fontWeight="700">◀ KHOANG A (0 - 40M) ▶</text>
                    <text x="645" y="365" textAnchor="middle" fill="#737373" fontSize="7.5" fontFamily="monospace" fontWeight="700">◀ KHOANG B (40 - 83M) ▶</text>
                    <text x="1080" y="365" textAnchor="middle" fill="#737373" fontSize="7.5" fontFamily="monospace" fontWeight="700">◀ KHOANG C (83 - 126M) ▶</text>
                    <text x="1490" y="365" textAnchor="middle" fill="#737373" fontSize="7.5" fontFamily="monospace" fontWeight="700">◀ KHOANG D (126 - 166M) ▶</text>

                    {/* ================================================= */}
                    {/* KHU VỰC TƯƠNG TÁC RÊ CHUỘT (INTERACTIVE HITBOXES) */}
                    {/* ================================================= */}
                    {/* 1. Máng cỏ TMR */}
                    <rect
                      x="22"
                      y="159"
                      width="1656"
                      height="51"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[0])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* 2. Rào Headlock 2 bên */}
                    <rect
                      x="22"
                      y="153"
                      width="1656"
                      height="12"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[1])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    <rect
                      x="22"
                      y="204"
                      width="1656"
                      height="12"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[1])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* 3. Dãy Ô nằm đệm cát Bắc */}
                    <rect
                      x="22"
                      y="20"
                      width="1656"
                      height="98"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[2])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* 4. Hành lang cào phân Bắc */}
                    <rect
                      x="22"
                      y="118"
                      width="1656"
                      height="41"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[3])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* 5. Hành lang cào phân Nam */}
                    <rect
                      x="22"
                      y="210"
                      width="1656"
                      height="41"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[4])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* 6. Dãy Ô nằm đệm cát Nam */}
                    <rect
                      x="22"
                      y="251"
                      width="1656"
                      height="98"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[5])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* 7. Ba lối sang ngang Crossover */}
                    <rect
                      x="420"
                      y="18"
                      width="30"
                      height="333"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[6])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    <rect
                      x="845"
                      y="18"
                      width="40"
                      height="333"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[6])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    <rect
                      x="1275"
                      y="18"
                      width="30"
                      height="333"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(HOUSING_BARN_ZONES[6])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />

                    {/* ================================================= */}
                    {/* GLASS HIGHLIGHT NỔI KHỐI KHI RÊ CHUỘT VÀO KHU VỰC  */}
                    {/* ================================================= */}
                    {hoveredZone && hoveredZone.barnType === 'housing' && (
                      <g pointerEvents="none" className="transition-all duration-150">
                        {hoveredZone.id === 'tmr' && (
                          <rect
                            x="20"
                            y="159"
                            width="1660"
                            height="51"
                            rx="5"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {hoveredZone.id === 'headlock' && (
                          <>
                            <rect
                              x="20"
                              y="152"
                              width="1660"
                              height="16"
                              rx="3"
                              fill={hoveredZone.glassBg}
                              stroke={hoveredZone.accentColor}
                              strokeWidth="2.5"
                              filter="url(#glassElevation)"
                            />
                            <rect
                              x="20"
                              y="201"
                              width="1660"
                              height="16"
                              rx="3"
                              fill={hoveredZone.glassBg}
                              stroke={hoveredZone.accentColor}
                              strokeWidth="2.5"
                              filter="url(#glassElevation)"
                            />
                          </>
                        )}
                        {hoveredZone.id === 'north_cubicles' && (
                          <rect
                            x="20"
                            y="20"
                            width="1660"
                            height="98"
                            rx="6"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {hoveredZone.id === 'north_alley' && (
                          <rect
                            x="20"
                            y="118"
                            width="1660"
                            height="41"
                            rx="4"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {hoveredZone.id === 'south_alley' && (
                          <rect
                            x="20"
                            y="210"
                            width="1660"
                            height="41"
                            rx="4"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {hoveredZone.id === 'south_cubicles' && (
                          <rect
                            x="20"
                            y="251"
                            width="1660"
                            height="98"
                            rx="6"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {hoveredZone.id === 'crossovers' && (
                          <>
                            {/* Crossover 1 (Bắc & Nam) */}
                            <rect
                              x="420"
                              y="20"
                              width="30"
                              height="138"
                              rx="3"
                              fill={hoveredZone.glassBg}
                              stroke={hoveredZone.accentColor}
                              strokeWidth="2.5"
                              filter="url(#glassElevation)"
                            />
                            <rect
                              x="420"
                              y="210"
                              width="30"
                              height="138"
                              rx="3"
                              fill={hoveredZone.glassBg}
                              stroke={hoveredZone.accentColor}
                              strokeWidth="2.5"
                              filter="url(#glassElevation)"
                            />
                            {/* Crossover 2 (Bắc & Nam) */}
                            <rect
                              x="845"
                              y="20"
                              width="40"
                              height="138"
                              rx="3"
                              fill={hoveredZone.glassBg}
                              stroke={hoveredZone.accentColor}
                              strokeWidth="2.5"
                              filter="url(#glassElevation)"
                            />
                            <rect
                              x="845"
                              y="210"
                              width="40"
                              height="138"
                              rx="3"
                              fill={hoveredZone.glassBg}
                              stroke={hoveredZone.accentColor}
                              strokeWidth="2.5"
                              filter="url(#glassElevation)"
                            />
                            {/* Crossover 3 (Bắc & Nam) */}
                            <rect
                              x="1275"
                              y="20"
                              width="30"
                              height="138"
                              rx="3"
                              fill={hoveredZone.glassBg}
                              stroke={hoveredZone.accentColor}
                              strokeWidth="2.5"
                              filter="url(#glassElevation)"
                            />
                            <rect
                              x="1275"
                              y="210"
                              width="30"
                              height="138"
                              rx="3"
                              fill={hoveredZone.glassBg}
                              stroke={hoveredZone.accentColor}
                              strokeWidth="2.5"
                              filter="url(#glassElevation)"
                            />
                          </>
                        )}
                      </g>
                    )}
                  </g>
                )}

                {/* ==================================================== */}
                {/* 2D LAYOUT 2: TRUNG TÂM VẮT SỮA MÂM XOAY 72 CHỖ       */}
                {/* Tỷ lệ kỹ thuật CAD chuẩn 1:10 (Khớp 1685 x 366 ViewBox) */}
                {/* ==================================================== */}
                {barnType === 'milking' && (
                  <g>
                    {/* NỀN TOÀN NHÀ TRUNG TÂM VẮT SỮA */}
                    <rect x="20" y="18" width="1645" height="333" rx="8" fill="#080a0f" stroke="rgba(255,255,255,0.22)" strokeWidth="1.8" />
                    <rect x="20" y="18" width="1645" height="333" fill="url(#cadGrid)" />

                    {/* KÍCH THƯỚC KỸ THUẬT CAD BÊN TRÊN */}
                    <line x1="20" y1="9" x2="1665" y2="9" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                    <line x1="20" y1="5" x2="20" y2="13" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <line x1="1665" y1="5" x2="1665" y2="13" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <text x="850" y="7" textAnchor="middle" fill="#a3a3a3" fontSize="8" fontFamily="monospace" fontWeight="700">
                      ◀ TRUNG TÂM VẮT SỮA CÔNG NGHIỆP TỰ ĐỘNG · MÂM XOAY 72 CHỖ ROTARY PARLOR (CÔNG SUẤT 450 CON/GIỜ) ▶
                    </text>

                    {/* KÍCH THƯỚC KỸ THUẬT CAD BÊN TRÁI */}
                    <line x1="11" y1="18" x2="11" y2="351" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                    <line x1="7" y1="18" x2="15" y2="18" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <line x1="7" y1="351" x2="15" y2="351" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <text
                      x="-184"
                      y="9"
                      transform="rotate(-90)"
                      textAnchor="middle"
                      fill="#a3a3a3"
                      fontSize="7.5"
                      fontFamily="monospace"
                      fontWeight="700"
                    >
                      ◀ RỘNG 33.3 MÉT (TIÊU CHUẨN VỆ SINH HACCP & ISO 22000) ▶
                    </text>

                    {/* DẦM KÈO THÉP NÓC NHÀ TRUNG TÂM */}
                    {Array.from({ length: 14 }).map((_, i) => {
                      const cx = 20 + i * (1645 / 13);
                      return (
                        <g key={`m-truss-${i}`}>
                          <line
                            x1={cx}
                            y1="18"
                            x2={cx}
                            y2="351"
                            stroke="rgba(255,255,255,0.035)"
                            strokeWidth="1"
                            strokeDasharray="6 4"
                          />
                          <rect x={cx - 3.5} y="15" width="7" height="6" rx="1" fill="#242832" stroke="#6b7280" strokeWidth="0.8" />
                          <rect x={cx - 3.5} y="348" width="7" height="6" rx="1" fill="#242832" stroke="#6b7280" strokeWidth="0.8" />
                        </g>
                      );
                    })}

                    {/* ================================================= */}
                    {/* KHU 1: SÂN CHỜ VẮT SỮA & CỔNG DỒN BÒ TỰ ĐỘNG     */}
                    {/* ================================================= */}
                    <g>
                      <rect x="25" y="22" width="460" height="325" rx="6" fill="#0d1017" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
                      
                      {/* Badge Tên Khu Vực */}
                      <rect x="35" y="28" width="280" height="18" rx="4" fill="#181d28" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
                      <text x="45" y="41" fill="#ffffff" fontSize="9" fontWeight="800">SÂN CHỜ VẮT SỮA (24M × 18M) · 280 BÒ</text>

                      {/* Rãnh khía sàn bê tông ma sát */}
                      {Array.from({ length: 9 }).map((_, i) => (
                        <line
                          key={`holding-groove-${i}`}
                          x1="35"
                          y1={65 + i * 32}
                          x2="440"
                          y2={65 + i * 32}
                          stroke="rgba(255,255,255,0.03)"
                          strokeWidth="1"
                          strokeDasharray="8 6"
                        />
                      ))}

                      {/* 4 Quạt trần Cyclone làm mát giải nhiệt */}
                      {[
                        { x: 85, y: 90 },
                        { x: 85, y: 275 },
                        { x: 340, y: 90 },
                        { x: 340, y: 275 }
                      ].map((fan, idx) => (
                        <g key={`holding-fan-${idx}`} transform={`translate(${fan.x}, ${fan.y})`}>
                          <circle r="14" fill="#141720" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                          <circle r="3.5" fill="#cbd5e1" />
                          <line x1="-12" y1="0" x2="12" y2="0" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
                          <line x1="0" y1="-12" x2="0" y2="12" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
                          <text x="0" y="22" textAnchor="middle" fill="#71717a" fontSize="6.5" fontFamily="monospace">CYCLONE #{idx + 1}</text>
                        </g>
                      ))}

                      {/* 3 Làn rào dẫn hướng dồn đàn uốn cong */}
                      <path d="M 170 115 C 260 115, 340 145, 435 170" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" strokeDasharray="5 3" />
                      <path d="M 170 245 C 260 245, 340 215, 435 198" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" strokeDasharray="5 3" />

                      {/* Phễu thu hẹp vào lối đi 1 con */}
                      <path d="M 370 45 L 440 165" stroke="#4b5563" strokeWidth="2" strokeLinecap="round" />
                      <path d="M 370 325 L 440 205" stroke="#4b5563" strokeWidth="2" strokeLinecap="round" />

                      {/* Cổng dồn bò thủy lực di động (Crowd Gate) */}
                      <g transform="translate(145, 32)">
                        {/* Ray trượt thép trên và dưới */}
                        <line x1="-110" y1="2" x2="270" y2="2" stroke="#52525b" strokeWidth="2" />
                        <line x1="-110" y1="302" x2="270" y2="302" stroke="#52525b" strokeWidth="2" />
                        {/* Thanh xà dồn bò thép chữ I có vạch cảnh báo an toàn */}
                        <rect x="0" y="5" width="16" height="295" rx="3" fill="#1e2430" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
                        {Array.from({ length: 12 }).map((_, i) => (
                          <line
                            key={`gate-stripe-${i}`}
                            x1="2"
                            y1={15 + i * 24}
                            x2="14"
                            y2={25 + i * 24}
                            stroke="#eab308"
                            strokeWidth="1.5"
                          />
                        ))}
                        {/* Động cơ kéo thủy lực hai đầu */}
                        <rect x="-3" y="0" width="22" height="10" rx="2" fill="#3f3f46" stroke="#ffffff" strokeWidth="0.8" />
                        <rect x="-3" y="295" width="22" height="10" rx="2" fill="#3f3f46" stroke="#ffffff" strokeWidth="0.8" />
                        <text x="24" y="152" fill="#facc15" fontSize="8" fontWeight="700" fontFamily="monospace">
                          ▶ CỔNG DỒN ĐÀN THỦY LỰC (0.5m/phút)
                        </text>
                      </g>
                    </g>

                    {/* ================================================= */}
                    {/* KHU 2: LỐI VÀO MÂM XOAY & CỬA QUÉT THẺ TAI RFID   */}
                    {/* ================================================= */}
                    <g>
                      <rect x="495" y="145" width="160" height="110" rx="6" fill="#10141d" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
                      
                      <rect x="505" y="152" width="140" height="16" rx="4" fill="#1c212d" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
                      <text x="515" y="163" fill="#ffffff" fontSize="8" fontWeight="800">LỐI VÀO & ĂNG-TEN RFID</text>

                      {/* Rào dẫn hướng thép mạ kẽm */}
                      <path d="M 495 178 L 655 178" stroke="#6b7280" strokeWidth="2.5" />
                      <path d="M 495 222 L 655 222" stroke="#6b7280" strokeWidth="2.5" />

                      {/* Đệm cao su chống trượt */}
                      <rect x="500" y="180" width="150" height="40" fill="#181b24" stroke="rgba(255,255,255,0.06)" strokeWidth="0.8" />

                      {/* Cổng quét RFID Allflex & Cảm biến quang học */}
                      <rect x="555" y="168" width="8" height="64" rx="2" fill="#1e1e1e" stroke="#ffffff" strokeWidth="1.2" />
                      <line x1="559" y1="178" x2="559" y2="222" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="3 2" />
                      <circle cx="559" cy="172" r="2.5" fill="#ffffff" />
                      
                      <text x="572" y="196" fill="#ffffff" fontSize="7.5" fontWeight="700" fontFamily="monospace">RFID: 0.8s/con</text>
                      <text x="572" y="208" fill="#a3a3a3" fontSize="7" fontFamily="monospace">1 con / 8.5s</text>

                      {/* Cửa hãm nhịp bước (Pacing Flapper) */}
                      <line x1="640" y1="178" x2="628" y2="198" stroke="#737373" strokeWidth="2.5" strokeLinecap="round" />
                    </g>

                    {/* ================================================= */}
                    {/* KHU 3: MÂM XOAY VẮT SỮA CÔNG NGHIỆP 72 CHỖ        */}
                    {/* KHU 4: HỐ THAO TÁC TRUNG TÂM (OPERATOR PIT)       */}
                    {/* ================================================= */}
                    <g id="rotary-parlor-center">
                      {/* Vành móng bê tông mâm xoay */}
                      <circle cx="920" cy="184" r="156" fill="#0d1017" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />
                      
                      {/* Sàn xoay bê tông 72 buồng DeLaval PR3100HD */}
                      <circle cx="920" cy="184" r="152" fill="#141822" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
                      
                      {/* Vành ray răng bánh lăn chuyển động (Gear Track) */}
                      <circle cx="920" cy="184" r="153.5" fill="none" stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" />

                      {/* 72 Vách ngăn buồng vắt hình nan hoa (Radial divider bails) */}
                      {Array.from({ length: 72 }).map((_, i) => {
                        const deg = i * 5;
                        const rad = (deg * Math.PI) / 180;
                        const x1 = 920 + 98 * Math.cos(rad);
                        const y1 = 184 + 98 * Math.sin(rad);
                        const x2 = 920 + 150 * Math.cos(rad);
                        const y2 = 184 + 150 * Math.sin(rad);
                        const isMainStall = i % 6 === 0;

                        return (
                          <g key={`bail-${i}`}>
                            <line
                              x1={x1}
                              y1={y1}
                              x2={x2}
                              y2={y2}
                              stroke={isMainStall ? "rgba(255,255,255,0.45)" : "rgba(255,255,255,0.18)"}
                              strokeWidth={isMainStall ? "1.4" : "0.8"}
                            />
                            {/* Máng đựng thức ăn tinh & Khóa cổ buồng */}
                            <circle
                              cx={920 + 104 * Math.cos(rad)}
                              cy={184 + 104 * Math.sin(rad)}
                              r="1.8"
                              fill="#334155"
                            />
                            {/* Số buồng vắt hiển thị mỗi 6 buồng */}
                            {isMainStall && (
                              <text
                                x={920 + 137 * Math.cos(rad)}
                                y={184 + 137 * Math.sin(rad) + 2}
                                textAnchor="middle"
                                fill="#94a3b8"
                                fontSize="6"
                                fontFamily="monospace"
                                fontWeight="700"
                              >
                                #{i === 0 ? '72' : (i < 10 ? `0${i}` : `${i}`)}
                              </text>
                            )}
                          </g>
                        );
                      })}

                      {/* Mũi tên chỉ hướng quay thuận chiều kim đồng hồ */}
                      <path
                        d="M 920 38 A 146 146 0 0 1 1066 184"
                        fill="none"
                        stroke="rgba(255,255,255,0.7)"
                        strokeWidth="1.8"
                        strokeDasharray="6 4"
                      />
                      <polygon points="1066,184 1061,173 1071,173" fill="#ffffff" />
                      <text x="1005" y="100" fill="#ffffff" fontSize="7.5" fontWeight="700" fontFamily="monospace">
                        ⟳ QUAY THUẬN (10.5P/VÒNG)
                      </text>

                      {/* Badge Tên Mâm Xoay */}
                      <rect x="780" y="24" width="280" height="18" rx="4" fill="#181d28" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />
                      <text x="790" y="37" fill="#ffffff" fontSize="9" fontWeight="800">
                        MÂM XOAY 72 CHỖ · DELAVAL PR3100HD (450 CON/GIỜ)
                      </text>

                      {/* =============================================== */}
                      {/* KHU 4: HỐ THAO TÁC TRUNG TÂM (OPERATOR PIT SÂU -1.2M) */}
                      {/* =============================================== */}
                      {/* Lòng hố nhân công */}
                      <circle cx="920" cy="184" r="94" fill="#090c12" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
                      
                      {/* Vòng ống thu hồi sữa chân không Inox 316L */}
                      <circle cx="920" cy="184" r="76" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.4" strokeDasharray="6 3" />
                      
                      <text x="920" y="125" textAnchor="middle" fill="#64748b" fontSize="7.5" fontWeight="700" fontFamily="monospace">
                        HỐ THAO TÁC TRUNG TÂM (SÂU -1.2M)
                      </text>

                      {/* Trạm 1: Kỹ thuật viên chuẩn bị bầu vú (Teat Prep) */}
                      <g transform="translate(805, 172)">
                        <rect width="28" height="24" rx="3" fill="#1e2430" stroke="#64748b" strokeWidth="1" />
                        <text x="14" y="11" textAnchor="middle" fill="#f1f5f9" fontSize="6.5" fontWeight="700">PREP</text>
                        <text x="14" y="20" textAnchor="middle" fill="#94a3b8" fontSize="5.5">VỆ SINH VÚ</text>
                      </g>

                      {/* Trạm 2: Kỹ thuật viên gắn giác hút (Cluster Attachment) */}
                      {/* Cụm thiết bị gắn giác hút */}
                      <g transform="translate(845, 172)">
                        <rect width="28" height="24" rx="3" fill="#141822" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
                        <text x="14" y="11" textAnchor="middle" fill="#ffffff" fontSize="6.5" fontWeight="700">ATTACH</text>
                        <text x="14" y="20" textAnchor="middle" fill="#94a3b8" fontSize="5.5">GẮN CỐC</text>
                      </g>

                      {/* Màn hình cảm ứng giám sát vắt sữa */}
                      <rect x="895" y="174" width="24" height="20" rx="3" fill="#141822" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" />
                      <circle cx="907" cy="181" r="2.5" fill="#ffffff" />
                      <text x="907" y="191" textAnchor="middle" fill="#cbd5e1" fontSize="5.5" fontWeight="800">TOUCH</text>

                      {/* Đầu vòi xịt sát trùng sau vắt (Post-Dipping) */}
                      <g transform="translate(980, 215)">
                        <path d="M 0 0 L 15 10" stroke="rgba(255,255,255,0.4)" strokeWidth="2.5" strokeLinecap="round" />
                        <circle cx="15" cy="10" r="3.5" fill="#ffffff" />
                        <text x="22" y="13" fill="#ffffff" fontSize="6.5" fontWeight="700">POST-DIP</text>
                      </g>
                    </g>

                    {/* ================================================= */}
                    {/* KHU 5: HÀNH LANG LỐI RA & SOI DÁNG ĐI AI (POSE)   */}
                    {/* ================================================= */}
                    <g>
                      <rect x="1100" y="150" width="540" height="195" rx="6" fill="#0d1017" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
                      
                      {/* Header Badge */}
                      <rect x="1110" y="156" width="320" height="18" rx="4" fill="#181c26" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
                      <text x="1120" y="168" fill="#ffffff" fontSize="8.5" fontWeight="800">
                        HÀNH LANG LỐI RA · SOI DÁNG ĐI AI (POSE GAIT 18-KEYPOINTS)
                      </text>

                      {/* Cầu dốc bước xuống từ mâm xoay */}
                      <path d="M 1065 195 L 1105 195 L 1105 240 L 1065 240 Z" fill="#141722" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                      <text x="1085" y="220" textAnchor="middle" fill="#94a3b8" fontSize="6.5" fontWeight="700">RAMP RA</text>

                      {/* Vị trí Camera AI Soi Dáng Đi */}
                      <rect x="1118" y="202" width="55" height="36" rx="3" fill="#181d2a" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                      <text x="1145" y="218" textAnchor="middle" fill="#ffffff" fontSize="7" fontWeight="800" fontFamily="monospace">AI GAIT</text>
                      <text x="1145" y="228" textAnchor="middle" fill="#94a3b8" fontSize="6">POSE 18-KP</text>

                      {/* Trục chính: Bò khỏe đi qua Hố nhúng móng về Chuồng Nuôi */}
                      <line x1="1175" y1="220" x2="1620" y2="220" stroke="rgba(255,255,255,0.25)" strokeWidth="2.5" />
                      
                      {/* Hố nhúng móng khử trùng chăm sóc chân */}
                      <rect x="1225" y="205" width="180" height="30" rx="4" fill="#121622" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                      <text x="1315" y="223" textAnchor="middle" fill="#cbd5e1" fontSize="7.5" fontWeight="700">
                        HỐ NHÚNG MÓNG KHỬ TRÙNG (CHĂM SÓC GUỐC)
                      </text>
                      <text x="1510" y="224" fill="#ffffff" fontSize="8" fontWeight="800">▶ VỀ CHUỒNG NUÔI</text>

                      {/* Lối rẽ riêng vào Khu Khám Thú Y & Chăm Sóc Móng T-02 */}
                      <path d="M 1195 205 L 1235 178 L 1400 178" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeDasharray="4 2" />
                      <rect x="1255" y="168" width="220" height="18" rx="3" fill="#1a1e28" stroke="rgba(255,255,255,0.25)" strokeWidth="0.8" />
                      <text x="1265" y="180" fill="#ffffff" fontSize="7.5" fontWeight="700">
                        ▶ LỐI RẼ: KHU KHÁM THÚ Y & GỌT MÓNG T-02
                      </text>
                    </g>

                    {/* ================================================= */}
                    {/* KHU 6: KHU VỰC CÁCH LY THÚ Y & KIỂM TRA MÓNG T-02 */}
                    {/* ================================================= */}
                    <g>
                      <rect x="1100" y="22" width="540" height="120" rx="6" fill="#0b0e14" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" />
                      
                      {/* Header Badge */}
                      <rect x="1110" y="28" width="310" height="18" rx="4" fill="#181d28" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />
                      <text x="1120" y="41" fill="#ffffff" fontSize="8.5" fontWeight="800">
                        KHU CÁCH LY THÚ Y & KIỂM TRA MÓNG T-02
                      </text>

                      {/* Ô Khám Thú Y #1 (Chuyên gọt móng & điều trị chân) */}
                      <g transform="translate(1130, 52)">
                        <rect width="180" height="68" rx="6" fill="#141822" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
                        <rect x="10" y="8" width="90" height="18" rx="3" fill="#1c2230" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />
                        <text x="55" y="20" textAnchor="middle" fill="#ffffff" fontSize="7" fontWeight="700">Ô KHÁM #1 · GỌT MÓNG</text>
                        <text x="15" y="42" fill="#cbd5e1" fontSize="7.5" fontWeight="600">Bò #VN-8842 (Gait 3.8)</text>
                        <text x="15" y="55" fill="#94a3b8" fontSize="6.5" fontFamily="monospace">Đang chờ xử lý chân sau phải</text>
                      </g>

                      {/* Ô Khám Thú Y #2 (Theo dõi thể trạng & phục hồi) */}
                      <g transform="translate(1330, 52)">
                        <rect width="180" height="68" rx="6" fill="#141822" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
                        <rect x="10" y="8" width="105" height="18" rx="3" fill="#1c2230" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />
                        <text x="62" y="20" textAnchor="middle" fill="#ffffff" fontSize="7" fontWeight="700">Ô KHÁM #2 · PHỤC HỒI</text>
                        <text x="15" y="42" fill="#cbd5e1" fontSize="7.5" fontWeight="600">Đệm cát dưỡng chân</text>
                        <text x="15" y="55" fill="#94a3b8" fontSize="6.5" fontFamily="monospace">Giám sát camera 24/7</text>
                      </g>

                      {/* Trạm dụng cụ & Bàn gióng cố định thú y */}
                      <g transform="translate(1530, 52)">
                        <rect width="90" height="68" rx="6" fill="#141822" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
                        <text x="45" y="25" textAnchor="middle" fill="#cbd5e1" fontSize="7" fontWeight="700">BÀN GIÓNG</text>
                        <text x="45" y="38" textAnchor="middle" fill="#94a3b8" fontSize="6.5">CỐ ĐỊNH BÒ</text>
                        <text x="45" y="54" textAnchor="middle" fill="#64748b" fontSize="6">THÚ Y CA 1</text>
                      </g>
                    </g>

                    {/* ================================================= */}
                    {/* KHU VỰC TƯƠNG TÁC RÊ CHUỘT (HITBOXES CHUỒNG VẮT)   */}
                    {/* ================================================= */}
                    {/* Hitbox 1: Sân chờ & Cổng dồn đàn */}
                    <rect
                      x="25"
                      y="22"
                      width="460"
                      height="325"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(MILKING_BARN_ZONES[0])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* Hitbox 2: Lối vào & Ăng-ten RFID */}
                    <rect
                      x="495"
                      y="145"
                      width="160"
                      height="110"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(MILKING_BARN_ZONES[1])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* Hitbox 3: Mâm xoay 72 buồng */}
                    <circle
                      cx="920"
                      cy="184"
                      r="156"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(MILKING_BARN_ZONES[2])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* Hitbox 4: Hố nhân công trung tâm */}
                    <circle
                      cx="920"
                      cy="184"
                      r="94"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(MILKING_BARN_ZONES[3])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* Hitbox 5: Lối ra & Soi dáng đi AI */}
                    <rect
                      x="1100"
                      y="150"
                      width="540"
                      height="195"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(MILKING_BARN_ZONES[4])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    {/* Hitbox 6: Khu cách ly thú y T-02 */}
                    <rect
                      x="1100"
                      y="22"
                      width="540"
                      height="120"
                      fill="transparent"
                      cursor="pointer"
                      onMouseEnter={() => setHoveredZone(MILKING_BARN_ZONES[5])}
                      onMouseLeave={() => setHoveredZone(null)}
                    />

                    {/* ================================================= */}
                    {/* GLASS HIGHLIGHT NỔI KHỐI KHI RÊ CHUỘT (MILKING)  */}
                    {/* ================================================= */}
                    {hoveredZone && hoveredZone.barnType === 'milking' && (
                      <g pointerEvents="none" className="transition-all duration-150">
                        {hoveredZone.id === 'holding_yard' && (
                          <rect
                            x="25"
                            y="22"
                            width="460"
                            height="325"
                            rx="6"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {hoveredZone.id === 'entry_rfid' && (
                          <rect
                            x="495"
                            y="145"
                            width="160"
                            height="110"
                            rx="6"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {hoveredZone.id === 'rotary_platform' && (
                          <circle
                            cx="920"
                            cy="184"
                            r="156"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {hoveredZone.id === 'operator_pit' && (
                          <circle
                            cx="920"
                            cy="184"
                            r="94"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {(hoveredZone.id === 'drafting_gates' || hoveredZone.id === 'gait_inspection') && (
                          <rect
                            x="1100"
                            y="150"
                            width="540"
                            height="195"
                            rx="6"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                        {(hoveredZone.id === 'milk_tank_room' || hoveredZone.id === 'vet_quarantine') && (
                          <rect
                            x="1100"
                            y="22"
                            width="540"
                            height="120"
                            rx="6"
                            fill={hoveredZone.glassBg}
                            stroke={hoveredZone.accentColor}
                            strokeWidth="3.5"
                            filter="url(#glassElevation)"
                          />
                        )}
                      </g>
                    )}
                  </g>
                )}

                {/* ==================================================== */}
                {/* LAYER A: LƯỚI PHỦ SÓNG TOÀN BỘ 16 CAMERA (KHI BẬT)   */}
                {/* ==================================================== */}
                {showAllCoverage && (
                  <g pointerEvents="none" className="transition-all duration-200" clipPath="url(#barnBoundsClip)">
                    {activeCameras.map((cam, idx) => {
                      const rect = cam.installSpecs?.floorRect;
                      const isOdd = idx % 2 === 1;
                      const strokeColor = isOdd ? 'rgba(255, 255, 255, 0.35)' : 'rgba(200, 200, 200, 0.22)';
                      const fillColor = isOdd ? 'rgba(255, 255, 255, 0.05)' : 'rgba(200, 200, 200, 0.03)';
                      return (
                        <g key={`cov-all-${cam.id}`}>
                          {rect && (
                            <rect
                              x={rect.x}
                              y={rect.y}
                              width={rect.width}
                              height={rect.height}
                              rx="3"
                              fill={fillColor}
                              stroke={strokeColor}
                              strokeWidth="0.9"
                              strokeDasharray="4 3"
                            />
                          )}
                          <path
                            d={getClippedFrustumPath(cam)}
                            fill={fillColor}
                            stroke={strokeColor}
                            strokeWidth="0.9"
                          />
                        </g>
                      );
                    })}
                  </g>
                )}

                {/* ==================================================== */}
                {/* LAYER B: VÙNG BAO PHỦ & NÓN QUANG HỌC KHI RÊ CHUỘT   */}
                {/* ==================================================== */}
                {hoveredCam && (
                  <g pointerEvents="none" className="transition-all duration-150" clipPath="url(#barnBoundsClip)">
                    {/* 1. Khung diện tích mặt sàn bao phủ trọn vẹn khu vực (floorRect) */}
                    {hoveredCam.installSpecs?.floorRect && (
                      <rect
                        x={hoveredCam.installSpecs.floorRect.x}
                        y={hoveredCam.installSpecs.floorRect.y}
                        width={hoveredCam.installSpecs.floorRect.width}
                        height={hoveredCam.installSpecs.floorRect.height}
                        rx="4"
                        fill="rgba(255, 255, 255, 0.04)"
                        stroke="rgba(255, 255, 255, 0.5)"
                        strokeWidth="1.5"
                        strokeDasharray="5 3"
                      />
                    )}

                    {/* 2. Chùm tia quang học Frustum khớp chuẩn góc xoay ống kính */}
                    <path
                      d={getClippedFrustumPath(hoveredCam)}
                      fill="url(#fovGlow)"
                      stroke="#ffffff"
                      strokeWidth="1.6"
                    />

                    {/* 3. Trục tâm quang học (Optical Axis Vector) */}
                    {(() => {
                      const rad = (hoveredCam.pos2d.dirAngle * Math.PI) / 180;
                      const rect = hoveredCam.installSpecs?.floorRect;
                      const len = barnType === 'housing'
                        ? (rect ? Math.min(rect.width * 0.85, 380) : 320)
                        : 160;
                      const tx = hoveredCam.pos2d.x + len * Math.cos(rad);
                      const ty = hoveredCam.pos2d.y + len * Math.sin(rad);
                      return (
                        <g>
                          <line
                            x1={hoveredCam.pos2d.x}
                            y1={hoveredCam.pos2d.y}
                            x2={tx}
                            y2={ty}
                            stroke="#ffffff"
                            strokeWidth="1.5"
                            strokeDasharray="4 3"
                            strokeLinecap="round"
                          />
                          <circle cx={tx} cy={ty} r="3" fill="#ffffff" />
                        </g>
                      );
                    })()}
                  </g>
                )}

                {/* ==================================================== */}
                {/* CAMERA CCTV NODES LAYER (HÌNH CAM THỰC TẾ + GÓC XOAY)*/}
                {/* ==================================================== */}
                {activeCameras.map((cam) => {
                  const isHovered = hoveredCam?.id === cam.id;
                  const isSelected = selectedCam?.id === cam.id;
                  return (
                    <g
                      key={cam.id}
                      transform={`translate(${cam.pos2d.x}, ${cam.pos2d.y})`}
                      onMouseEnter={() => setHoveredCam(cam)}
                      onMouseLeave={() => setHoveredCam(null)}
                      onClick={() => {
                        setSelectedCam(cam);
                        const camCows = getCowsForCamera(cam.id, cam.code);
                        if (camCows.length > 0) {
                          const priority = camCows.find(c => c.severity === 'critical') || camCows.find(c => c.severity === 'warning') || camCows[0];
                          setSelectedCowId(priority.id);
                        }
                      }}
                      className="cursor-pointer group"
                    >
                      {/* Vùng cảm ứng chuột mở rộng */}
                      <circle r="26" fill="transparent" />

                      {/* Radar beacon when selected */}
                      {isSelected && (
                        <>
                          <circle
                            r="32"
                            fill="rgba(255, 255, 255, 0.10)"
                            stroke="#ffffff"
                            strokeWidth="1.5"
                            strokeDasharray="4 3"
                            className="animate-spin"
                          />
                          <circle r="3.5" fill="#ffffff" className="animate-pulse" />
                        </>
                      )}

                      {/* Pulse ring on hover */}
                      {isHovered && !isSelected && (
                        <circle
                          r="28"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="1.5"
                          className="animate-ping"
                          opacity="0.4"
                        />
                      )}

                      {/* 1. Chân đế gắn cột thép / dầm nóc */}
                      <circle
                        r="6.5"
                        fill="#1a1a1a"
                        stroke="#525252"
                        strokeWidth="1.4"
                      />
                      <circle cx="-3" cy="-3" r="0.8" fill="#888888" />
                      <circle cx="3" cy="-3" r="0.8" fill="#888888" />
                      <circle cx="0" cy="3.5" r="0.8" fill="#888888" />
                      <circle
                        r="2.8"
                        fill="#2c2c2c"
                        stroke="#999999"
                        strokeWidth="0.8"
                      />

                      {/* 2. Cụm thân camera an ninh công nghiệp (Rotated by dirAngle - Đối xứng Top-down) */}
                      <g transform={`rotate(${cam.pos2d.dirAngle})`}>
                        {/* Khớp xoay chân đế */}
                        <rect
                          x="3"
                          y="-2"
                          width="6"
                          height="4"
                          rx="1"
                          fill="#4a4a4a"
                        />

                        {/* Thân camera hình trụ bo viền kỹ thuật (Đối xứng qua trục Y=0) */}
                        <rect
                          x="8"
                          y="-6.5"
                          width="22"
                          height="13"
                          rx="2"
                          fill={isHovered ? "#2b2b2b" : "#171717"}
                          stroke={isHovered ? "#ffffff" : "#6e6e6e"}
                          strokeWidth="1.2"
                          filter="drop-shadow(0 3px 6px rgba(0,0,0,0.9))"
                        />

                        {/* Vành bảo vệ phía ngoài đối xứng */}
                        <rect
                          x="14"
                          y="-7.5"
                          width="16"
                          height="15"
                          rx="1.5"
                          fill="none"
                          stroke={isHovered ? "#ffffff" : "#444444"}
                          strokeWidth="0.8"
                        />

                        {/* Vành mặt kính ống kính phía trước */}
                        <rect
                          x="30"
                          y="-5.5"
                          width="3.5"
                          height="11"
                          rx="1.2"
                          fill="#0a0a0a"
                          stroke={isHovered ? "#ffffff" : "#555555"}
                          strokeWidth="0.9"
                        />

                        {/* Thấu kính quang học trung tâm */}
                        <circle
                          cx="33.5"
                          cy="0"
                          r="2.6"
                          fill="#080808"
                          stroke="#333333"
                          strokeWidth="0.7"
                        />
                        <circle
                          cx="33.5"
                          cy="0"
                          r="1.4"
                          fill="#181818"
                        />

                        {/* Đèn LED hồng ngoại nhìn đêm đối xứng */}
                        <circle cx="32.5" cy="-3.5" r="0.6" fill="#888888" opacity="0.9" />
                        <circle cx="32.5" cy="3.5" r="0.6" fill="#888888" opacity="0.9" />

                        {/* Đèn LED báo trạng thái nguồn */}
                        <circle
                          cx="13"
                          cy="0"
                          r="1.2"
                          fill="#ffffff"
                        />
                      </g>

                      {/* 3. Tag nhãn Camera gọn gàng, căn theo thân cam, KHÔNG CHE CHỮ KHU VỰC */}
                      {(() => {
                        const isVertical = cam.pos2d.dirAngle === 90 || cam.pos2d.dirAngle === 270;
                        let tagOffsetX = 0;
                        let tagOffsetY = -18;
                        if (isVertical) {
                          tagOffsetX = 24;
                          tagOffsetY = 0;
                        } else {
                          const isPointingWest = cam.pos2d.dirAngle > 90 && cam.pos2d.dirAngle < 270;
                          tagOffsetX = isPointingWest ? 20 : -20;
                          tagOffsetY = cam.pos2d.y < 50 ? 18 : -18;
                        }
                        return (
                          <g transform={`translate(${tagOffsetX}, ${tagOffsetY})`}>
                            <rect
                              x="-23"
                              y="-8.5"
                              width="46"
                              height="17"
                              rx="8.5"
                              fill={isSelected ? "#ffffff" : isHovered ? "#2b2b2b" : "#141414"}
                              stroke={isSelected ? "#ffffff" : isHovered ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.25)"}
                              strokeWidth={isSelected ? 2 : isHovered ? 1.5 : 1.1}
                              filter="drop-shadow(0 3px 6px rgba(0,0,0,0.9))"
                            />
                            <circle
                              cx="-14"
                              cy="0"
                              r="2.2"
                              fill={isSelected ? "#000000" : isHovered ? "#ffffff" : "#a3a3a3"}
                              className={isHovered || isSelected ? "animate-pulse" : ""}
                            />
                            <text
                              x="3.5"
                              y="3"
                              textAnchor="middle"
                              fill={isSelected ? "#000000" : "#ffffff"}
                              fontSize="9"
                              fontWeight="800"
                              fontFamily="monospace"
                              letterSpacing="0.4px"
                            >
                              {cam.code}
                            </text>
                          </g>
                        );
                      })()}
                    </g>
                  );
                })}
              </svg>
            </div>

          {/* Thanh trạng thái nhỏ ở đáy sơ đồ 2D */}
          <div className="px-3 py-1 bg-[#0a0a0d] border-t border-white/[0.05] flex items-center justify-between text-[11px] font-mono text-neutral-400 shrink-0">
            <div className="flex items-center gap-2 truncate">
              {hoveredZone ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                  <span className="text-white font-bold uppercase">{hoveredZone.name}</span>
                  <span className="text-neutral-500">·</span>
                  <span className="text-neutral-300 truncate">{hoveredZone.dimensions}</span>
                </>
              ) : hoveredCam ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse shrink-0" />
                  <span className="text-white font-bold">{hoveredCam.code}</span>
                  <span className="text-neutral-500">·</span>
                  <span className="text-white font-sans">{hoveredCam.name}</span>
                  <span className="text-neutral-500">|</span>
                  <span className="text-neutral-400 truncate">{hoveredCam.installSpecs?.mountHeight} · Chúc {hoveredCam.installSpecs?.tiltAngle} · Phủ {hoveredCam.installSpecs?.coverageDim}</span>
                </>
              ) : selectedCam ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                  <span className="text-neutral-300">Đang chọn: <strong className="text-white font-mono">{selectedCam.code}</strong> ({selectedCam.name})</span>
                  <span className="text-neutral-600 hidden sm:inline">|</span>
                  <span className="text-neutral-500 text-[10.5px] hidden sm:inline">Click vào camera khác trên sơ đồ để chuyển góc quan sát</span>
                </>
              ) : null}
            </div>
            <span className="text-neutral-500 text-[10px] hidden md:inline shrink-0">
              {activeCameras.length} CAMERA AI · HÀNH LANG CỰ LY 27M & MÁNG NƯỚC CROSSOVER
            </span>
          </div>

        </div>

        {/* ========================================================== */}
        {/* KHỐI DƯỚI: 3 CỘT GIÁM SÁT THỜI GIAN THỰC & CHẨN ĐOÁN LÂM SÀNG */}
        {/* ========================================================== */}
        <div className="w-full grid grid-cols-12 gap-2.5 pb-2 shrink-0">
          
          {/* CỘT 1: DƯỚI TRÁI - CAMERA TRỰC TIẾP (4 COLS) */}
          <div className="col-span-12 lg:col-span-4 h-[440px] bg-[#101014] rounded-xl border border-white/[0.08] flex flex-col overflow-hidden shadow-lg">
            {/* Header Cột Trái */}
            <div className="px-3 py-2 bg-[#141418] border-b border-white/[0.06] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse shrink-0" />
                <span className="text-xs font-bold text-white font-mono uppercase truncate">
                  {selectedCam.code}: {selectedCam.name}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className="p-1 rounded bg-[#1e1e24] text-neutral-400 hover:text-white cursor-pointer transition-colors"
                  title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                >
                  {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-neutral-200">
                  1080P · 30FPS
                </span>
              </div>
            </div>

            {/* Video Player chuẩn CCTV công nghiệp */}
            <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden min-h-[200px]">
              <video
                key={selectedCam.id + selectedCam.streamUrl}
                src={selectedCam.streamUrl}
                autoPlay
                loop
                muted={isMuted}
                playsInline
                className="w-full h-full object-cover"
              />

              {/* HUD Header Overlay */}
              <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none z-10">
                <div className="px-2 py-0.5 rounded bg-black/80 backdrop-blur border border-white/10 text-[10px] font-mono text-white flex items-center gap-1.5 shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  <span>RTSP LIVE · CAMERA AI</span>
                </div>
                <div className="px-2 py-0.5 rounded bg-black/80 backdrop-blur border border-white/10 text-[10px] font-mono text-neutral-300">
                  ORIN NPU: 12ms · 94.8%
                </div>
              </div>

              {/* Target info bar at bottom of camera feed */}
              {activeCow && (
                <div className="absolute bottom-2 left-2 right-2 p-2 rounded bg-black/85 backdrop-blur border border-white/10 flex items-center justify-between text-xs font-mono pointer-events-none z-10 shadow-md">
                  <div className="flex items-center gap-2 truncate">
                    <span className="px-1.5 py-0.5 rounded bg-white text-black font-extrabold text-[10px]">
                      #{activeCow.id}
                    </span>
                    <span className="text-white text-[11px] font-bold truncate">
                      {activeCow.conditionTitle}
                    </span>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 ${
                    activeCow.severity === 'critical' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' :
                    activeCow.severity === 'warning' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' :
                    'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  }`}>
                    {activeCow.severity === 'critical' ? 'BỆNH' : activeCow.severity === 'warning' ? 'NGHI NGỜ' : 'ỔN ĐỊNH'}
                  </span>
                </div>
              )}
            </div>

            {/* Dải chuyển nhanh 16 Camera (Loại bỏ hoàn toàn scrollbar ngang thô) */}
            <div className="p-2 bg-[#0a0a0d] border-t border-white/[0.06] flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              <span className="text-[10px] font-mono text-neutral-400 shrink-0 font-bold mr-0.5">
                CAM:
              </span>
              {activeCameras.map((c) => {
                const isCurrent = selectedCam.id === c.id;
                const cCows = getCowsForCamera(c.id, c.code);
                const hasCrit = cCows.some(cow => cow.severity === 'critical');
                const hasWarn = cCows.some(cow => cow.severity === 'warning');

                return (
                  <button
                    key={c.id}
                    onClick={() => {
                      setSelectedCam(c);
                      const cows = getCowsForCamera(c.id, c.code);
                      if (cows.length > 0) {
                        const priority = cows.find(cow => cow.severity === 'critical') || cows.find(cow => cow.severity === 'warning') || cows[0];
                        setSelectedCowId(priority.id);
                      }
                    }}
                    className={`px-2 py-1 rounded text-[11px] font-mono font-bold transition-all cursor-pointer border flex items-center gap-1 shrink-0 ${
                      isCurrent
                        ? 'bg-white/20 text-white border-white/50 shadow-sm'
                        : 'bg-[#141418] hover:bg-[#1e1e24] text-neutral-300 border-white/[0.08]'
                    }`}
                    title={`${c.code}: ${c.name}`}
                  >
                    {hasCrit ? (
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                    ) : hasWarn ? (
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-neutral-600" />
                    )}
                    <span>{c.code}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* CỘT 2: DƯỚI GIỮA - THỐNG KÊ & DANH SÁCH BÒ TRONG CAM (4 COLS) */}
          <div className="col-span-12 lg:col-span-4 h-[440px] bg-[#101014] rounded-xl border border-white/[0.08] flex flex-col overflow-hidden shadow-lg">
            {/* Header Cột Giữa */}
            <div className="px-3 py-2 bg-[#141418] border-b border-white/[0.06] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white font-mono uppercase">
                  BÒ TRONG TẦM QUÉT
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-neutral-300">
                  {cowsInCam.length} CON
                </span>
              </div>
              <span className="text-[10px] font-mono text-neutral-400 truncate max-w-[150px]">
                {selectedCam.code}
              </span>
            </div>

            {/* Dải tổng hợp thông số sức khỏe trong camera */}
            <div className="px-3 py-2 bg-[#0c0c10] border-b border-white/[0.04] grid grid-cols-3 gap-2 shrink-0 text-center font-mono text-[11px]">
              <div className="p-1.5 rounded bg-rose-950/20 border border-rose-500/25">
                <div className="text-[9.5px] text-rose-400 uppercase font-bold">BỆNH</div>
                <div className="text-base font-bold text-rose-300 mt-0.5">
                  {cowsInCam.filter(c => c.severity === 'critical').length}
                </div>
              </div>
              <div className="p-1.5 rounded bg-amber-950/20 border border-amber-500/25">
                <div className="text-[9.5px] text-amber-400 uppercase font-bold">NGHI NGỜ</div>
                <div className="text-base font-bold text-amber-300 mt-0.5">
                  {cowsInCam.filter(c => c.severity === 'warning').length}
                </div>
              </div>
              <div className="p-1.5 rounded bg-emerald-950/20 border border-emerald-500/25">
                <div className="text-[9.5px] text-emerald-400 uppercase font-bold">ỔN ĐỊNH</div>
                <div className="text-base font-bold text-emerald-300 mt-0.5">
                  {cowsInCam.filter(c => c.severity === 'normal').length}
                </div>
              </div>
            </div>

            {/* Danh sách cá thể bò tinh gọn, không bị cắt đứt thẻ */}
            <div className="flex-1 p-2 space-y-1.5 overflow-y-auto no-scrollbar min-h-0">
              {cowsInCam.map((cow) => {
                const isTarget = activeCow?.id === cow.id;
                return (
                  <div
                    key={cow.id}
                    onClick={() => setSelectedCowId(cow.id)}
                    className={`p-2 rounded-lg border cursor-pointer transition-all ${
                      isTarget
                        ? 'bg-[#1e1e28] border-white/50 shadow-md translate-x-0.5'
                        : cow.severity === 'critical'
                        ? 'bg-[#161214] border-rose-500/30 hover:bg-[#1e1418] hover:border-rose-400/50'
                        : cow.severity === 'warning'
                        ? 'bg-[#161410] border-amber-500/30 hover:bg-[#1e1a12] hover:border-amber-400/50'
                        : 'bg-[#121216] border-white/[0.06] hover:bg-[#181820] hover:border-white/20'
                    }`}
                  >
                    {/* Hàng 1: Mã bò + RFID + Badge phân loại */}
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-xs text-white">
                          #{cow.id}
                        </span>
                        <span className="text-[9.5px] font-mono text-neutral-500">
                          {cow.rfidTag.slice(-6)}
                        </span>
                      </div>

                      <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold uppercase ${
                        cow.severity === 'critical'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          : cow.severity === 'warning'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      }`}>
                        {cow.severity === 'critical' ? 'BỆNH' : cow.severity === 'warning' ? 'NGHI NGỜ' : 'ỔN ĐỊNH'}
                      </span>
                    </div>

                    {/* Hàng 2: Triệu chứng & thông số cốt lõi */}
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-neutral-200 truncate pr-2">
                        {cow.conditionTitle}
                      </span>
                      <div className="flex items-center gap-1.5 text-[10.5px] font-mono shrink-0">
                        <span className={cow.bodyTemp > 39.5 ? 'text-rose-400 font-bold' : 'text-neutral-300'}>{cow.bodyTemp}°C</span>
                        <span className="text-neutral-600">·</span>
                        <span className={cow.locomotionScore > 2.5 ? 'text-amber-400 font-bold' : 'text-neutral-300'}>Điểm {cow.locomotionScore}</span>
                      </div>
                    </div>

                    {/* Hàng 3: Chi tiết rút gọn & Trạng thái soi */}
                    <div className="mt-1 pt-1 border-t border-white/[0.04] flex items-center justify-between text-[10px] text-neutral-400">
                      <span className="truncate pr-2">{cow.affectedPartLabel}</span>
                      {isTarget ? (
                        <span className="text-white font-bold font-mono text-[9.5px] flex items-center gap-0.5 shrink-0">
                          <span>ĐANG SOI</span>
                          <ArrowRight className="w-2.5 h-2.5 text-emerald-400" />
                        </span>
                      ) : (
                        <span className="text-neutral-500 hover:text-neutral-300 text-[9.5px] shrink-0 font-mono">
                          Soi AI ↗
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* CỘT 3: DƯỚI PHẢI - AI CHẨN ĐOÁN LÂM SÀNG & HÀNH ĐỘNG (4 COLS - KHÔNG CUỘN) */}
          <div className="col-span-12 lg:col-span-4 h-[440px] bg-[#101014] rounded-xl border border-white/[0.08] flex flex-col overflow-hidden shadow-lg">
            {/* Header Cột Phải */}
            <div className="px-3 py-2 bg-[#141418] border-b border-white/[0.06] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-bold text-white font-mono uppercase truncate">
                  AI CHẨN ĐOÁN: BÒ #{activeCow?.id}
                </span>
              </div>
              {activeCow && (
                <span className={`px-2 py-0.5 rounded text-[9.5px] font-mono font-bold uppercase shrink-0 ${
                  activeCow.severity === 'critical'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                    : activeCow.severity === 'warning'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                }`}>
                  {activeCow.conditionType === 'mastitis' ? 'CĂNG VÚ' : activeCow.conditionType === 'lameness' ? 'QUÈ MÓNG' : activeCow.conditionType === 'fever' ? 'SỐT CAO' : 'THEO DÕI'}
                </span>
              )}
            </div>

            {activeCow ? (
              <div className="flex-1 flex flex-col justify-between p-2.5 overflow-hidden min-h-0 gap-2">
                {/* Khung Video Phân tích AI bám sát cá thể */}
                <div className="relative h-[145px] bg-black rounded-lg overflow-hidden border border-white/10 shrink-0">
                  <video
                    key={activeCow.id + activeCow.cropVideoUrl}
                    src={activeCow.cropVideoUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />

                  {/* Khung ngắm CAD 4 góc technical */}
                  <div className="absolute inset-2 border border-white/20 rounded pointer-events-none">
                    <div className="absolute top-0 left-0 w-2.5 h-2.5 border-t-2 border-l-2 border-white" />
                    <div className="absolute top-0 right-0 w-2.5 h-2.5 border-t-2 border-r-2 border-white" />
                    <div className="absolute bottom-0 left-0 w-2.5 h-2.5 border-b-2 border-l-2 border-white" />
                    <div className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b-2 border-r-2 border-white" />
                  </div>

                  {/* Tag chỉ điểm thông số phân tích thị giác máy */}
                  <div className="absolute bottom-1.5 left-2 right-2 p-1 rounded bg-black/85 backdrop-blur border border-white/10 text-[10px] font-mono text-white flex items-center justify-between pointer-events-none">
                    <span className="font-bold truncate text-rose-300">
                      {activeCow.reticleCoords.label}
                    </span>
                    <span className="text-[9px] text-neutral-400 shrink-0 bg-white/10 px-1 py-0.2 rounded">
                      YOLO-VISION
                    </span>
                  </div>
                </div>

                {/* Chi tiết bệnh án lâm sàng & Khuyến nghị thú y */}
                <div className="p-2 rounded-lg bg-[#0e0e12] border border-white/[0.06] space-y-1.5 text-xs shrink-0">
                  <div className="leading-snug">
                    <span className="text-[9.5px] font-mono text-neutral-400 uppercase font-bold block">
                      CHẨN ĐOÁN LÂM SÀNG:
                    </span>
                    <p className="text-neutral-200 font-medium text-[11px] line-clamp-2">
                      {activeCow.conditionDetail}
                    </p>
                  </div>

                  <div className="pt-1 border-t border-white/[0.05] text-[10.5px] font-mono flex items-center justify-between">
                    <span className="text-neutral-400">Vị trí:</span>
                    <strong className="text-white truncate max-w-[220px]">{activeCow.affectedPartLabel}</strong>
                  </div>

                  <div className="pt-1 border-t border-white/[0.05] leading-snug">
                    <span className="text-[9.5px] font-mono text-amber-400 uppercase font-bold block">
                      KHUYẾN NGHỊ THÚ Y:
                    </span>
                    <p className="text-neutral-300 text-[10.5px] line-clamp-1">
                      {activeCow.suggestedAction}
                    </p>
                  </div>
                </div>

                {/* 4 Chỉ số sinh lý cốt lõi */}
                <div className="grid grid-cols-4 gap-1.5 text-center font-mono text-[10px] shrink-0">
                  <div className="p-1 rounded bg-[#16161c] border border-white/[0.04]">
                    <div className="text-neutral-500 text-[9px]">DÁNG ĐI</div>
                    <div className={`font-bold text-xs mt-0.5 ${activeCow.locomotionScore > 2.5 ? 'text-rose-400' : 'text-white'}`}>
                      {activeCow.locomotionScore}/5
                    </div>
                  </div>
                  <div className="p-1 rounded bg-[#16161c] border border-white/[0.04]">
                    <div className="text-neutral-500 text-[9px]">NHIỆT ĐỘ</div>
                    <div className={`font-bold text-xs mt-0.5 ${activeCow.bodyTemp > 39.5 ? 'text-rose-400' : 'text-white'}`}>
                      {activeCow.bodyTemp}°C
                    </div>
                  </div>
                  <div className="p-1 rounded bg-[#16161c] border border-white/[0.04]">
                    <div className="text-neutral-500 text-[9px]">NHAI LẠI</div>
                    <div className="font-bold text-xs mt-0.5 text-white">
                      {activeCow.ruminationMin}p
                    </div>
                  </div>
                  <div className="p-1 rounded bg-[#16161c] border border-white/[0.04]">
                    <div className="text-neutral-500 text-[9px]">SỮA/NGÀY</div>
                    <div className="font-bold text-xs mt-0.5 text-white">
                      {activeCow.dailyMilkKg}L
                    </div>
                  </div>
                </div>

                {/* 2 Nút hành động thực thi tức thời (Monochrome tối giản) */}
                <div className="grid grid-cols-2 gap-2 shrink-0">
                  <button
                    onClick={() => showActionToast(`Đã ghi nhận yêu cầu khám thú y cho Bò #${activeCow.id}!`)}
                    className="py-2 px-2 rounded bg-white hover:bg-neutral-200 text-black text-[11px] font-mono font-bold transition-all shadow cursor-pointer text-center"
                  >
                    YÊU CẦU THÚ Y KHÁM
                  </button>
                  <button
                    onClick={() => showActionToast(`Đã chuyển Bò #${activeCow.id} vào danh sách theo dõi ô T-02!`)}
                    className="py-2 px-2 rounded bg-white/[0.08] hover:bg-white/[0.15] text-white border border-white/20 text-[11px] font-mono font-bold transition-all shadow cursor-pointer text-center"
                  >
                    CHUYỂN Ô BỆNH XÁ T-02
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs font-mono text-neutral-500">
                Chưa chọn cá thể bò nào
              </div>
            )}
          </div>

        </div>

      </div>

      {/* Floating Action Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl bg-[#141418]/95 backdrop-blur-xl border border-white/20 text-white text-xs font-mono shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>{toastMsg}</span>
        </div>
      )}

    </div>
  );
}
