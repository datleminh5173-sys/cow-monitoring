import { useState, useEffect } from 'react';
import { 
  Flame, 
  Droplets, 
  Wind, 
  Thermometer, 
  Sliders, 
  Sparkles, 
  Clock, 
  CheckCircle2, 
  Zap,
  Gauge,
  AlertTriangle
} from 'lucide-react';

interface SmartCoolingViewProps {
  onDispatchAction?: (msg: string) => void;
}

export default function SmartCoolingView({ onDispatchAction }: SmartCoolingViewProps) {
  const [selectedBarn, setSelectedBarn] = useState<string>('B-01');
  const [coolingMode, setCoolingMode] = useState<'auto' | 'manual' | 'boost'>('auto');
  
  // Interactive Simulation Sliders
  const [ambientTemp, setAmbientTemp] = useState<number>(29.5);
  const [humidity, setHumidity] = useState<number>(74);
  const [skinTemp, setSkinTemp] = useState<number>(38.9); // Da lưng CAM 06
  const [fanSpeedPct, setFanSpeedPct] = useState<number>(85);

  // THI calculation formula: 0.8 * T + (RH/100) * (T - 14.4) + 46.4
  const calculatedTHI = Math.round((0.8 * ambientTemp + (humidity / 100) * (ambientTemp - 14.4) + 46.4) * 10) / 10;
  const isHeatStressed = skinTemp >= 38.5 || calculatedTHI >= 72;

  // 3m spray / 5m rest cycle simulation state
  const [cyclePhase, setCyclePhase] = useState<'spray' | 'rest'>('spray');
  const [phaseSecondsLeft, setPhaseSecondsLeft] = useState<number>(142); // 180s or 300s

  useEffect(() => {
    const timer = setInterval(() => {
      setPhaseSecondsLeft(prev => {
        if (prev <= 1) {
          if (cyclePhase === 'spray') {
            setCyclePhase('rest');
            return 300; // 5 min rest
          } else {
            setCyclePhase('spray');
            return 180; // 3 min spray
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [cyclePhase]);

  const handleSliderChangeSkinTemp = (val: number) => {
    setSkinTemp(val);
    if (val >= 38.5) {
      onDispatchAction?.(`⚡ [PLC S7-1200 | 192.168.1.10] Ghi thanh ghi %Q0.1 = TRUE -> Đã kích hoạt van làm mát Chuồng ${selectedBarn} (Nhiệt da lưng: ${val}°C, THI: ${calculatedTHI})`);
    }
  };

  const handleTriggerPreMilkingBoost = () => {
    setCoolingMode('boost');
    setFanSpeedPct(100);
    setCyclePhase('spray');
    setPhaseSecondsLeft(180);
    onDispatchAction?.(`⚡ [PLC S7-1200] LỆNH SIÊU TỐC: Kích hoạt làm mát trước vắt sữa cho Chuồng ${selectedBarn} (Quạt 100% 50Hz + Phun sương liên tục 15 phút)!`);
  };

  const formatMinSec = (totalSec: number) => {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}p ${s < 10 ? '0' : ''}${s}s`;
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#070B14] text-[#f1f5f9] overflow-hidden select-none font-mono">
      
      {/* 1. TOP HEADER: Slide 14 Objective & Water Saving KPI */}
      <div className="px-5 py-3 bg-[#0d1017] border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Droplets className="w-5 h-5 text-cyan-400" />
            <h1 className="text-sm font-bold text-white uppercase tracking-wider">
              LÀM MÁT THÔNG MINH // SMART COOLING & THI CONTROL
            </h1>
          </div>
          <span className="px-2 py-0.5 rounded text-[10px] bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
            TÍNH NĂNG CHỐT DEAL #1 (SLIDE 14)
          </span>
        </div>

        {/* Highlight KPI Badges */}
        <div className="flex items-center gap-3 text-xs">
          <div className="px-3 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 flex items-center gap-1.5 font-bold">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>TIẾT KIỆM 50% NƯỚC & CHỐNG THỐI MÓNG</span>
          </div>

          <button
            onClick={handleTriggerPreMilkingBoost}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs transition-all cursor-pointer shadow-sm active:scale-95"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Làm Mát Trước Vắt Sữa</span>
          </button>
        </div>
      </div>

      {/* 2. MAIN WORKSPACE: Left Thermal Viewport (7 cols) + Right SCADA Actuator Controls (5 cols) */}
      <div className="flex-1 grid grid-cols-12 gap-3 p-3 overflow-hidden min-h-0">
        
        {/* LEFT COLUMN: THERMAL CAMERA (CAM 06) & RADIOMETRIC ANALYSIS (7 COLS) */}
        <div className="col-span-12 xl:col-span-7 flex flex-col bg-[#0F172A] rounded-xl border border-[#1E293B] overflow-hidden shadow-sm">
          {/* Header of Thermal Viewport */}
          <div className="p-3 border-b border-[#1E293B] bg-black/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
              <div className="text-xs font-bold text-white">
                CAM 06 · CAMERA NHIỆT FLIR RADIOMETRIC ({selectedBarn})
              </div>
            </div>

            <div className="flex items-center gap-2 text-[10px]">
              <span className={`px-2 py-0.5 rounded border font-bold ${
                skinTemp >= 38.5 
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse' 
                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
              }`}>
                Da lưng: {skinTemp}°C {skinTemp >= 38.5 ? '(CẦN LÀM MÁT)' : '(ỔN ĐỊNH)'}
              </span>
              <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                THI: {calculatedTHI}
              </span>
            </div>
          </div>

          {/* Thermal Video Screen with Radiometric Spot-Meters */}
          <div className="relative flex-1 bg-black overflow-hidden flex items-center justify-center min-h-[240px]">
            <video
              src="/media/demo_box.mp4"
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover filter contrast-125"
            />

            {/* Thermal Palette Indicator Bar (Right side) */}
            <div className="absolute right-3 top-8 bottom-8 w-3 rounded-full bg-gradient-to-t from-blue-700 via-yellow-400 to-rose-600 border border-white/20 flex flex-col justify-between items-center py-1 text-[8px] text-white">
              <span>42°</span>
              <span>38°</span>
              <span>24°</span>
            </div>

            {/* Spot Meter 1 (Hốc Mắt) */}
            <div className="absolute top-[35%] left-[45%] transform -translate-x-1/2 -translate-y-1/2 pointer-events-none">
              <div className="w-9 h-9 border border-cyan-400/80 rounded-full flex items-center justify-center animate-ping opacity-30" />
              <div className="absolute top-0 left-11 px-2 py-1 rounded bg-black/85 backdrop-blur border border-cyan-400/40 text-[10px] text-cyan-300 whitespace-nowrap">
                <div>Điểm 1 (Hốc mắt): <strong>38.6°C</strong></div>
                <div className="text-[8.5px] text-neutral-400">Thân nhiệt hốc mắt chuẩn</div>
              </div>
            </div>

            {/* Spot Meter 2 (Da Lưng Bò CAM 06) */}
            <div className="absolute top-[50%] left-[25%] transform -translate-x-1/2 -translate-y-1/2 pointer-events-none">
              <div className="w-10 h-10 border border-rose-400/90 rounded-full flex items-center justify-center animate-pulse" />
              <div className="absolute top-0 left-12 px-2.5 py-1 rounded bg-black/85 backdrop-blur border border-rose-500/50 text-[10px] text-rose-300 whitespace-nowrap">
                <div>Điểm 2 (Da Lưng): <strong className="text-white text-sm">{skinTemp}°C</strong></div>
                <div className="text-[9px] text-amber-300 font-bold">
                  {skinTemp >= 38.5 ? '⚡ PLC KÍCH HOẠT CHU KỲ PHUN' : 'Nhiệt độ an toàn'}
                </div>
              </div>
            </div>

            {/* Bottom Overlay Status: Real-time Cycle Progress */}
            <div className="absolute bottom-2.5 left-2.5 right-2.5 p-2.5 rounded-lg bg-black/90 backdrop-blur border border-[#1E293B] text-[10.5px] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  cyclePhase === 'spray'
                    ? 'bg-cyan-500 text-black animate-pulse'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                }`}>
                  {cyclePhase === 'spray' ? '🚿 PHA 1: PHUN SƯƠNG (Q0.1 = HIGH)' : '💨 PHA 2: QUẠT BIẾN TẦN 48Hz (Q0.1 = LOW)'}
                </span>
                <span className="text-neutral-300">
                  Thời gian còn: <strong className="text-white">{formatMinSec(phaseSecondsLeft)}</strong>
                </span>
              </div>

              <div className="text-neutral-400 text-[10px]">
                Nền chuồng: <strong className="text-emerald-400 font-bold">KHÔ RÁO 100%</strong>
              </div>
            </div>
          </div>

          {/* Water Conservation Analytics Bar: 120L vs 58L */}
          <div className="p-3 bg-[#070B14] border-t border-[#1E293B] grid grid-cols-3 gap-2 shrink-0 text-center text-xs">
            <div className="p-2.5 rounded-lg bg-[#0F172A] border border-[#1E293B]">
              <span className="text-[10px] text-neutral-400 block">Truyền Thống (Phun liên tục)</span>
              <strong className="text-rose-400 text-sm">120 Lít / con / ngày</strong>
              <span className="text-[9px] text-neutral-500 block mt-0.5">Lãng phí nước · Thối móng</span>
            </div>

            <div className="p-2.5 rounded-lg bg-cyan-950/20 border border-cyan-500/30">
              <span className="text-[10px] text-cyan-400 block">SumoLab Smart Cooling</span>
              <strong className="text-cyan-300 text-sm">58 Lít / con / ngày</strong>
              <span className="text-[9px] text-cyan-400 block mt-0.5">Chu kỳ 3p phun / 5p nghỉ</span>
            </div>

            <div className="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-500/30">
              <span className="text-[10px] text-emerald-400 block">Hiệu Quả Tiết Kiệm</span>
              <strong className="text-emerald-300 text-sm">-51.6% NƯỚC</strong>
              <span className="text-[9px] text-emerald-400 block mt-0.5">Chống thối móng tuyệt đối</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: SCADA DEMO CONTROLS & INTERACTIVE SLIDERS (5 COLS) */}
        <div className="col-span-12 xl:col-span-5 flex flex-col bg-[#0F172A] rounded-xl border border-[#1E293B] overflow-hidden shadow-sm">
          {/* Header */}
          <div className="p-3 border-b border-[#1E293B] bg-black/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              <div className="text-xs font-bold text-white uppercase">
                BẢNG ĐIỀU KHIỂN & GIẢ LẬP DEMO (SCADA CONTROLS)
              </div>
            </div>

            <select
              value={selectedBarn}
              onChange={e => setSelectedBarn(e.target.value)}
              className="px-2.5 py-1 rounded bg-[#070B14] border border-[#1E293B] text-xs text-white cursor-pointer"
            >
              {['B-01', 'B-02', 'B-03', 'B-04', 'B-05', 'B-06', 'B-07', 'B-08'].map(b => (
                <option key={b} value={b}>Chuồng {b}</option>
              ))}
            </select>
          </div>

          <div className="flex-1 p-3 overflow-y-auto space-y-3">
            {/* 1. INTERACTIVE DEMO SLIDERS BOX (Trình diễn trực tiếp với khách) */}
            <div className="p-3.5 rounded-xl bg-[#070B14] border border-[#1E293B] space-y-3">
              <div className="text-[10.5px] text-amber-400 uppercase tracking-wider flex items-center justify-between font-bold">
                <span>THANH TRƯỢT GIẢ LẬP DEMO THUYẾT TRÌNH</span>
                <span className="text-neutral-400 text-[10px]">KÉO ĐỂ THỬ NGHIỆM</span>
              </div>

              {/* Slider 1: Da Lưng Bò (CAM 06) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-300">Nhiệt Độ Da Lưng (CAM 06 FLIR):</span>
                  <span className={`text-sm font-bold ${skinTemp >= 38.5 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {skinTemp}°C {skinTemp >= 38.5 ? '⚡ KÍCH HOẠT' : ''}
                  </span>
                </div>
                <input
                  type="range"
                  min="36.0"
                  max="41.0"
                  step="0.1"
                  value={skinTemp}
                  onChange={e => handleSliderChangeSkinTemp(Number(e.target.value))}
                  className="w-full accent-rose-400 cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-neutral-500">
                  <span>36.0°C (Mát)</span>
                  <span>Ngưỡng kích hoạt: 38.5°C</span>
                  <span>41.0°C (Sốt cao)</span>
                </div>
              </div>

              {/* Slider 2: Nhiệt Độ Môi Trường */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-300">Nhiệt Độ Chuồng Trại:</span>
                  <span className="text-white font-bold">{ambientTemp}°C</span>
                </div>
                <input
                  type="range"
                  min="22.0"
                  max="38.0"
                  step="0.5"
                  value={ambientTemp}
                  onChange={e => setAmbientTemp(Number(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              {/* Slider 3: Độ Ẩm */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-300">Độ Ẩm Không Khí:</span>
                  <span className="text-white font-bold">{humidity}% (THI: {calculatedTHI})</span>
                </div>
                <input
                  type="range"
                  min="40"
                  max="95"
                  step="1"
                  value={humidity}
                  onChange={e => setHumidity(Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
            </div>

            {/* 2. CHU KỲ VÀNG "3 PHÚT PHUN / 5 PHÚT NGHỈ" SPEC */}
            <div className="p-3.5 rounded-xl bg-[#070B14] border border-[#1E293B] space-y-2 text-xs">
              <div className="text-[10.5px] text-cyan-300 font-bold uppercase tracking-wider flex items-center justify-between">
                <span>CHU KỲ VÀNG "3 PHÚT PHUN / 5 PHÚT NGHỈ"</span>
                <span className="text-emerald-400">PLC S7-1200 AUTO</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className={`p-2.5 rounded-lg border transition-all ${
                  cyclePhase === 'spray'
                    ? 'bg-cyan-500/20 border-cyan-400 shadow-sm'
                    : 'bg-black/30 border-white/[0.06] opacity-60'
                }`}>
                  <div className="text-[10px] text-cyan-300 font-bold">PHA 1: PHUN SƯƠNG (180s)</div>
                  <div className="text-white font-bold text-sm mt-0.5">Làm ướt lông lưng</div>
                  <div className="text-[9px] text-neutral-400 mt-1">PLC: %Q0.1 = HIGH (Không giọt nền)</div>
                </div>

                <div className={`p-2.5 rounded-lg border transition-all ${
                  cyclePhase === 'rest'
                    ? 'bg-emerald-500/20 border-emerald-400 shadow-sm'
                    : 'bg-black/30 border-white/[0.06] opacity-60'
                }`}>
                  <div className="text-[10px] text-emerald-300 font-bold">PHA 2: NGHỈ + QUẠT (300s)</div>
                  <div className="text-white font-bold text-sm mt-0.5">Bốc hơi thu nhiệt</div>
                  <div className="text-[9px] text-neutral-400 mt-1">VFD: 48Hz (Nền khô 100%)</div>
                </div>
              </div>
            </div>

            {/* 3. BUSINESS IMPACT CALLOUT BOX */}
            <div className="p-3 rounded-xl bg-cyan-950/20 border border-cyan-500/30 space-y-1.5 text-xs">
              <div className="text-cyan-300 font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                <span>Giá Trị Kinh Tế Cho TH True Milk (Slide 14)</span>
              </div>
              <p className="text-[10.5px] text-neutral-300 leading-relaxed font-sans">
                Giảm 51.6% hóa đơn nước tưới trại, ngăn chặn hoàn toàn nguy cơ thối móng và sụt giảm sữa do stress nhiệt, tăng năng suất sữa trung bình 1.5 – 2.0 Lít/bò/ngày trong mùa nóng.
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="p-2.5 bg-[#05080f] border-t border-[#1E293B] text-[10.5px] text-neutral-400 flex items-center justify-between shrink-0">
            <span>Van làm mát PLC: <strong>%Q0.1 Online</strong></span>
            <span className="text-emerald-400 font-bold">Tiết kiệm 50% Nước</span>
          </div>
        </div>

      </div>

    </div>
  );
}
