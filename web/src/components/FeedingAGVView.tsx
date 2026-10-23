import { useState } from 'react';
import { 
  Bot, 
  Battery, 
  Play, 
  Pause, 
  Home, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle,
  RotateCw,
  Sliders,
  Layers,
  Zap
} from 'lucide-react';

interface FeedingAGVViewProps {
  onDispatchAction?: (msg: string) => void;
}

export default function FeedingAGVView({ onDispatchAction }: FeedingAGVViewProps) {
  const [selectedBarn, setSelectedBarn] = useState<string>('B-01');
  const [agvStatus, setAgvStatus] = useState<'running' | 'idle' | 'charging'>('idle');
  const [agvPositionMeter, setAgvPositionMeter] = useState<number>(18);
  const [isSimulatingFeedDepleted, setIsSimulatingFeedDepleted] = useState<boolean>(false);
  const [depthVisualMode, setDepthVisualMode] = useState<'pointcloud' | 'rgbd' | 'mesh'>('pointcloud');

  // Trigger Demo: Bò húc cỏ xa > 80cm
  const handleSimulateDepletedReach = () => {
    setIsSimulatingFeedDepleted(true);
    setAgvStatus('running');
    onDispatchAction?.(`⚠️ [CAM 04 ORBBEC] PHÁT HIỆN BÒ HÚC CỎ XA > 80CM TẠI CHUỒNG ${selectedBarn}! Vùng trong tầm với (0–80cm) sụt giảm < 25% -> TỰ ĐỘNG ĐIỀU ĐỘNG ROBOT AGV #01 VUN CỎ!`);
    
    // Simulate AGV driving along 60m
    let pos = 0;
    const interval = setInterval(() => {
      pos += 5;
      if (pos >= 60) {
        clearInterval(interval);
        setAgvPositionMeter(60);
        setAgvStatus('idle');
        setIsSimulatingFeedDepleted(false);
        onDispatchAction?.(`✓ [ROBOT AGV #01] Hoàn tất 60m hành trình vun cỏ máng ăn Chuồng ${selectedBarn}. Lớp cỏ đã dồn về mép máng (0–80cm) 100%!`);
      } else {
        setAgvPositionMeter(pos);
      }
    }, 700);
  };

  const handleManualDispatch = () => {
    setAgvStatus('running');
    onDispatchAction?.(`🚀 [ROBOT AGV #01] Đã phát lệnh xuất phát hành trình tuần tra vun cỏ Chuồng ${selectedBarn}!`);
  };

  const handlePause = () => {
    setAgvStatus('idle');
    onDispatchAction?.('⏸️ [ROBOT AGV #01] Đã tạm dừng hoạt động.');
  };

  const handleDock = () => {
    setAgvStatus('charging');
    setAgvPositionMeter(0);
    onDispatchAction?.('🔌 [ROBOT AGV #01] Đang di chuyển về Dock sạc tự động tại đầu chuồng.');
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#070B14] text-[#f1f5f9] overflow-hidden select-none font-mono">
      
      {/* 1. TOP HEADER: Slide 14 Objective & Labor Reduction KPI */}
      <div className="px-5 py-3 bg-[#0d1017] border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-purple-400" />
            <h1 className="text-sm font-bold text-white uppercase tracking-wider">
              ROBOT AGV VUN CỎ & MÁNG ĂN 3D POINTCLOUD (SLIDE 14)
            </h1>
          </div>
          <span className="px-2 py-0.5 rounded text-[10px] bg-purple-500/15 text-purple-300 border border-purple-500/30">
            TÍNH NĂNG CHỐT DEAL #2 (SLIDE 14)
          </span>
        </div>

        {/* Labor Saving Highlight Badges */}
        <div className="flex items-center gap-3 text-xs">
          <div className="px-3 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 flex items-center gap-1.5 font-bold">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>GIẢM 70% NHÂN CÔNG QUÉT CỎ & TĂNG DMI</span>
          </div>

          <button
            onClick={handleSimulateDepletedReach}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-500 hover:bg-purple-400 text-white font-bold text-xs transition-all cursor-pointer shadow-sm active:scale-95"
            title="Kích hoạt kịch bản demo: Bò húc cỏ xa > 80cm -> Tự động gọi AGV"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>DEMO: BÒ HÚC CỎ XA &gt; 80CM</span>
          </button>
        </div>
      </div>

      {/* 2. MAIN WORKSPACE: Left 3D PointCloud (7 cols) + Right AGV Fleet Station (5 cols) */}
      <div className="flex-1 grid grid-cols-12 gap-3 p-3 overflow-hidden min-h-0">
        
        {/* LEFT COLUMN: CAM 04 3D ORBBEC POINTCLOUD PROFILE (7 COLS) */}
        <div className="col-span-12 xl:col-span-7 flex flex-col bg-[#0F172A] rounded-xl border border-[#1E293B] overflow-hidden shadow-sm">
          {/* Header */}
          <div className="p-3 border-b border-[#1E293B] bg-black/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-400 animate-pulse" />
              <div className="text-xs font-bold text-white">
                CAM 04 · CAMERA 3D RGB-D ORBBEC GIÁM SÁT MÁNG CỎ ({selectedBarn})
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[10px]">
              {(['pointcloud', 'rgbd', 'mesh'] as const).map(m => (
                <button
                  key={m}
                  onClick={() => setDepthVisualMode(m)}
                  className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                    depthVisualMode === m 
                      ? 'bg-purple-500 text-white font-bold' 
                      : 'bg-white/[0.05] text-neutral-400 hover:text-white'
                  }`}
                >
                  {m === 'pointcloud' && 'PointCloud 3D'}
                  {m === 'rgbd' && 'RGB-D Color'}
                  {m === 'mesh' && 'Lưới Thể Tích'}
                </button>
              ))}
            </div>
          </div>

          {/* Depth Video Screen with 0-80cm Crosshair Overlays */}
          <div className="relative flex-1 bg-black overflow-hidden flex items-center justify-center min-h-[240px]">
            <video
              src="/media/demo_depth.mp4"
              autoPlay
              loop
              muted
              playsInline
              className={`w-full h-full object-cover ${depthVisualMode === 'pointcloud' ? 'filter invert hue-rotate-90' : ''}`}
            />

            {/* In-Reach vs Out-of-Reach Indicator Box */}
            <div className="absolute top-2.5 left-2.5 px-3 py-2 rounded-lg bg-black/85 backdrop-blur border border-[#1E293B] text-[10.5px] space-y-1">
              <div className="text-purple-300 font-bold flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-purple-400" />
                <span>PHÂN TÍCH TẦM VỚI MÁNG ĂN (SLIDE 14)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-neutral-400">Vùng Trong Tầm Với (0–80cm):</span>
                <strong className={isSimulatingFeedDepleted ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                  {isSimulatingFeedDepleted ? '22% (HỤT CỎ)' : '78% (ĐẦY ĐỦ)'}
                </strong>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-neutral-400">Vùng Bị Đẩy Xa (&gt;80cm):</span>
                <strong className={isSimulatingFeedDepleted ? 'text-amber-400 font-bold' : 'text-neutral-300'}>
                  {isSimulatingFeedDepleted ? '78% TỒN ĐỌNG (CẦN AGV VUN)' : '22% Tồn'}
                </strong>
              </div>
            </div>

            {/* Alert Tag when Feed Depleted in Reach Zone */}
            {isSimulatingFeedDepleted && (
              <div className="absolute top-2.5 right-2.5 px-3 py-2 rounded-lg bg-rose-950/85 backdrop-blur border border-rose-500/50 text-rose-200 text-[10.5px] animate-pulse">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  <span>CỜ BÁO ĐỘNG: BÒ KHÔNG VỚI TỚI CỎ!</span>
                </div>
                <div className="text-[9.5px] text-neutral-300 mt-0.5">
                  Robot AGV #01 tự động kích hoạt vun dồn về mép máng
                </div>
              </div>
            )}

            {/* Bottom Status Bar */}
            <div className="absolute bottom-2.5 left-2.5 right-2.5 p-2 rounded-lg bg-black/85 backdrop-blur border border-white/10 text-[10px] flex items-center justify-between">
              <span className="text-neutral-300">
                CAM 04 Orbbec 3D: <strong className="text-white">Sai số thể tích &lt; 3.5%</strong>
              </span>
              <span className="text-purple-300 font-bold">
                AGV ĐANG Ở VỊ TRÍ: {agvPositionMeter}m / 60m
              </span>
            </div>
          </div>

          {/* CROSS-SECTION PROFILE: 0cm - 80cm (IN-REACH) vs >80cm (OUT-OF-REACH) */}
          <div className="p-3 bg-[#070B14] border-t border-[#1E293B] flex flex-col gap-2 shrink-0 text-xs">
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span className="font-bold text-white">Mặt Cắt Ngang Máng Cỏ 3D (Bunk Cross-Section Profile):</span>
              <span className={isSimulatingFeedDepleted ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                {isSimulatingFeedDepleted ? 'Bò đã húc văng cỏ ra ngoài khoảng cách 80cm!' : 'Lớp cỏ phân bố đều trong tầm với'}
              </span>
            </div>

            {/* Cross Section Visual Bar */}
            <div className="grid grid-cols-2 gap-2">
              {/* In-Reach Zone (0 - 80cm) */}
              <div className={`p-2 rounded-lg border transition-all ${
                isSimulatingFeedDepleted
                  ? 'bg-rose-950/20 border-rose-500/40 text-rose-300'
                  : 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300'
              }`}>
                <div className="flex justify-between items-center text-[10px]">
                  <span className="font-bold">VÙNG TRONG TẦM VỚI (0 – 80cm)</span>
                  <span className="font-bold">{isSimulatingFeedDepleted ? 'CỎ MỎNG 4cm' : 'CỎ DÀY 18cm'}</span>
                </div>
                <div className="w-full bg-black/50 h-3 rounded-full mt-1.5 overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-500 ${isSimulatingFeedDepleted ? 'bg-rose-500 w-[22%]' : 'bg-emerald-500 w-[78%]'}`} 
                  />
                </div>
                <div className="text-[9px] text-neutral-400 mt-1">Bò ăn được trực tiếp từ gờ máng</div>
              </div>

              {/* Out-of-Reach Zone (> 80cm) */}
              <div className={`p-2 rounded-lg border transition-all ${
                isSimulatingFeedDepleted
                  ? 'bg-amber-950/20 border-amber-500/40 text-amber-300'
                  : 'bg-[#0F172A] border-white/[0.06] text-neutral-400'
              }`}>
                <div className="flex justify-between items-center text-[10px]">
                  <span className="font-bold">VÙNG BỊ ĐẨY XA (&gt; 80cm)</span>
                  <span className="font-bold">{isSimulatingFeedDepleted ? 'CỎ TỒN 24cm (VĂNG XA)' : 'CỎ TỒN 6cm'}</span>
                </div>
                <div className="w-full bg-black/50 h-3 rounded-full mt-1.5 overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-500 ${isSimulatingFeedDepleted ? 'bg-amber-500 w-[78%]' : 'bg-neutral-600 w-[22%]'}`} 
                  />
                </div>
                <div className="text-[9px] text-neutral-400 mt-1">Cần Robot AGV dồn cỏ về mép máng</div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: ROBOT AGV FLEET TELEMETRY & 60M TRACK (5 COLS) */}
        <div className="col-span-12 xl:col-span-5 flex flex-col bg-[#0F172A] rounded-xl border border-[#1E293B] overflow-hidden shadow-sm">
          {/* Header */}
          <div className="p-3 border-b border-[#1E293B] bg-black/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-purple-400" />
              <div>
                <div className="text-xs font-bold text-white uppercase">
                  TRẠM ĐIỀU HÀNH ROBOT AGV VUN CỎ
                </div>
                <div className="text-[10px] text-neutral-400">
                  Model: SumoLab AGV-Feed-X1 · Chuỗi hành lang 60m
                </div>
              </div>
            </div>

            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              agvStatus === 'running'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse'
                : (agvStatus === 'charging' 
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' 
                    : 'bg-white/[0.06] text-neutral-400')
            }`}>
              {agvStatus === 'running' && 'ĐANG VUN CỎ (RUNNING)'}
              {agvStatus === 'charging' && 'ĐANG SẠC PIN (DOCK)'}
              {agvStatus === 'idle' && 'CHỜ LỆNH (STANDBY)'}
            </span>
          </div>

          <div className="flex-1 p-3 overflow-y-auto space-y-3">
            {/* 1. AGV Live Status Dashboard */}
            <div className="p-3.5 rounded-xl bg-[#070B14] border border-[#1E293B] space-y-2">
              <div className="text-[10.5px] text-neutral-400 uppercase tracking-wider flex items-center justify-between">
                <span>THÔNG SỐ KỸ THUẬT ROBOT AGV</span>
                <span className="text-purple-300 font-bold">LIDAR SLAM 2D/3D</span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2 rounded-lg bg-[#0F172A] border border-white/[0.04]">
                  <span className="text-[10px] text-neutral-400 block">Pin Lithium</span>
                  <span className="text-lg font-bold text-emerald-400 flex items-center justify-center gap-1">
                    <Battery className="w-4 h-4" /> 88%
                  </span>
                  <span className="text-[9px] text-neutral-500 block">4.5h chạy</span>
                </div>

                <div className="p-2 rounded-lg bg-[#0F172A] border border-white/[0.04]">
                  <span className="text-[10px] text-neutral-400 block">Vận Tốc Vun</span>
                  <span className="text-lg font-bold text-white">0.5 m/s</span>
                  <span className="text-[9px] text-neutral-500 block">Chổi 450 RPM</span>
                </div>

                <div className="p-2 rounded-lg bg-[#0F172A] border border-white/[0.04]">
                  <span className="text-[10px] text-neutral-400 block">Vị Trí Máng 60m</span>
                  <span className="text-lg font-bold text-purple-300">{agvPositionMeter}m</span>
                  <span className="text-[9px] text-neutral-500 block">Tiến trình {Math.round((agvPositionMeter/60)*100)}%</span>
                </div>
              </div>
            </div>

            {/* 2. Visual 60m Track Simulation (Mô phỏng đường chạy 60m dọc chuồng) */}
            <div className="p-3.5 rounded-xl bg-[#070B14] border border-[#1E293B] space-y-2 text-xs">
              <div className="flex items-center justify-between text-[10.5px] text-neutral-400">
                <span>ĐƯỜNG RAY HÀNH LANG 60M (CHÙM CẢM BIẾN LIDAR):</span>
                <span className="text-amber-400 font-bold">AGV: {agvPositionMeter}m / 60m</span>
              </div>

              {/* 60m Track Bar with moving AGV icon */}
              <div className="relative h-9 rounded-lg bg-[#0F172A] border border-white/[0.08] flex items-center px-2 overflow-hidden">
                {/* Track ruler lines */}
                <div className="absolute inset-0 flex justify-between px-3 items-center pointer-events-none opacity-20 text-[8px]">
                  <span>0m</span>
                  <span>15m</span>
                  <span>30m</span>
                  <span>45m</span>
                  <span>60m</span>
                </div>

                {/* Moving AGV Robot Indicator */}
                <div 
                  className="absolute top-1 bottom-1 w-10 rounded-md bg-purple-500 text-white flex items-center justify-center shadow-lg shadow-purple-500/50 transition-all duration-300"
                  style={{ left: `calc(${(agvPositionMeter / 60) * 82}% + 4px)` }}
                >
                  <Bot className="w-5 h-5 animate-pulse" />
                </div>
              </div>
            </div>

            {/* 3. Action Buttons (Điều động trực tiếp) */}
            <div className="p-3.5 rounded-xl bg-[#070B14] border border-[#1E293B] space-y-2">
              <div className="text-[10.5px] text-neutral-400 uppercase tracking-wider">
                LỆNH ĐIỀU ĐỘNG AGV
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={handleManualDispatch}
                  className="p-2.5 rounded-lg bg-purple-500 hover:bg-purple-400 text-white font-bold text-xs flex flex-col items-center justify-center gap-1 transition-all cursor-pointer shadow-sm active:scale-95"
                >
                  <Play className="w-4 h-4" />
                  <span>Chạy Vun Cỏ</span>
                </button>

                <button
                  onClick={handlePause}
                  className="p-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-neutral-300 font-bold text-xs flex flex-col items-center justify-center gap-1 border border-white/[0.08] transition-all cursor-pointer"
                >
                  <Pause className="w-4 h-4" />
                  <span>Tạm Dừng</span>
                </button>

                <button
                  onClick={handleDock}
                  className="p-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-neutral-300 font-bold text-xs flex flex-col items-center justify-center gap-1 border border-white/[0.08] transition-all cursor-pointer"
                >
                  <Home className="w-4 h-4" />
                  <span>Về Trạm Sạc</span>
                </button>
              </div>
            </div>

            {/* 4. Business Value: Giảm 70% nhân công (Slide 14) */}
            <div className="p-3 rounded-xl bg-purple-950/20 border border-purple-500/30 space-y-1.5 text-xs">
              <div className="text-purple-300 font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-purple-400" />
                <span>Hiệu Quả Chốt Hợp Đồng (Slide 14)</span>
              </div>
              <p className="text-[10.5px] text-neutral-300 leading-relaxed font-sans">
                Giảm 70% chi phí nhân công cào quét cỏ thủ công, đảm bảo đàn bò luôn có thức ăn tươi ngon trong tầm với 24/7, tăng sản lượng thu nhận chất khô (DMI) giúp sản lượng sữa tăng 1.0 – 1.5 Lít/con/ngày.
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="p-2.5 bg-[#05080f] border-t border-[#1E293B] text-[10.5px] text-neutral-400 flex items-center justify-between shrink-0">
            <span>Cảm biến LiDAR: <strong>An toàn 360°</strong></span>
            <span className="text-purple-300 font-bold">Giảm 70% Nhân Công</span>
          </div>
        </div>

      </div>

    </div>
  );
}
