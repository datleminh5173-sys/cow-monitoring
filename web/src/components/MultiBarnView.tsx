import { useState } from 'react';
import { 
  Building2, 
  Wind, 
  Droplets, 
  Thermometer, 
  Sun, 
  AlertTriangle, 
  CheckCircle2, 
  Camera, 
  Bot, 
  GitBranch, 
  Sliders, 
  Activity, 
  RefreshCw, 
  Download,
  Flame,
  ArrowRight
} from 'lucide-react';
import { CowAlert } from '../types';

interface MultiBarnViewProps {
  alerts: CowAlert[];
  onNavigateToModule: (module: string, barnId?: string) => void;
  onDispatchAction?: (msg: string) => void;
}

interface BarnData {
  id: string;
  name: string;
  type: 'milking' | 'dry' | 'heifer' | 'hospital';
  typeName: string;
  dimensions: string; // "60m × 24m"
  totalCows: number;
  tempC: number;
  humidityPct: number;
  thi: number;
  windSpeed: number; // m/s
  nh3Ppm: number; // ppm
  feedBunkPct: number;
  fansActive: number;
  totalFans: number;
  mistingActive: boolean;
  lightsActive: boolean;
  status: 'normal' | 'warning' | 'critical';
  alertCount: number;
  flaggedCows: string[];
}

export default function MultiBarnView({
  alerts,
  onNavigateToModule,
  onDispatchAction
}: MultiBarnViewProps) {
  const [filterType, setFilterType] = useState<'all' | 'milking' | 'dry' | 'heifer' | 'hospital'>('all');
  const [selectedBarnId, setSelectedBarnId] = useState<string>('B-01');

  // Farm-wide global modes
  const [globalHeatStressMode, setGlobalHeatStressMode] = useState(false);
  const [globalLightingMode, setGlobalLightingMode] = useState(true);
  const [globalFlushMode, setGlobalFlushMode] = useState(false);

  // 12 Barns formatted to the 60m x 24m standard
  const [barns, setBarns] = useState<BarnData[]>([
    {
      id: 'B-01',
      name: 'Chuồng B-01 · Vắt Sữa Nhóm 1',
      type: 'milking',
      typeName: 'Bò Vắt Cao Sản',
      dimensions: '60m × 24m',
      totalCows: 420,
      tempC: 25.8,
      humidityPct: 70,
      thi: 72.1,
      windSpeed: 2.4,
      nh3Ppm: 6.2,
      feedBunkPct: 38,
      fansActive: 8,
      totalFans: 8,
      mistingActive: true,
      lightsActive: true,
      status: 'critical',
      alertCount: 1,
      flaggedCows: ['VN-8842']
    },
    {
      id: 'B-02',
      name: 'Chuồng B-02 · Vắt Sữa Nhóm 2',
      type: 'milking',
      typeName: 'Bò Vắt Cao Sản',
      dimensions: '60m × 24m',
      totalCows: 415,
      tempC: 25.4,
      humidityPct: 68,
      thi: 71.0,
      windSpeed: 2.2,
      nh3Ppm: 5.8,
      feedBunkPct: 62,
      fansActive: 8,
      totalFans: 8,
      mistingActive: false,
      lightsActive: true,
      status: 'warning',
      alertCount: 1,
      flaggedCows: ['VN-7612']
    },
    {
      id: 'B-03',
      name: 'Chuồng B-03 · Vắt Sữa Nhóm 3',
      type: 'milking',
      typeName: 'Bò Vắt Cao Sản',
      dimensions: '60m × 24m',
      totalCows: 410,
      tempC: 24.9,
      humidityPct: 65,
      thi: 69.8,
      windSpeed: 2.1,
      nh3Ppm: 5.1,
      feedBunkPct: 74,
      fansActive: 6,
      totalFans: 8,
      mistingActive: false,
      lightsActive: true,
      status: 'normal',
      alertCount: 0,
      flaggedCows: []
    },
    {
      id: 'B-04',
      name: 'Chuồng B-04 · Vắt Sữa Nhóm 4',
      type: 'milking',
      typeName: 'Bò Vắt Cao Sản',
      dimensions: '60m × 24m',
      totalCows: 425,
      tempC: 25.1,
      humidityPct: 66,
      thi: 70.3,
      windSpeed: 2.3,
      nh3Ppm: 5.4,
      feedBunkPct: 81,
      fansActive: 6,
      totalFans: 8,
      mistingActive: false,
      lightsActive: true,
      status: 'normal',
      alertCount: 0,
      flaggedCows: []
    },
    {
      id: 'B-05',
      name: 'Chuồng B-05 · Vắt Sữa Nhóm 5',
      type: 'milking',
      typeName: 'Bò Vắt Cao Sản',
      dimensions: '60m × 24m',
      totalCows: 418,
      tempC: 25.6,
      humidityPct: 69,
      thi: 71.6,
      windSpeed: 2.4,
      nh3Ppm: 6.0,
      feedBunkPct: 45,
      fansActive: 8,
      totalFans: 8,
      mistingActive: true,
      lightsActive: true,
      status: 'warning',
      alertCount: 0,
      flaggedCows: []
    },
    {
      id: 'B-06',
      name: 'Chuồng B-06 · Vắt Sữa Nhóm 6',
      type: 'milking',
      typeName: 'Bò Vắt Cao Sản',
      dimensions: '60m × 24m',
      totalCows: 422,
      tempC: 24.8,
      humidityPct: 64,
      thi: 69.4,
      windSpeed: 2.0,
      nh3Ppm: 4.9,
      feedBunkPct: 78,
      fansActive: 6,
      totalFans: 8,
      mistingActive: false,
      lightsActive: true,
      status: 'normal',
      alertCount: 0,
      flaggedCows: []
    },
    {
      id: 'B-07',
      name: 'Chuồng B-07 · Bò Cạn Sữa & Chờ Đẻ',
      type: 'dry',
      typeName: 'Bò Cạn Sữa',
      dimensions: '60m × 24m',
      totalCows: 380,
      tempC: 24.5,
      humidityPct: 63,
      thi: 68.8,
      windSpeed: 1.8,
      nh3Ppm: 4.5,
      feedBunkPct: 85,
      fansActive: 4,
      totalFans: 8,
      mistingActive: false,
      lightsActive: false,
      status: 'normal',
      alertCount: 0,
      flaggedCows: []
    },
    {
      id: 'B-08',
      name: 'Chuồng B-08 · Bò Chờ Phối Giống',
      type: 'dry',
      typeName: 'Bò Cạn Sữa',
      dimensions: '60m × 24m',
      totalCows: 360,
      tempC: 24.7,
      humidityPct: 64,
      thi: 69.1,
      windSpeed: 1.9,
      nh3Ppm: 4.8,
      feedBunkPct: 82,
      fansActive: 4,
      totalFans: 8,
      mistingActive: false,
      lightsActive: false,
      status: 'normal',
      alertCount: 0,
      flaggedCows: []
    },
    {
      id: 'B-09',
      name: 'Chuồng B-09 · Hậu Bị Sinh Sản 12-14 Tháng',
      type: 'heifer',
      typeName: 'Hậu Bị',
      dimensions: '60m × 24m',
      totalCows: 395,
      tempC: 24.2,
      humidityPct: 61,
      thi: 68.0,
      windSpeed: 1.8,
      nh3Ppm: 4.2,
      feedBunkPct: 88,
      fansActive: 4,
      totalFans: 8,
      mistingActive: false,
      lightsActive: false,
      status: 'normal',
      alertCount: 0,
      flaggedCows: []
    },
    {
      id: 'B-10',
      name: 'Chuồng B-10 · Hậu Bị Đã Phối Giống',
      type: 'heifer',
      typeName: 'Hậu Bị',
      dimensions: '60m × 24m',
      totalCows: 385,
      tempC: 24.4,
      humidityPct: 62,
      thi: 68.4,
      windSpeed: 1.8,
      nh3Ppm: 4.4,
      feedBunkPct: 86,
      fansActive: 4,
      totalFans: 8,
      mistingActive: false,
      lightsActive: false,
      status: 'normal',
      alertCount: 0,
      flaggedCows: []
    },
    {
      id: 'T-01',
      name: 'Khu Bệnh Xá T-01 · Điều Trị Móng & Khớp',
      type: 'hospital',
      typeName: 'Bệnh Xá Thú Y',
      dimensions: '60m × 24m',
      totalCows: 14,
      tempC: 23.8,
      humidityPct: 58,
      thi: 66.8,
      windSpeed: 2.0,
      nh3Ppm: 3.5,
      feedBunkPct: 92,
      fansActive: 4,
      totalFans: 4,
      mistingActive: false,
      lightsActive: true,
      status: 'normal',
      alertCount: 0,
      flaggedCows: []
    },
    {
      id: 'T-02',
      name: 'Khu Cách Ly T-02 · Điều Trị Kháng Sinh',
      type: 'hospital',
      typeName: 'Khu Cách Ly',
      dimensions: '60m × 24m',
      totalCows: 8,
      tempC: 23.6,
      humidityPct: 56,
      thi: 66.2,
      windSpeed: 2.0,
      nh3Ppm: 3.2,
      feedBunkPct: 95,
      fansActive: 4,
      totalFans: 4,
      mistingActive: false,
      lightsActive: true,
      status: 'normal',
      alertCount: 0,
      flaggedCows: []
    }
  ]);

  const filteredBarns = barns.filter(b => {
    if (filterType === 'all') return true;
    return b.type === filterType;
  });

  const selectedBarn = barns.find(b => b.id === selectedBarnId) || barns[0];

  // Global Actions
  const handleToggleGlobalHeatStress = () => {
    const next = !globalHeatStressMode;
    setGlobalHeatStressMode(next);
    setBarns(prev => prev.map(b => ({
      ...b,
      fansActive: next ? b.totalFans : (b.type === 'milking' ? 6 : 4),
      mistingActive: next ? true : false
    })));
    onDispatchAction?.(next 
      ? '[LÀM MÁT] Đã kích hoạt Chế Độ Chống Stress Nhiệt Toàn Cụm: 100% quạt gió & phun sương tự động chạy!'
      : '[LÀM MÁT] Đã chuyển Chế Độ Làm Mát Toàn Cụm về trạng thái Tự Động theo cảm biến.');
  };

  const handleToggleGlobalLighting = () => {
    const next = !globalLightingMode;
    setGlobalLightingMode(next);
    setBarns(prev => prev.map(b => ({
      ...b,
      lightsActive: next
    })));
    onDispatchAction?.(next 
      ? '[CHIẾU SÁNG] Đã bật Hệ Thống Chiếu Sáng Kích Sữa 16 Giờ (Photoperiod) cho tất cả chuồng vắt sữa.'
      : '[CHIẾU SÁNG] Đã tắt chiếu sáng kích sữa chu kỳ.');
  };

  const handleTriggerGlobalFlush = () => {
    setGlobalFlushMode(true);
    onDispatchAction?.('[XẢ RỬA] Đang xả rửa máng nước tự động toàn bộ 12 chuồng qua van điện từ PLC...');
    setTimeout(() => {
      setGlobalFlushMode(false);
      onDispatchAction?.('[XẢ RỬA] Hoàn tất chu kỳ xả rửa máng nước sạch cho 12 chuồng.');
    }, 3500);
  };

  // Single Barn Actuator Actions
  const handleToggleSingleFan = () => {
    const nextFans = selectedBarn.fansActive === selectedBarn.totalFans ? 0 : selectedBarn.totalFans;
    setBarns(prev => prev.map(b => b.id === selectedBarn.id ? { ...b, fansActive: nextFans } : b));
    onDispatchAction?.(`Quạt Chuồng ${selectedBarn.id}: ${nextFans > 0 ? `Đã bật ${nextFans}/${selectedBarn.totalFans} quạt` : 'Đã tắt quạt'}`);
  };

  const handleToggleSingleMisting = () => {
    const next = !selectedBarn.mistingActive;
    setBarns(prev => prev.map(b => b.id === selectedBarn.id ? { ...b, mistingActive: next } : b));
    onDispatchAction?.(`Giàn Phun Sương Chuồng ${selectedBarn.id}: ${next ? 'ĐÃ BẬT' : 'ĐÃ TẮT'}`);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#080a0f] text-[#f1f5f9] overflow-hidden select-none">
      
      {/* 1. TOP SCADA BAR (Multi-Barn Summary & Global Emergency Actuators) */}
      <div className="px-5 py-3 bg-[#0d1017] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-amber-400" />
            <h1 className="text-sm font-mono font-bold text-white uppercase tracking-wider">
              QUẢN LÝ & ĐIỀU KHIỂN ĐA CHUỒNG (MULTI-BARN SCADA)
            </h1>
          </div>
          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30">
            QUY CHUẨN SUMOLAB 60M × 24M · 12 CHUỒNG
          </span>
        </div>

        {/* Master Multi-Barn Actuator Pushbuttons */}
        <div className="flex items-center gap-2">
          {/* Master 1: Heat stress auto curve */}
          <button
            onClick={handleToggleGlobalHeatStress}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer shadow-sm ${
              globalHeatStressMode 
                ? 'bg-rose-500 text-white shadow-rose-500/30 animate-pulse' 
                : 'bg-white/[0.06] hover:bg-white/[0.1] text-neutral-300 border border-white/[0.08]'
            }`}
            title="Kích hoạt 100% quạt và giàn phun sương cho toàn bộ các chuồng"
          >
            <Flame className="w-3.5 h-3.5" />
            <span>{globalHeatStressMode ? 'CHỐNG NÓNG: ĐANG BẬT' : 'Chống Nóng Toàn Khu'}</span>
          </button>

          {/* Master 2: 16h photoperiod light */}
          <button
            onClick={handleToggleGlobalLighting}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer shadow-sm ${
              globalLightingMode
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-white/[0.06] hover:bg-white/[0.1] text-neutral-400 border border-white/[0.08]'
            }`}
            title="Chiếu sáng kích thích hormone prolactin tăng sản lượng sữa"
          >
            <Sun className="w-3.5 h-3.5 text-amber-400" />
            <span>Chiếu Sáng 16h: {globalLightingMode ? 'ON' : 'OFF'}</span>
          </button>

          {/* Master 3: Auto water flush */}
          <button
            onClick={handleTriggerGlobalFlush}
            disabled={globalFlushMode}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-xs font-mono font-bold transition-all cursor-pointer shadow-sm"
          >
            <Droplets className="w-3.5 h-3.5 text-cyan-400" />
            <span>{globalFlushMode ? 'Đang Xả Rửa...' : 'Rửa Máng Nước'}</span>
          </button>
        </div>
      </div>

      {/* 2. BODY: Left Barn Grid (7 cols) + Right Selected Barn Deep-Dive (5 cols) */}
      <div className="flex-1 grid grid-cols-12 gap-3 p-3 overflow-hidden min-h-0">
        
        {/* LEFT COLUMN: MULTI-BARN GRID (7 COLS) */}
        <div className="col-span-12 xl:col-span-7 flex flex-col bg-[#0d1017] rounded-xl border border-white/[0.08] overflow-hidden shadow-sm">
          {/* Barn Filter Pills & Summary */}
          <div className="p-3 border-b border-white/[0.08] flex items-center justify-between bg-black/30">
            <div className="flex items-center gap-1.5 text-xs font-mono">
              <span className="text-neutral-400">Lọc chuồng:</span>
              {(['all', 'milking', 'dry', 'heifer', 'hospital'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFilterType(f)}
                  className={`px-2.5 py-1 rounded-lg text-xs transition-all cursor-pointer ${
                    filterType === f 
                      ? 'bg-amber-500 text-black font-bold' 
                      : 'bg-white/[0.04] text-neutral-400 hover:text-white hover:bg-white/[0.08]'
                  }`}
                >
                  {f === 'all' && 'Tất Cả (12)'}
                  {f === 'milking' && 'Vắt Sữa (6)'}
                  {f === 'dry' && 'Cạn Sữa (2)'}
                  {f === 'heifer' && 'Hậu Bị (2)'}
                  {f === 'hospital' && 'Bệnh Xá (2)'}
                </button>
              ))}
            </div>

            <div className="text-[11px] font-mono text-neutral-400 hidden sm:block">
              Tổng đàn: <strong className="text-white">3.847</strong> con
            </div>
          </div>

          {/* 12 Barns Grid */}
          <div className="flex-1 p-3 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {filteredBarns.map(barn => {
              const isSelected = selectedBarnId === barn.id;
              const isCrit = barn.status === 'critical';
              const isWarn = barn.status === 'warning';

              return (
                <div
                  key={barn.id}
                  onClick={() => setSelectedBarnId(barn.id)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer relative flex flex-col justify-between ${
                    isSelected
                      ? 'border-amber-400 bg-amber-500/10 shadow-sm'
                      : (isCrit
                          ? 'border-rose-500/40 bg-rose-950/20 hover:border-rose-400'
                          : (isWarn
                              ? 'border-amber-500/30 bg-amber-500/5 hover:border-amber-400'
                              : 'border-white/[0.07] bg-[#121620] hover:border-white/[0.15]'))
                  }`}
                >
                  {/* Barn Card Top Header */}
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${
                          isCrit ? 'bg-rose-400 animate-ping' : (isWarn ? 'bg-amber-400' : 'bg-emerald-400')
                        }`} />
                        <span className="font-mono font-bold text-xs text-white">
                          {barn.id}
                        </span>
                        <span className="text-[11px] text-neutral-300 font-medium truncate max-w-[150px]">
                          {barn.name.split('·')[1]}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-neutral-400 px-1.5 py-0.5 rounded bg-black/40 border border-white/[0.05]">
                        {barn.dimensions}
                      </span>
                    </div>

                    {/* Quick Stats Grid */}
                    <div className="mt-2.5 grid grid-cols-4 gap-1 text-[10px] font-mono bg-black/40 p-2 rounded-lg border border-white/[0.04]">
                      <div>
                        <span className="text-neutral-500 block">Nhiệt độ</span>
                        <span className="text-white font-bold">{barn.tempC}°C</span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block">THI Index</span>
                        <span className={barn.thi > 71.5 ? 'text-amber-400 font-bold' : 'text-emerald-400'}>
                          {barn.thi}
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block">Máng ăn</span>
                        <span className={barn.feedBunkPct < 40 ? 'text-rose-400 font-bold' : 'text-cyan-300'}>
                          {barn.feedBunkPct}%
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block">Đàn bò</span>
                        <span className="text-white">{barn.totalCows} con</span>
                      </div>
                    </div>
                  </div>

                  {/* Barn Card Bottom Equipment Status */}
                  <div className="mt-2 pt-2 border-t border-white/[0.06] flex items-center justify-between text-[10px] font-mono text-neutral-400">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1">
                        <Wind className={`w-3 h-3 ${barn.fansActive > 0 ? 'text-emerald-400 animate-spin' : 'text-neutral-500'}`} />
                        <span>{barn.fansActive}/{barn.totalFans} quạt</span>
                      </span>
                      {barn.mistingActive && (
                        <span className="flex items-center gap-1 text-cyan-400">
                          <Droplets className="w-3 h-3" />
                          <span>Phun sương</span>
                        </span>
                      )}
                    </div>

                    {barn.alertCount > 0 ? (
                      <span className="text-rose-400 font-bold flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>{barn.alertCount} ca khẩn</span>
                      </span>
                    ) : (
                      <span className="text-emerald-400">Tối ưu</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Grid Bottom Info */}
          <div className="p-2.5 bg-[#0c0e14] border-t border-white/[0.08] text-[10.5px] font-mono text-neutral-400 flex items-center justify-between shrink-0">
            <span>Tổng diện tích giám sát: <strong>17.280 m² (12 chuồng 60m × 24m)</strong></span>
            <span className="text-emerald-400">100% Cáp Cat6 PoE · Không điện 220V ngoài chuồng</span>
          </div>
        </div>

        {/* RIGHT COLUMN: SINGLE-BARN DEEP-DIVE & ACTUATORS (5 COLS) */}
        <div className="col-span-12 xl:col-span-5 flex flex-col bg-[#0d1017] rounded-xl border border-white/[0.08] overflow-hidden shadow-sm">
          {/* Header */}
          <div className="p-3 border-b border-white/[0.08] bg-black/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <div>
                <div className="text-xs font-mono font-bold text-white">
                  ĐIỀU HÀNH CHI TIẾT: {selectedBarn.name}
                </div>
                <div className="text-[10px] text-neutral-400">
                  Phân khu: {selectedBarn.typeName} · Quy chuẩn 60m × 24m
                </div>
              </div>
            </div>

            <button
              onClick={() => onNavigateToModule('standard_cameras', selectedBarn.id)}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500 text-amber-300 text-xs font-mono font-bold transition-all cursor-pointer shadow-[0_0_10px_rgba(245,158,11,0.2)]"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Xem Mặt Bằng 2D/3D & 8 Camera</span>
            </button>
          </div>

          <div className="flex-1 p-3 overflow-y-auto space-y-3">
            {/* 1. Microclimate Telemetry Gauges */}
            <div className="p-3 rounded-xl bg-[#121620] border border-white/[0.06] space-y-2">
              <div className="text-[10.5px] font-mono text-neutral-400 uppercase tracking-wider flex items-center justify-between">
                <span>VI KHÍ HẬU CHUỒNG {selectedBarn.id}</span>
                <span className="text-emerald-400 font-bold">CẢM BIẾN IOT ONLINE</span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-lg bg-black/40 border border-white/[0.04]">
                  <span className="text-[10px] text-neutral-400 block font-mono">Nhiệt Độ</span>
                  <span className="text-lg font-bold font-mono text-white">{selectedBarn.tempC}°C</span>
                  <span className="text-[9px] text-neutral-500 block">Độ ẩm: {selectedBarn.humidityPct}%</span>
                </div>

                <div className="p-2 rounded-lg bg-black/40 border border-white/[0.04]">
                  <span className="text-[10px] text-neutral-400 block font-mono">Chỉ Số THI</span>
                  <span className={`text-lg font-bold font-mono ${selectedBarn.thi > 71.5 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {selectedBarn.thi}
                  </span>
                  <span className="text-[9px] text-neutral-500 block">
                    {selectedBarn.thi > 72 ? 'Ngưỡng stress' : 'An toàn (<72)'}
                  </span>
                </div>

                <div className="p-2 rounded-lg bg-black/40 border border-white/[0.04]">
                  <span className="text-[10px] text-neutral-400 block font-mono">Khí NH3 Độc</span>
                  <span className="text-lg font-bold font-mono text-cyan-300">{selectedBarn.nh3Ppm}</span>
                  <span className="text-[9px] text-neutral-500 block">ppm (Chuẩn &lt;10)</span>
                </div>
              </div>
            </div>

            {/* 2. Actuator Controls for Selected Barn */}
            <div className="p-3 rounded-xl bg-[#121620] border border-white/[0.06] space-y-2.5">
              <div className="text-[10.5px] font-mono text-neutral-400 uppercase tracking-wider flex items-center justify-between">
                <span>ĐIỀU KHIỂN THIẾT BỊ CHẤP HÀNH CHUỒNG NÀY</span>
                <span className="text-[10px] text-neutral-500">KẾT NỐI PLC S7-1200</span>
              </div>

              {/* Fan control switch */}
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.04] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`p-1.5 rounded-lg ${selectedBarn.fansActive > 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-neutral-800 text-neutral-500'}`}>
                    <Wind className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white font-mono">Dàn Quạt Thông Gió 8 Cánh</div>
                    <div className="text-[10px] text-neutral-400 font-mono">
                      Đang chạy: {selectedBarn.fansActive}/{selectedBarn.totalFans} quạt công nghiệp
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleToggleSingleFan}
                  className={`px-3 py-1 rounded text-xs font-mono font-bold transition-all cursor-pointer ${
                    selectedBarn.fansActive > 0
                      ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                      : 'bg-white/[0.06] hover:bg-white/[0.1] text-neutral-300 border border-white/[0.08]'
                  }`}
                >
                  {selectedBarn.fansActive > 0 ? 'TẮT QUẠT' : 'BẬT 100%'}
                </button>
              </div>

              {/* Misting spray switch */}
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.04] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`p-1.5 rounded-lg ${selectedBarn.mistingActive ? 'bg-cyan-500/20 text-cyan-400' : 'bg-neutral-800 text-neutral-500'}`}>
                    <Droplets className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white font-mono">Giàn Béc Phun Sương Làm Mát</div>
                    <div className="text-[10px] text-neutral-400 font-mono">
                      Chu kỳ 3 phút phun / 5 phút nghỉ (Tiết kiệm 50% nước)
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleToggleSingleMisting}
                  className={`px-3 py-1 rounded text-xs font-mono font-bold transition-all cursor-pointer ${
                    selectedBarn.mistingActive
                      ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300'
                      : 'bg-white/[0.06] hover:bg-white/[0.1] text-neutral-300 border border-white/[0.08]'
                  }`}
                >
                  {selectedBarn.mistingActive ? 'DỪNG PHUN' : 'KÍCH HOẠT'}
                </button>
              </div>
            </div>

            {/* 3. Fast Nav to Slide-Aligned Modules for this Barn */}
            <div className="p-3 rounded-xl bg-[#121620] border border-white/[0.06] space-y-2">
              <div className="text-[10.5px] font-mono text-neutral-400 uppercase tracking-wider">
                CHUYỂN NHANH ĐẾN CÁC PHÂN HỆ CỦA CHUỒNG NÀY
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onNavigateToModule('smart_cooling')}
                  className="p-2.5 rounded-lg bg-black/40 hover:bg-black/60 border border-white/[0.06] hover:border-cyan-500/40 text-left transition-all cursor-pointer group"
                >
                  <div className="text-xs font-bold text-white flex items-center justify-between">
                    <span>❄️ Làm Mát Thông Minh</span>
                    <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-cyan-400 transition-colors" />
                  </div>
                  <div className="text-[10px] text-neutral-400 mt-0.5">
                    Camera nhiệt CAM 06 & béc tưới
                  </div>
                </button>

                <button
                  onClick={() => onNavigateToModule('feed_agv')}
                  className="p-2.5 rounded-lg bg-black/40 hover:bg-black/60 border border-white/[0.06] hover:border-neutral-500/40 text-left transition-all cursor-pointer group"
                >
                  <div className="text-xs font-bold text-white flex items-center justify-between">
                    <span>Robot AGV Máng Cỏ</span>
                    <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-white transition-colors" />
                  </div>
                  <div className="text-[10px] text-neutral-400 mt-0.5">
                    CAM 04 3D & tự động vun cỏ
                  </div>
                </button>

                <button
                  onClick={() => onNavigateToModule('drafting_gate')}
                  className="p-2.5 rounded-lg bg-black/40 hover:bg-black/60 border border-white/[0.06] hover:border-neutral-500/40 text-left transition-all cursor-pointer group"
                >
                  <div className="text-xs font-bold text-white flex items-center justify-between">
                    <span>Cổng Tách Đàn PLC</span>
                    <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-white transition-colors" />
                  </div>
                  <div className="text-[10px] text-neutral-400 mt-0.5">
                    Gạt bò khập khiễng sang T-02
                  </div>
                </button>

                <button
                  onClick={() => onNavigateToModule('closed_loop')}
                  className="p-2.5 rounded-lg bg-black/40 hover:bg-black/60 border border-white/[0.06] hover:border-neutral-500/40 text-left transition-all cursor-pointer group"
                >
                  <div className="text-xs font-bold text-white flex items-center justify-between">
                    <span>Quy Trình 6 Bước O&M</span>
                    <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-white transition-colors" />
                  </div>
                  <div className="text-[10px] text-neutral-400 mt-0.5">
                    Đánh giá mô hình 20.717 cá thể
                  </div>
                </button>
              </div>
            </div>

            {/* 4. Active Alert Callout if Barn has issues */}
            {selectedBarn.flaggedCows.length > 0 && (
              <div className="p-3 rounded-xl bg-rose-950/20 border border-rose-500/40 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono text-rose-300 font-bold">
                  <span className="flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-rose-400" />
                    CẢNH BÁO BÒ KHẬP KHIỄNG TRONG CHUỒNG
                  </span>
                  <span>{selectedBarn.flaggedCows.join(', ')}</span>
                </div>
                <p className="text-[11px] text-neutral-300">
                  AI CAM 02 phát hiện dáng đi lệch trục Sprecher 3.8. Cần kiểm tra kẽ móng và chuyển sang ô Bệnh Xá T-02.
                </p>
                <button
                  onClick={() => onNavigateToModule('drafting_gate')}
                  className="w-full py-1.5 bg-rose-500 hover:bg-rose-400 text-white font-mono text-xs font-bold rounded-lg transition-colors cursor-pointer"
                >
                  KÍCH HOẠT LỆNH GẠT CỔNG PLC NGAY &gt;
                </button>
              </div>
            )}
          </div>

          {/* Footer of Deep-Dive */}
          <div className="p-2.5 bg-[#0c0e14] border-t border-white/[0.08] text-[10.5px] font-mono text-neutral-400 flex items-center justify-between shrink-0">
            <span>Mặt bằng: <strong>{selectedBarn.dimensions}</strong></span>
            <span className="text-amber-400">8 Camera AI · Chuẩn Fig. 3 TH True Milk</span>
          </div>
        </div>

      </div>

    </div>
  );
}
