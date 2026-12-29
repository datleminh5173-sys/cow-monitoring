import React, { useState, useMemo } from 'react';
import {
  ScanSearch,
  Video,
  Tag,
  AlertTriangle,
  CheckCircle2,
  Stethoscope,
  Activity,
  ShieldCheck,
  ChevronRight,
  Thermometer,
} from 'lucide-react';

interface CorridorAiCamViewProps {
  theme?: 'dark' | 'light';
  onDispatchAction?: (msg: string) => void;
  onSelectCow?: (cowId: string) => void;
}

interface CorridorCameraPreset {
  id: string;
  name: string;
  location: string;
  videoUrl: string;
  purpose: string;
}

interface DetectedCorridorCow {
  id: string;
  cowId: string;
  rfid: string;
  method: 'Re-ID vân lông' | 'Thẻ tai OCR' | 'RFID + Vision';
  confidence: number;
  camId: string;
  timestamp: string;
  severity: 'critical' | 'warning' | 'normal';
  diagnosis: string;
  scoreLabel: string;
  tempC: number;
  box: { x: number; y: number; w: number; h: number };
}

const CORRIDOR_CAMERAS: CorridorCameraPreset[] = [
  {
    id: 'CAM-HL01',
    name: 'Cam Hành Lang 01 · Nhận diện tổng hợp',
    location: 'Hành lang chính · Lối ra mâm xoay 72 chỗ',
    videoUrl: '/media/cow_ai_all_in_one_real.mp4',
    purpose: 'Nhận diện bệnh (dáng đi, sốt, viêm vú) + định danh cá thể',
  },
  {
    id: 'CAM-HL02',
    name: 'Cam Hành Lang 02 · Chấm dáng đi',
    location: 'Lối cào phân phía Nam · Cổng kiểm tra móng',
    videoUrl: '/media/demo_pose_cow.mp4',
    purpose: 'Phân tích khung xương Pose phát hiện khập khiễng Sprecher',
  },
  {
    id: 'CAM-HL03',
    name: 'Cam Hành Lang 03 · Đọc thẻ tai OCR',
    location: 'Cổng phân luồng thú y · Cửa vào Chuồng B-01',
    videoUrl: '/media/demo_eartag.mp4',
    purpose: 'Định danh tự động qua thẻ tai & khớp hồ sơ sức khỏe',
  },
];

const DETECTED_COWS: DetectedCorridorCow[] = [
  {
    id: 'det-1',
    cowId: 'VN-8842',
    rfid: '9820004128842',
    method: 'RFID + Vision',
    confidence: 98.6,
    camId: 'CAM-HL01',
    timestamp: '08:42:15',
    severity: 'critical',
    diagnosis: 'Khập khiễng độ 4 · Nghi tổn thương móng chi sau phải',
    scoreLabel: 'Sprecher 4/5',
    tempC: 39.4,
    box: { x: 14, y: 24, w: 30, h: 48 },
  },
  {
    id: 'det-2',
    cowId: 'VN-4410',
    rfid: '9820004124410',
    method: 'Re-ID vân lông',
    confidence: 96.2,
    camId: 'CAM-HL01',
    timestamp: '08:41:52',
    severity: 'warning',
    diagnosis: 'Nghi viêm vú sớm · Nhiệt độ bầu vú tăng +1.6°C',
    scoreLabel: 'Mastitis Risk 78%',
    tempC: 39.8,
    box: { x: 52, y: 28, w: 28, h: 44 },
  },
  {
    id: 'det-3',
    cowId: 'VN-6128',
    rfid: '9820004126128',
    method: 'Thẻ tai OCR',
    confidence: 97.4,
    camId: 'CAM-HL02',
    timestamp: '08:40:18',
    severity: 'warning',
    diagnosis: 'Dáng đi hơi gù lưng · Theo dõi tái kiểm tra',
    scoreLabel: 'Sprecher 3/5',
    tempC: 38.9,
    box: { x: 26, y: 22, w: 40, h: 52 },
  },
  {
    id: 'det-4',
    cowId: 'VN-3095',
    rfid: '9820004123095',
    method: 'Re-ID vân lông',
    confidence: 99.1,
    camId: 'CAM-HL03',
    timestamp: '08:39:44',
    severity: 'normal',
    diagnosis: 'Khỏe mạnh · Dáng đi ổn định, thân nhiệt bình thường',
    scoreLabel: 'Sprecher 1/5',
    tempC: 38.4,
    box: { x: 30, y: 25, w: 34, h: 50 },
  },
  {
    id: 'det-5',
    cowId: 'VN-7214',
    rfid: '9820004127214',
    method: 'Thẻ tai OCR',
    confidence: 95.8,
    camId: 'CAM-HL01',
    timestamp: '08:38:09',
    severity: 'normal',
    diagnosis: 'Khỏe mạnh · Đã xác thực vân lông trùng khớp hồ sơ',
    scoreLabel: 'Sprecher 1/5',
    tempC: 38.5,
    box: { x: 64, y: 30, w: 22, h: 38 },
  },
];

export default function CorridorAiCamView({
  theme = 'light',
  onDispatchAction,
  onSelectCow,
}: CorridorAiCamViewProps) {
  const isLight = theme === 'light';
  const [selectedCamId, setSelectedCamId] = useState<string>(CORRIDOR_CAMERAS[0].id);
  const [statusFilter, setStatusFilter] = useState<'all' | 'sick' | 'normal'>('all');
  const [focusedDetId, setFocusedDetId] = useState<string>(DETECTED_COWS[0].id);

  const activeCam = useMemo(
    () => CORRIDOR_CAMERAS.find((c) => c.id === selectedCamId) || CORRIDOR_CAMERAS[0],
    [selectedCamId]
  );

  const filteredDetections = useMemo(() => {
    return DETECTED_COWS.filter((d) => {
      if (statusFilter === 'sick') return d.severity !== 'normal';
      if (statusFilter === 'normal') return d.severity === 'normal';
      return true;
    });
  }, [statusFilter]);

  const camBoxes = useMemo(
    () => DETECTED_COWS.filter((d) => d.camId === activeCam.id),
    [activeCam.id]
  );

  const sickCount = DETECTED_COWS.filter((d) => d.severity !== 'normal').length;

  return (
    <div className={`flex-1 flex flex-col overflow-hidden ${isLight ? 'bg-[#f4f6f9] text-slate-900' : 'bg-[#0f0f11] text-neutral-100'}`}>
      {/* Top Toolbar */}
      <div className={`px-5 py-3 border-b flex flex-wrap items-center justify-between gap-3 shrink-0 ${isLight ? 'bg-white border-slate-200' : 'bg-[#171717] border-[#262626]'}`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${isLight ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'}`}>
            <ScanSearch className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className={`text-[15px] font-semibold leading-tight truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
              Cam Hành Lang · Nhận Diện Bệnh & Định Danh Bò
            </h1>
            <p className={`text-[12px] truncate ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
              Phát hiện sớm khập khiễng, viêm vú, sốt cao và tự động khớp thẻ tai / Re-ID vân lông
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[12px]">
          <span className={`px-2.5 py-1 rounded-full font-medium border ${isLight ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-rose-500/15 text-rose-300 border-rose-500/30'}`}>
            {sickCount} cá thể cần kiểm tra
          </span>
          <span className={`px-2.5 py-1 rounded-full font-mono border ${isLight ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'}`}>
            Re-ID YOLO26s · Active
          </span>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left: Live Corridor AI Video */}
        <div className="flex-1 flex flex-col p-4 gap-3 overflow-y-auto min-w-0">
          {/* Camera Selector Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {CORRIDOR_CAMERAS.map((cam) => {
              const active = cam.id === activeCam.id;
              return (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => setSelectedCamId(cam.id)}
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

          {/* Video Frame with AI Bounding Boxes */}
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

            <div className="camera-hud absolute top-3 left-3 px-2.5 py-1 rounded-md text-[11px] font-mono flex items-center gap-2 pointer-events-none z-20">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{activeCam.id}</span>
              <span className="text-white/50">|</span>
              <span className="text-white/80">{activeCam.location}</span>
            </div>

            {camBoxes.map((d) => {
              const isCrit = d.severity === 'critical';
              const isWarn = d.severity === 'warning';
              const focused = focusedDetId === d.id;
              const borderCol = isCrit ? '#fb7185' : isWarn ? '#fbbf24' : '#34d399';
              const badgeBg = isCrit ? '#be123c' : isWarn ? '#b45309' : '#047857';

              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setFocusedDetId(d.id);
                    onDispatchAction?.(`Đang theo dõi cá thể ${d.cowId} · ${d.scoreLabel}`);
                  }}
                  style={{
                    left: `${d.box.x}%`,
                    top: `${d.box.y}%`,
                    width: `${d.box.w}%`,
                    height: `${d.box.h}%`,
                    borderColor: borderCol,
                    backgroundColor: focused ? 'rgba(255,255,255,0.08)' : 'transparent',
                  }}
                  className="absolute border-2 rounded-md cursor-pointer transition-all z-10 flex flex-col justify-start items-start"
                >
                  <span
                    style={{ backgroundColor: badgeBg, color: '#ffffff' }}
                    className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-br-md shadow"
                  >
                    {d.cowId} · {d.confidence}%
                  </span>
                </button>
              );
            })}
          </div>

          {/* Info strip */}
          <div className={`rounded-xl px-4 py-3 border flex flex-wrap items-center justify-between gap-2 text-[12px] ${isLight ? 'bg-white border-slate-200' : 'bg-[#171717] border-[#262626]'}`}>
            <span className={isLight ? 'text-slate-600' : 'text-neutral-300'}>
              <strong>Chức năng camera:</strong> {activeCam.purpose}
            </span>
            <span className={`font-mono text-[11px] ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
              Đang định danh: {camBoxes.length} cá thể trong khung hình
            </span>
          </div>
        </div>

        {/* Right: Identified Cows & Disease List */}
        <aside className={`w-full lg:w-[370px] border-t lg:border-t-0 lg:border-l flex flex-col shrink-0 overflow-hidden ${isLight ? 'bg-white border-slate-200' : 'bg-[#171717] border-[#262626]'}`}>
          <div className={`px-4 py-3 border-b space-y-2.5 ${isLight ? 'border-slate-200' : 'border-[#262626]'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag className={`w-4 h-4 ${isLight ? 'text-slate-600' : 'text-neutral-400'}`} />
                <span className="text-[13px] font-semibold">Danh sách nhận diện & chẩn đoán</span>
              </div>
              <span className={`text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                {filteredDetections.length} bò
              </span>
            </div>

            <div className={`grid grid-cols-3 gap-1 p-0.5 rounded-lg border text-[11px] ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#1f1f22] border-[#2c2c32]'}`}>
              {[
                { id: 'all', label: 'Tất cả' },
                { id: 'sick', label: `Có bệnh (${sickCount})` },
                { id: 'normal', label: 'Bình thường' },
              ].map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id as any)}
                    className={`py-1 rounded-md font-medium cursor-pointer transition-colors ${
                      active
                        ? (isLight ? 'bg-slate-900 text-white' : 'bg-white text-slate-900')
                        : (isLight ? 'text-slate-600 hover:text-slate-900' : 'text-neutral-400 hover:text-white')
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {filteredDetections.map((d) => {
              const isCrit = d.severity === 'critical';
              const isWarn = d.severity === 'warning';
              const focused = focusedDetId === d.id;

              return (
                <div
                  key={d.id}
                  onClick={() => {
                    setFocusedDetId(d.id);
                    setSelectedCamId(d.camId);
                  }}
                  className={`rounded-xl p-3 border cursor-pointer transition-all ${
                    focused
                      ? (isLight ? 'bg-slate-50 border-slate-400 shadow-sm' : 'bg-[#222227] border-neutral-500')
                      : (isLight ? 'bg-white border-slate-200 hover:border-slate-300' : 'bg-[#1c1c20] border-[#2c2c32] hover:border-[#3d3d45]')
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[13px] font-bold">{d.cowId}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${isLight ? 'bg-slate-100 text-slate-600' : 'bg-[#2a2a30] text-neutral-300'}`}>
                        {d.method}
                      </span>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold flex items-center gap-1 shrink-0 ${
                        isCrit
                          ? (isLight ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-rose-500/20 text-rose-300')
                          : isWarn
                            ? (isLight ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-amber-500/20 text-amber-300')
                            : (isLight ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-emerald-500/20 text-emerald-300')
                      }`}
                    >
                      {isCrit || isWarn ? <AlertTriangle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                      <span>{d.scoreLabel}</span>
                    </span>
                  </div>

                  <p className={`mt-1.5 text-[12px] leading-snug ${isLight ? 'text-slate-700' : 'text-neutral-300'}`}>
                    {d.diagnosis}
                  </p>

                  <div className={`mt-2 flex items-center justify-between text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-500" />
                      {d.confidence}%
                    </span>
                    <span className="flex items-center gap-1">
                      <Thermometer className="w-3 h-3 text-amber-500" />
                      {d.tempC}°C
                    </span>
                    <span>{d.camId} · {d.timestamp}</span>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-2">
                    <span className={`text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                      <Activity className="w-3 h-3 inline mr-1" />
                      RFID: {d.rfid}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectCow?.(d.cowId);
                      }}
                      className={`text-[11.5px] font-medium flex items-center gap-0.5 cursor-pointer ${
                        isLight ? 'text-blue-700 hover:text-blue-900' : 'text-amber-400 hover:text-amber-300'
                      }`}
                    >
                      <Stethoscope className="w-3 h-3 mr-0.5" />
                      <span>Xem hồ sơ</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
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
