import React, { useState, useMemo } from 'react';
import {
  ScanSearch,
  VideoOff,
  Tag,
  AlertTriangle,
  CheckCircle2,
  Stethoscope,
  Activity,
  ShieldCheck,
  ChevronRight,
  Thermometer,
  Power,
  Maximize2,
  X,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';

interface CorridorAiCamViewProps {
  theme?: 'dark' | 'light';
  onDispatchAction?: (msg: string) => void;
  onSelectCow?: (cowId: string) => void;
}

interface CorridorCameraPreset {
  id: string;
  shortName: string;
  name: string;
  location: string;
  videoUrl: string;
  posterUrl: string;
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
}

const CORRIDOR_CAMERAS: CorridorCameraPreset[] = [
  {
    id: 'CAM-HL01',
    shortName: 'Nhận diện tổng hợp',
    name: 'Cam Hành Lang 01 · Nhận diện tổng hợp',
    location: 'Hành lang chính · Lối ra mâm xoay 72 chỗ',
    videoUrl: '/media/cow_ai_all_in_one_real.mp4',
    posterUrl: '/media/sample_100.mp4.jpg',
    purpose: 'Nhận diện bệnh (dáng đi, sốt, viêm vú) + định danh cá thể',
  },
  {
    id: 'CAM-HL02',
    shortName: 'Chấm dáng đi Pose',
    name: 'Cam Hành Lang 02 · Chấm dáng đi',
    location: 'Lối cào phân phía Nam · Cổng kiểm tra móng',
    videoUrl: '/media/cbvd5_housing_barn.mp4',
    posterUrl: '/media/sample_full_barn_detected.jpg',
    purpose: 'Phân tích khung xương Pose phát hiện khập khiễng Sprecher',
  },
  {
    id: 'CAM-HL03',
    shortName: 'Định danh & Theo dõi',
    name: 'Cam Hành Lang 03 · Định danh & Theo dõi',
    location: 'Cổng phân luồng thú y · Cửa vào Chuồng B-01',
    videoUrl: '/media/real_model_cbvd700_ai.mp4',
    posterUrl: '/media/sample_700.mp4.jpg',
    purpose: 'Định danh tự động & theo dõi liên tục cá thể bò qua hành lang',
  },
  {
    id: 'CAM-HL04',
    shortName: 'Tầm soát thân nhiệt',
    name: 'Cam Hành Lang 04 · Tầm soát thân nhiệt',
    location: 'Hành lang Chuồng B-02 · Cảm biến nhiệt bầu vú',
    videoUrl: '/media/real_model_cbvd100_ai.mp4',
    posterUrl: '/media/sample_100.mp4.jpg',
    purpose: 'Đo thân nhiệt & cảnh báo sớm viêm vú lâm sàng khi bò đi qua',
  },
  {
    id: 'CAM-HL05',
    shortName: 'Phân tích hành vi',
    name: 'Cam Hành Lang 05 · Phân tích hành vi',
    location: 'Lối chuyển đàn phía Đông · Khu đệm nằm',
    videoUrl: '/media/demo_behavior.mp4',
    posterUrl: '/media/sample_4in1.jpg',
    purpose: 'Theo dõi hành vi bất thường, phát hiện động dục & tách đàn',
  },
  {
    id: 'CAM-HL06',
    shortName: 'Kiểm tra móng & BCS',
    name: 'Cam Hành Lang 06 · Kiểm tra móng & BCS',
    location: 'Cửa vào Khu cách ly thú y T-02',
    videoUrl: '/media/cow_ai_detect_overlay_1792979772_h264.mp4',
    posterUrl: '/media/frame_check_overlay.jpg',
    purpose: 'Chấm điểm thể trạng BCS và tầm soát tổn thương móng định kỳ',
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
  },
  {
    id: 'det-2',
    cowId: 'VN-4410',
    rfid: '9820004124410',
    method: 'Re-ID vân lông',
    confidence: 96.2,
    camId: 'CAM-HL04',
    timestamp: '08:41:52',
    severity: 'warning',
    diagnosis: 'Nghi viêm vú sớm · Nhiệt độ bầu vú tăng +1.6°C',
    scoreLabel: 'Mastitis Risk 78%',
    tempC: 39.8,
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
  },
  {
    id: 'det-5',
    cowId: 'VN-7214',
    rfid: '9820004127214',
    method: 'Thẻ tai OCR',
    confidence: 95.8,
    camId: 'CAM-HL05',
    timestamp: '08:38:09',
    severity: 'normal',
    diagnosis: 'Khỏe mạnh · Đã xác thực vân lông trùng khớp hồ sơ',
    scoreLabel: 'Sprecher 1/5',
    tempC: 38.5,
  },
  {
    id: 'det-6',
    cowId: 'VN-5309',
    rfid: '9820004125309',
    method: 'RFID + Vision',
    confidence: 97.9,
    camId: 'CAM-HL06',
    timestamp: '08:36:40',
    severity: 'normal',
    diagnosis: 'Thể trạng BCS 3.25 · Không phát hiện dấu hiệu khập khiễng',
    scoreLabel: 'BCS 3.25',
    tempC: 38.6,
  },
];

const STORAGE_KEY_CORRIDOR_POWER = 'corridor_cam_power_map_v1';

export default function CorridorAiCamView({
  theme = 'light',
  onDispatchAction,
  onSelectCow,
}: CorridorAiCamViewProps) {
  const isLight = theme === 'light';
  const [selectedCamId, setSelectedCamId] = useState<string | null>(null);
  const [expandedCamId, setExpandedCamId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'sick' | 'normal'>('all');
  const [focusedDetId, setFocusedDetId] = useState<string>(DETECTED_COWS[0].id);
  const [showRightPanel, setShowRightPanel] = useState<boolean>(true);

  const [camPowerMap, setCamPowerMap] = useState<Record<string, boolean>>(() => {
    const defaults: Record<string, boolean> = {};
    CORRIDOR_CAMERAS.forEach((c) => {
      defaults[c.id] = true;
    });
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CORRIDOR_POWER);
      if (saved) {
        return { ...defaults, ...JSON.parse(saved) };
      }
    } catch {
      // ignore storage error
    }
    return defaults;
  });

  const persistPowerMap = (next: Record<string, boolean>) => {
    setCamPowerMap(next);
    try {
      localStorage.setItem(STORAGE_KEY_CORRIDOR_POWER, JSON.stringify(next));
    } catch {
      // ignore storage error
    }
  };

  const toggleCamPower = (cam: CorridorCameraPreset) => {
    const nextVal = !(camPowerMap[cam.id] ?? true);
    persistPowerMap({ ...camPowerMap, [cam.id]: nextVal });
    onDispatchAction?.(
      nextVal
        ? `Đã BẬT ${cam.id} (${cam.shortName})`
        : `Đã TẮT ${cam.id} (${cam.shortName})`
    );
  };

  const toggleAllCams = (turnOn: boolean) => {
    const next: Record<string, boolean> = {};
    CORRIDOR_CAMERAS.forEach((c) => {
      next[c.id] = turnOn;
    });
    persistPowerMap(next);
    onDispatchAction?.(
      turnOn
        ? `Đã BẬT toàn bộ ${CORRIDOR_CAMERAS.length} camera hành lang`
        : `Đã TẮT toàn bộ ${CORRIDOR_CAMERAS.length} camera hành lang`
    );
  };

  const activeCamsCount = useMemo(
    () => CORRIDOR_CAMERAS.filter((c) => camPowerMap[c.id] ?? true).length,
    [camPowerMap]
  );

  const filteredDetections = useMemo(() => {
    return DETECTED_COWS.filter((d) => {
      if (selectedCamId && d.camId !== selectedCamId) return false;
      if (statusFilter === 'sick') return d.severity !== 'normal';
      if (statusFilter === 'normal') return d.severity === 'normal';
      return true;
    });
  }, [statusFilter, selectedCamId]);

  const sickCount = DETECTED_COWS.filter((d) => d.severity !== 'normal').length;

  const expandedCam = useMemo(
    () => CORRIDOR_CAMERAS.find((c) => c.id === expandedCamId) || null,
    [expandedCamId]
  );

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
              Cam Hành Lang · Giám Sát Đa Kênh AI & Định Danh Bò
            </h1>
            <p className={`text-[12px] truncate ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
              Hiển thị song song 3 ô/hàng · Phát hiện sớm khập khiễng, viêm vú, sốt cao & tự động khớp Re-ID
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          <span className={`px-2.5 py-1 rounded-full font-mono border ${
            activeCamsCount > 0
              ? (isLight ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30')
              : (isLight ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-neutral-800 text-neutral-400 border-neutral-700')
          }`}>
            {activeCamsCount}/{CORRIDOR_CAMERAS.length} cam đang bật
          </span>

          <button
            type="button"
            onClick={() => toggleAllCams(activeCamsCount < CORRIDOR_CAMERAS.length)}
            className={`px-2.5 py-1 rounded-lg font-medium border flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeCamsCount === CORRIDOR_CAMERAS.length
                ? (isLight ? 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50' : 'bg-[#232327] text-neutral-200 border-[#34343a] hover:bg-[#2c2c32]')
                : (isLight ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30')
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{activeCamsCount === CORRIDOR_CAMERAS.length ? 'Tắt tất cả' : 'Bật tất cả'}</span>
          </button>

          <span className={`px-2.5 py-1 rounded-full font-medium border ${isLight ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-rose-500/15 text-rose-300 border-rose-500/30'}`}>
            {sickCount} cá thể cần kiểm tra
          </span>

          <button
            type="button"
            onClick={() => setShowRightPanel((v) => !v)}
            className={`px-2.5 py-1 rounded-lg font-medium border flex items-center gap-1.5 cursor-pointer transition-colors ${
              isLight ? 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50' : 'bg-[#1f1f23] text-neutral-300 border-[#2e2e34] hover:bg-[#28282e]'
            }`}
            title={showRightPanel ? 'Ẩn danh sách chẩn đoán' : 'Hiện danh sách chẩn đoán'}
          >
            {showRightPanel ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{showRightPanel ? 'Ẩn danh sách' : 'Hiện danh sách'}</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left: Multi-Channel Camera Grid (1 row = 3 tiles) */}
        <div className="flex-1 overflow-y-auto p-4 min-w-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {CORRIDOR_CAMERAS.map((cam) => {
              const isOn = camPowerMap[cam.id] ?? true;
              const isSelected = selectedCamId === cam.id;
              const camDetections = DETECTED_COWS.filter((d) => d.camId === cam.id);
              const hasCritical = camDetections.some((d) => d.severity === 'critical');
              const hasWarning = camDetections.some((d) => d.severity === 'warning');

              const cardBorder = isSelected
                ? (isLight ? 'border-amber-500 ring-2 ring-amber-400/30' : 'border-amber-400 ring-2 ring-amber-500/25')
                : !isOn
                  ? (isLight ? 'border-slate-200/90 opacity-85' : 'border-[#242429] opacity-80')
                  : hasCritical
                    ? (isLight ? 'border-rose-300 shadow-sm' : 'border-rose-500/50')
                    : hasWarning
                      ? (isLight ? 'border-amber-300 shadow-sm' : 'border-amber-500/40')
                      : (isLight ? 'border-slate-200 hover:border-slate-300' : 'border-[#27272d] hover:border-[#3c3c46]');

              return (
                <div
                  key={cam.id}
                  onClick={() => setSelectedCamId((prev) => (prev === cam.id ? null : cam.id))}
                  className={`flex flex-col rounded-xl border overflow-hidden cursor-pointer transition-all ${
                    isLight ? 'bg-white shadow-2xs' : 'bg-[#16161a]'
                  } ${cardBorder}`}
                >
                  {/* Tile Header: Cam ID + Status + Power Toggle */}
                  <div className={`px-3 py-2 border-b flex items-center justify-between gap-2 ${
                    isLight ? 'bg-slate-50/90 border-slate-200' : 'bg-[#1b1b20] border-[#26262c]'
                  }`}>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isOn ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                        }`}
                      />
                      <span className={`font-mono text-[11.5px] font-bold shrink-0 ${isLight ? 'text-slate-800' : 'text-white'}`}>
                        {cam.id}
                      </span>
                      <span className={`text-[11px] truncate ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                        · {cam.shortName}
                      </span>
                    </div>

                    {/* Per-camera ON/OFF Toggle Button */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isOn}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleCamPower(cam);
                      }}
                      title={isOn ? `Tắt ${cam.id}` : `Bật ${cam.id}`}
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[10.5px] font-semibold border flex items-center gap-1 cursor-pointer transition-colors ${
                        isOn
                          ? (isLight
                              ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30')
                          : (isLight
                              ? 'bg-slate-200 text-slate-600 border-slate-300 hover:bg-slate-300'
                              : 'bg-[#2a2a30] text-neutral-400 border-[#3a3a42] hover:bg-[#35353d]')
                      }`}
                    >
                      <Power className="w-3 h-3" />
                      <span>{isOn ? 'BẬT' : 'TẮT'}</span>
                    </button>
                  </div>

                  {/* Tile Video Area */}
                  <div className="relative w-full aspect-video bg-black overflow-hidden group select-none">
                    {isOn ? (
                      <>
                        <video
                          key={cam.videoUrl}
                          src={cam.videoUrl}
                          poster={cam.posterUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                        />

                        {/* Top-left AI Live HUD */}
                        <div
                          className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 backdrop-blur-xs text-[10px] font-mono text-white flex items-center gap-1.5 border border-white/15 pointer-events-none"
                          style={{ color: '#ffffff' }}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span style={{ color: '#ffffff' }}>LIVE · AI</span>
                        </div>

                        {/* Top-right Expand Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedCamId(cam.id);
                          }}
                          title="Phóng to camera"
                          className="absolute top-2 right-2 p-1.5 rounded-md bg-black/65 hover:bg-black/85 text-white/90 hover:text-white border border-white/15 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>

                        {/* Bottom-left Detection Badge */}
                        <div className="absolute bottom-2 left-2 flex items-center gap-1.5 pointer-events-none">
                          {hasCritical ? (
                            <span className="px-2 py-0.5 rounded bg-rose-600/90 text-white text-[10px] font-semibold flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              Cảnh báo bệnh
                            </span>
                          ) : hasWarning ? (
                            <span className="px-2 py-0.5 rounded bg-amber-500/90 text-slate-950 text-[10px] font-semibold flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              Theo dõi
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-emerald-600/85 text-white text-[10px] font-medium flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              Ổn định
                            </span>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#0d0e12] text-neutral-400 p-4 text-center">
                        <div className="w-10 h-10 rounded-full bg-neutral-800/80 border border-neutral-700 flex items-center justify-center">
                          <VideoOff className="w-5 h-5 text-neutral-500" />
                        </div>
                        <div className="text-[12px] font-semibold text-neutral-300">
                          {cam.id} đang tắt
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCamPower(cam);
                          }}
                          className="mt-0.5 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Power className="w-3 h-3" />
                          <span>Bật camera</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Tile Footer */}
                  <div className={`px-3 py-2 border-t flex items-center justify-between gap-2 text-[11px] ${
                    isLight ? 'bg-white border-slate-100 text-slate-600' : 'bg-[#16161a] border-[#232329] text-neutral-400'
                  }`}>
                    <span className="truncate" title={cam.location}>
                      {cam.location}
                    </span>
                    <span className={`font-mono text-[10.5px] shrink-0 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                      {isOn ? `${camDetections.length} bò` : 'OFF'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Identified Cows & Disease List */}
        {showRightPanel && (
          <aside className={`w-full lg:w-[330px] border-t lg:border-t-0 lg:border-l flex flex-col shrink-0 overflow-hidden ${isLight ? 'bg-white border-slate-200' : 'bg-[#171717] border-[#262626]'}`}>
            <div className={`px-4 py-3 border-b space-y-2.5 ${isLight ? 'border-slate-200' : 'border-[#262626]'}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Tag className={`w-4 h-4 shrink-0 ${isLight ? 'text-slate-600' : 'text-neutral-400'}`} />
                  <span className="text-[13px] font-semibold truncate">Danh sách nhận diện & chẩn đoán</span>
                </div>
                <span className={`text-[11px] font-mono shrink-0 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                  {filteredDetections.length} bò
                </span>
              </div>

              {selectedCamId && (
                <div className={`px-2.5 py-1 rounded-lg text-[11px] flex items-center justify-between border ${
                  isLight ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                }`}>
                  <span>Đang lọc theo <strong>{selectedCamId}</strong></span>
                  <button
                    type="button"
                    onClick={() => setSelectedCamId(null)}
                    className="hover:underline font-medium cursor-pointer flex items-center gap-0.5"
                  >
                    <X className="w-3 h-3" />
                    <span>Tất cả</span>
                  </button>
                </div>
              )}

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
                      onClick={() => setStatusFilter(tab.id as 'all' | 'sick' | 'normal')}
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
        )}
      </div>

      {/* Expanded Camera Modal */}
      {expandedCam && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setExpandedCamId(null)}
        >
          <div
            className={`w-full max-w-5xl rounded-2xl overflow-hidden border shadow-2xl ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#16161a] border-[#2c2c34]'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`px-4 py-3 border-b flex items-center justify-between gap-3 ${
              isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#1b1b20] border-[#2a2a32]'
            }`}>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[13px]">{expandedCam.id}</span>
                  <span className="text-[13px] font-semibold truncate">{expandedCam.name}</span>
                </div>
                <p className={`text-[11.5px] truncate ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                  {expandedCam.location} — {expandedCam.purpose}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleCamPower(expandedCam)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold border flex items-center gap-1.5 cursor-pointer ${
                    (camPowerMap[expandedCam.id] ?? true)
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : (isLight ? 'bg-slate-200 text-slate-700 border-slate-300' : 'bg-neutral-800 text-neutral-300 border-neutral-700')
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{(camPowerMap[expandedCam.id] ?? true) ? 'Đang BẬT' : 'Đang TẮT'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExpandedCamId(null)}
                  className={`p-1.5 rounded-lg border cursor-pointer ${
                    isLight ? 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100' : 'bg-[#25252b] text-neutral-300 border-[#34343d] hover:text-white'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative aspect-video bg-black">
              {(camPowerMap[expandedCam.id] ?? true) ? (
                <video
                  key={expandedCam.videoUrl}
                  src={expandedCam.videoUrl}
                  poster={expandedCam.posterUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-neutral-400">
                  <VideoOff className="w-10 h-10 text-neutral-500" />
                  <span className="text-sm font-medium">{expandedCam.id} đang tắt</span>
                  <button
                    type="button"
                    onClick={() => toggleCamPower(expandedCam)}
                    className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>Bật lại camera</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
