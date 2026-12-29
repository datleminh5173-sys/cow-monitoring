import React, { useState, useEffect, useMemo } from 'react';
import {
  Droplets,
  Play,
  Pause,
  Eye,
  EyeOff,
  Sliders,
  Thermometer,
  Wind,
  CheckCircle2,
  Power,
  RefreshCw,
  Video,
  Activity,
} from 'lucide-react';

interface BarnMistingCamViewProps {
  theme?: 'dark' | 'light';
  onDispatchAction?: (msg: string) => void;
}

interface MistingZone {
  id: string;
  valveCode: string;
  label: string;
  x: number; // %
  y: number; // %
  w: number; // %
  h: number; // %
  occupied: boolean;
  cowCount: number;
  manualOverride: 'auto' | 'force_on' | 'force_off';
  tempC: number;
  flowLpm: number;
}

interface BarnCameraPreset {
  id: string;
  name: string;
  location: string;
  videoUrl: string;
  initialZones: MistingZone[];
}

const BARN_CAMERAS: BarnCameraPreset[] = [
  {
    id: 'CAM-CH01',
    name: 'Cam Chuồng 01 · Dãy Bắc',
    location: 'Chuồng Nuôi B-01 · Khu đệm nằm & rào ăn',
    videoUrl: '/media/cbvd5_housing_barn.mp4',
    initialZones: [
      { id: 'z1', valveCode: 'VAN-01', label: 'Ô 1 · Rào ăn Bắc', x: 4, y: 18, w: 29, h: 30, occupied: true, cowCount: 3, manualOverride: 'auto', tempC: 31.4, flowLpm: 4.8 },
      { id: 'z2', valveCode: 'VAN-02', label: 'Ô 2 · Rào ăn Giữa', x: 35.5, y: 18, w: 29, h: 30, occupied: false, cowCount: 0, manualOverride: 'auto', tempC: 29.8, flowLpm: 0 },
      { id: 'z3', valveCode: 'VAN-03', label: 'Ô 3 · Rào ăn Nam', x: 67, y: 18, w: 29, h: 30, occupied: true, cowCount: 2, manualOverride: 'auto', tempC: 31.1, flowLpm: 4.5 },
      { id: 'z4', valveCode: 'VAN-04', label: 'Ô 4 · Đệm nằm Tây', x: 4, y: 53, w: 29, h: 33, occupied: false, cowCount: 0, manualOverride: 'auto', tempC: 29.5, flowLpm: 0 },
      { id: 'z5', valveCode: 'VAN-05', label: 'Ô 5 · Đệm nằm Giữa', x: 35.5, y: 53, w: 29, h: 33, occupied: true, cowCount: 4, manualOverride: 'auto', tempC: 32.0, flowLpm: 5.2 },
      { id: 'z6', valveCode: 'VAN-06', label: 'Ô 6 · Đệm nằm Đông', x: 67, y: 53, w: 29, h: 33, occupied: false, cowCount: 0, manualOverride: 'auto', tempC: 29.2, flowLpm: 0 },
    ],
  },
  {
    id: 'CAM-CH02',
    name: 'Cam Chuồng 02 · Máng ăn TMR',
    location: 'Chuồng Nuôi B-01 · Dọc máng ăn',
    videoUrl: '/media/cbvd5_feedline.mp4',
    initialZones: [
      { id: 'f1', valveCode: 'VAN-07', label: 'Ô 7 · Máng 1-4', x: 5, y: 20, w: 28, h: 58, occupied: true, cowCount: 3, manualOverride: 'auto', tempC: 31.6, flowLpm: 4.9 },
      { id: 'f2', valveCode: 'VAN-08', label: 'Ô 8 · Máng 5-8', x: 36, y: 20, w: 28, h: 58, occupied: true, cowCount: 2, manualOverride: 'auto', tempC: 31.2, flowLpm: 4.6 },
      { id: 'f3', valveCode: 'VAN-09', label: 'Ô 9 · Máng 9-12', x: 67, y: 20, w: 28, h: 58, occupied: false, cowCount: 0, manualOverride: 'auto', tempC: 29.4, flowLpm: 0 },
    ],
  },
  {
    id: 'CAM-CH03',
    name: 'Cam Chuồng 03 · Khu nghỉ mát',
    location: 'Chuồng Nuôi B-02 · Dãy quạt & phun sương',
    videoUrl: '/media/cbvd_extracted/1.mp4',
    initialZones: [
      { id: 'r1', valveCode: 'VAN-10', label: 'Ô 10 · Chờ vắt A', x: 6, y: 22, w: 41, h: 56, occupied: true, cowCount: 5, manualOverride: 'auto', tempC: 32.3, flowLpm: 5.5 },
      { id: 'r2', valveCode: 'VAN-11', label: 'Ô 11 · Chờ vắt B', x: 53, y: 22, w: 41, h: 56, occupied: false, cowCount: 0, manualOverride: 'auto', tempC: 29.7, flowLpm: 0 },
    ],
  },
];

export default function BarnMistingCamView({ theme = 'light', onDispatchAction }: BarnMistingCamViewProps) {
  const isLight = theme === 'light';
  const [selectedCamId, setSelectedCamId] = useState<string>(BARN_CAMERAS[0].id);
  const [zonesByCam, setZonesByCam] = useState<Record<string, MistingZone[]>>(() => {
    const map: Record<string, MistingZone[]> = {};
    BARN_CAMERAS.forEach((c) => {
      map[c.id] = c.initialZones.map((z) => ({ ...z }));
    });
    return map;
  });

  const [autoMode, setAutoMode] = useState<boolean>(true);
  const [showZones, setShowZones] = useState<boolean>(true);
  const [isSimulating, setIsSimulating] = useState<boolean>(true);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);

  const activeCam = useMemo(
    () => BARN_CAMERAS.find((c) => c.id === selectedCamId) || BARN_CAMERAS[0],
    [selectedCamId]
  );

  const zones = zonesByCam[activeCam.id] || [];

  const isValveOn = (z: MistingZone): boolean => {
    if (z.manualOverride === 'force_on') return true;
    if (z.manualOverride === 'force_off') return false;
    return autoMode && z.occupied;
  };

  // Auto-simulate cow movement entering/exiting valve zones
  useEffect(() => {
    if (!isSimulating) return;
    const timer = window.setInterval(() => {
      setZonesByCam((prev) => {
        const list = prev[activeCam.id] || [];
        if (list.length === 0) return prev;
        const idx = Math.floor(Math.random() * list.length);
        const updated = list.map((z, i) => {
          if (i !== idx) return z;
          const nextOcc = !z.occupied;
          return {
            ...z,
            occupied: nextOcc,
            cowCount: nextOcc ? Math.floor(Math.random() * 4) + 1 : 0,
            tempC: Number((nextOcc ? 30.8 + Math.random() * 1.8 : 28.8 + Math.random() * 1.1).toFixed(1)),
            flowLpm: nextOcc ? Number((4.2 + Math.random() * 1.4).toFixed(1)) : 0,
          };
        });
        return { ...prev, [activeCam.id]: updated };
      });
    }, 3600);
    return () => window.clearInterval(timer);
  }, [isSimulating, activeCam.id]);

  const toggleZoneOccupancy = (zoneId: string) => {
    setZonesByCam((prev) => {
      const updated = (prev[activeCam.id] || []).map((z) => {
        if (z.id !== zoneId) return z;
        const nextOcc = !z.occupied;
        const msg = nextOcc
          ? `Phát hiện bò vào ${z.label} -> ${autoMode && z.manualOverride !== 'force_off' ? `Tự động BẬT ${z.valveCode}` : 'Chờ lệnh van'}`
          : `Không còn bò trong ${z.label} -> ${autoMode && z.manualOverride !== 'force_on' ? `Tự động TẮT ${z.valveCode}` : 'Giữ nguyên trạng thái'}`;
        onDispatchAction?.(msg);
        return {
          ...z,
          occupied: nextOcc,
          cowCount: nextOcc ? Math.max(1, z.cowCount || 2) : 0,
          tempC: nextOcc ? 31.5 : 29.4,
          flowLpm: nextOcc ? 4.8 : 0,
        };
      });
      return { ...prev, [activeCam.id]: updated };
    });
  };

  const setValveOverride = (zoneId: string, mode: 'auto' | 'force_on' | 'force_off') => {
    setZonesByCam((prev) => {
      const updated = (prev[activeCam.id] || []).map((z) => {
        if (z.id !== zoneId) return z;
        const label =
          mode === 'auto' ? 'Tự động (AI)' : mode === 'force_on' ? 'Cưỡng bức BẬT' : 'Cưỡng bức TẮT';
        onDispatchAction?.(`${z.valveCode} (${z.label}): ${label}`);
        return { ...z, manualOverride: mode };
      });
      return { ...prev, [activeCam.id]: updated };
    });
  };

  const activeValvesCount = zones.filter((z) => isValveOn(z)).length;
  const totalCowsInZones = zones.reduce((acc, z) => acc + z.cowCount, 0);
  const totalFlow = zones.reduce((acc, z) => acc + (isValveOn(z) ? z.flowLpm || 4.8 : 0), 0);
  const waterSavedPct = zones.length > 0 ? Math.round(((zones.length - activeValvesCount) / zones.length) * 100) : 0;

  return (
    <div className={`flex-1 flex flex-col overflow-hidden ${isLight ? 'bg-[#f4f6f9] text-slate-900' : 'bg-[#0f0f11] text-neutral-100'}`}>
      {/* Top Toolbar */}
      <div className={`px-5 py-3 border-b flex flex-wrap items-center justify-between gap-3 shrink-0 ${isLight ? 'bg-white border-slate-200' : 'bg-[#171717] border-[#262626]'}`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${isLight ? 'bg-cyan-50 text-cyan-700 border border-cyan-200' : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'}`}>
            <Droplets className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className={`text-[15px] font-semibold leading-tight truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
              Cam Chuồng · Phun Sương Làm Mát Tự Động
            </h1>
            <p className={`text-[12px] truncate ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
              Khoanh vùng ô van trực tiếp — có bò bước vào ô nào sẽ tự động mở van phun sương ô đó
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAutoMode((v) => !v);
              onDispatchAction?.(!autoMode ? 'Đã bật chế độ Tự động phun sương theo AI' : 'Đã chuyển sang chế độ Điều khiển thủ công');
            }}
            className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border flex items-center gap-1.5 cursor-pointer transition-colors ${
              autoMode
                ? (isLight ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40')
                : (isLight ? 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50' : 'bg-[#232323] text-neutral-300 border-[#333333]')
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{autoMode ? 'Auto AI: BẬT' : 'Auto AI: TẮT'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowZones((v) => !v)}
            className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border flex items-center gap-1.5 cursor-pointer transition-colors ${
              isLight ? 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50' : 'bg-[#232323] text-neutral-200 border-[#333333] hover:bg-[#2a2a2a]'
            }`}
          >
            {showZones ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{showZones ? 'Hiện ô van' : 'Ẩn ô van'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSimulating((v) => !v)}
            className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border flex items-center gap-1.5 cursor-pointer transition-colors ${
              isSimulating
                ? (isLight ? 'bg-cyan-50 text-cyan-700 border-cyan-200' : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30')
                : (isLight ? 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50' : 'bg-[#232323] text-neutral-300 border-[#333333]')
            }`}
          >
            {isSimulating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isSimulating ? 'Đang mô phỏng' : 'Mô phỏng'}</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left: Live Camera Feed with Pre-drawn Misting Valve Zones */}
        <div className="flex-1 flex flex-col p-4 gap-3 overflow-y-auto min-w-0">
          {/* Camera Selector Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {BARN_CAMERAS.map((cam) => {
              const active = cam.id === activeCam.id;
              return (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => {
                    setSelectedCamId(cam.id);
                    setSelectedZoneId(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border flex items-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? (isLight ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-900 border-white')
                      : (isLight ? 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50' : 'bg-[#1b1b1e] text-neutral-300 border-[#2c2c32] hover:bg-[#252529]')
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>{cam.name}</span>
                </button>
              );
            })}
          </div>

          {/* Interactive Video Frame */}
          <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black border border-slate-300/40 shadow-lg select-none">
            <video
              key={activeCam.videoUrl}
              src={activeCam.videoUrl}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />

            {/* Top-left Camera HUD */}
            <div className="camera-hud absolute top-3 left-3 px-2.5 py-1 rounded-md text-[11px] font-mono flex items-center gap-2 pointer-events-none z-20">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{activeCam.id}</span>
              <span className="text-white/50">|</span>
              <span className="text-white/80">{activeCam.location}</span>
            </div>

            <div className="camera-hud absolute top-3 right-3 px-2.5 py-1 rounded-md text-[11px] font-mono pointer-events-none z-20">
              Nhấn trực tiếp vào ô để thử bò vào/ra
            </div>

            {/* Pre-drawn Misting Valve Zone Overlays */}
            {showZones &&
              zones.map((z) => {
                const spraying = isValveOn(z);
                const selected = selectedZoneId === z.id;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => {
                      setSelectedZoneId(z.id);
                      toggleZoneOccupancy(z.id);
                    }}
                    style={{
                      left: `${z.x}%`,
                      top: `${z.y}%`,
                      width: `${z.w}%`,
                      height: `${z.h}%`,
                      backgroundColor: spraying
                        ? 'rgba(6, 182, 212, 0.24)'
                        : z.occupied
                          ? 'rgba(245, 158, 11, 0.16)'
                          : 'rgba(15, 23, 42, 0.14)',
                    }}
                    className={`absolute rounded-lg border-2 transition-all duration-300 cursor-pointer text-left flex flex-col justify-between p-2 group z-10 ${
                      spraying
                        ? 'border-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.45),inset_0_0_32px_rgba(165,243,252,0.3)]'
                        : z.occupied
                          ? 'border-amber-300 border-dashed'
                          : 'border-white/55 border-dashed hover:border-white'
                    } ${selected ? 'ring-2 ring-white/80' : ''}`}
                    title="Nhấn để bật/tắt trạng thái có bò trong ô"
                  >
                    {/* Subtle mist droplet animation layer when spraying */}
                    {spraying && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-md opacity-45 animate-pulse"
                        style={{
                          backgroundImage:
                            'radial-gradient(circle at 20% 25%, rgba(224,242,254,0.8) 0 2px, transparent 3px), radial-gradient(circle at 60% 40%, rgba(224,242,254,0.75) 0 2px, transparent 3px), radial-gradient(circle at 80% 70%, rgba(224,242,254,0.7) 0 2px, transparent 3px), radial-gradient(circle at 35% 75%, rgba(224,242,254,0.75) 0 2px, transparent 3px)',
                        }}
                      />
                    )}

                    {/* Zone Header Badge */}
                    <div className="relative z-10 flex items-center justify-between gap-1 w-full">
                      <span
                        className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold tracking-wide"
                        style={{
                          backgroundColor: spraying ? '#0891b2' : 'rgba(15,23,42,0.78)',
                          color: '#ffffff',
                        }}
                      >
                        {z.valveCode}
                      </span>
                      <span
                        className="px-1.5 py-0.5 rounded text-[10px] font-medium flex items-center gap-1"
                        style={{
                          backgroundColor: spraying ? 'rgba(8,145,178,0.92)' : 'rgba(15,23,42,0.72)',
                          color: spraying ? '#ecfeff' : '#e2e8f0',
                        }}
                      >
                        {spraying ? (
                          <>
                            <Droplets className="w-3 h-3" />
                            <span>ĐANG PHUN</span>
                          </>
                        ) : (
                          <span>Chờ</span>
                        )}
                      </span>
                    </div>

                    {/* Zone Footer Info */}
                    <div className="relative z-10 flex items-end justify-between gap-1 w-full">
                      <div
                        className="px-1.5 py-0.5 rounded text-[10px] font-medium truncate"
                        style={{ backgroundColor: 'rgba(15,23,42,0.76)', color: '#f8fafc' }}
                      >
                        {z.label}
                      </div>
                      <div
                        className="px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums shrink-0"
                        style={{
                          backgroundColor: z.occupied ? 'rgba(217,119,6,0.9)' : 'rgba(15,23,42,0.7)',
                          color: '#ffffff',
                        }}
                      >
                        {z.cowCount} bò · {z.tempC}°C
                      </div>
                    </div>
                  </button>
                );
              })}
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className={`rounded-xl p-3 border ${isLight ? 'bg-white border-slate-200' : 'bg-[#171717] border-[#262626]'}`}>
              <div className={`text-[11px] flex items-center gap-1.5 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                <Droplets className="w-3.5 h-3.5 text-cyan-500" />
                <span>Van đang phun</span>
              </div>
              <div className="mt-1 text-xl font-semibold font-mono tabular-nums">
                {activeValvesCount} <span className={`text-xs font-normal ${isLight ? 'text-slate-400' : 'text-neutral-500'}`}>/ {zones.length} van</span>
              </div>
            </div>

            <div className={`rounded-xl p-3 border ${isLight ? 'bg-white border-slate-200' : 'bg-[#171717] border-[#262626]'}`}>
              <div className={`text-[11px] flex items-center gap-1.5 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                <Activity className="w-3.5 h-3.5 text-amber-500" />
                <span>Bò trong ô van</span>
              </div>
              <div className="mt-1 text-xl font-semibold font-mono tabular-nums">
                {totalCowsInZones} <span className={`text-xs font-normal ${isLight ? 'text-slate-400' : 'text-neutral-500'}`}>con</span>
              </div>
            </div>

            <div className={`rounded-xl p-3 border ${isLight ? 'bg-white border-slate-200' : 'bg-[#171717] border-[#262626]'}`}>
              <div className={`text-[11px] flex items-center gap-1.5 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                <Wind className="w-3.5 h-3.5 text-emerald-500" />
                <span>Lưu lượng nước</span>
              </div>
              <div className="mt-1 text-xl font-semibold font-mono tabular-nums">
                {totalFlow.toFixed(1)} <span className={`text-xs font-normal ${isLight ? 'text-slate-400' : 'text-neutral-500'}`}>L/phút</span>
              </div>
            </div>

            <div className={`rounded-xl p-3 border ${isLight ? 'bg-white border-slate-200' : 'bg-[#171717] border-[#262626]'}`}>
              <div className={`text-[11px] flex items-center gap-1.5 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>Tiết kiệm nước</span>
              </div>
              <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-emerald-600">
                {waterSavedPct}%
              </div>
            </div>
          </div>
        </div>

        {/* Right: Valve Zone Control Panel */}
        <aside className={`w-full lg:w-[340px] border-t lg:border-t-0 lg:border-l flex flex-col shrink-0 overflow-hidden ${isLight ? 'bg-white border-slate-200' : 'bg-[#171717] border-[#262626]'}`}>
          <div className={`px-4 py-3 border-b flex items-center justify-between ${isLight ? 'border-slate-200' : 'border-[#262626]'}`}>
            <div className="flex items-center gap-2">
              <Sliders className={`w-4 h-4 ${isLight ? 'text-slate-600' : 'text-neutral-400'}`} />
              <span className="text-[13px] font-semibold">Danh sách ô van phun sương</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setZonesByCam((prev) => ({
                  ...prev,
                  [activeCam.id]: (prev[activeCam.id] || []).map((z) => ({ ...z, manualOverride: 'auto' })),
                }));
                onDispatchAction?.('Đã đưa toàn bộ van về chế độ Tự động (AI)');
              }}
              className={`text-[11px] flex items-center gap-1 cursor-pointer ${isLight ? 'text-cyan-700 hover:text-cyan-900' : 'text-cyan-400 hover:text-cyan-300'}`}
            >
              <RefreshCw className="w-3 h-3" />
              <span>Reset Auto</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {zones.map((z) => {
              const spraying = isValveOn(z);
              return (
                <div
                  key={z.id}
                  className={`rounded-xl p-3 border transition-colors ${
                    spraying
                      ? (isLight ? 'bg-cyan-50/70 border-cyan-300' : 'bg-cyan-500/10 border-cyan-500/40')
                      : (isLight ? 'bg-slate-50/60 border-slate-200' : 'bg-[#1e1e21] border-[#2c2c32]')
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className={`font-mono text-[11px] font-bold px-1.5 py-0.5 rounded ${spraying ? 'bg-cyan-600 text-white' : (isLight ? 'bg-slate-200 text-slate-700' : 'bg-[#2a2a30] text-neutral-300')}`}>
                          {z.valveCode}
                        </span>
                        <span className="text-[12.5px] font-medium">{z.label}</span>
                      </div>
                      <div className={`mt-1.5 flex items-center gap-3 text-[11px] font-mono ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
                        <span>{z.occupied ? `Có ${z.cowCount} bò` : 'Ô trống'}</span>
                        <span className="flex items-center gap-1">
                          <Thermometer className="w-3 h-3 text-amber-500" />
                          {z.tempC}°C
                        </span>
                        <span>{spraying ? `${z.flowLpm || 4.8} L/p` : '0 L/p'}</span>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold shrink-0 ${
                        spraying
                          ? (isLight ? 'bg-cyan-100 text-cyan-800 border border-cyan-200' : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30')
                          : (isLight ? 'bg-slate-200/70 text-slate-600' : 'bg-[#2a2a30] text-neutral-400')
                      }`}
                    >
                      {spraying ? 'ĐANG PHUN' : 'TẮT'}
                    </span>
                  </div>

                  {/* Quick Valve Controls */}
                  <div className="mt-2.5 pt-2 border-t border-slate-200/60 dark:border-white/10 grid grid-cols-3 gap-1.5 text-[11px]">
                    {[
                      { id: 'auto', label: 'Tự động' },
                      { id: 'force_on', label: 'Bật van' },
                      { id: 'force_off', label: 'Tắt van' },
                    ].map((opt) => {
                      const active = z.manualOverride === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setValveOverride(z.id, opt.id as any)}
                          className={`py-1 rounded-md font-medium border transition-colors cursor-pointer ${
                            active
                              ? (opt.id === 'force_on'
                                  ? 'bg-cyan-600 text-white border-cyan-600'
                                  : opt.id === 'force_off'
                                    ? 'bg-rose-600 text-white border-rose-600'
                                    : (isLight ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-900 border-white'))
                              : (isLight ? 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100' : 'bg-[#232327] text-neutral-300 border-[#333339] hover:bg-[#2c2c32]')
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
