import { useState, useRef } from 'react';
import { 
  GitBranch, 
  Activity, 
  Play, 
  Pause, 
  RotateCcw, 
  SkipBack, 
  SkipForward, 
  AlertTriangle, 
  CheckCircle2, 
  FileText, 
  Stethoscope, 
  Sparkles,
  Zap,
  Sliders,
  ChevronRight
} from 'lucide-react';
import HoofAnatomyDiagram from './HoofAnatomyDiagram';
import { CowAlert } from '../types';

interface DraftingGateViewProps {
  alerts: CowAlert[];
  onDispatchAction?: (msg: string) => void;
}

export default function DraftingGateView({
  alerts,
  onDispatchAction
}: DraftingGateViewProps) {
  // Video player controls state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(0.5); // Default slow-mo 0.5x
  const [showSkeletonOverlay, setShowSkeletonOverlay] = useState<boolean>(true);
  const [gateActuated, setGateActuated] = useState<boolean>(false);
  const [targetGateBarn, setTargetGateBarn] = useState<'T-01' | 'T-02'>('T-01');

  // Trigger Demo: Kích hoạt PLC tách đàn bò què
  const handleTriggerSortingDemo = () => {
    setGateActuated(true);
    onDispatchAction?.(`[PLC S7-1200 | 192.168.1.10] XUNG ĐIỆN %Q0.4 = PULSE HIGH -> Xi-lanh khí nén đóng CỔNG TÁCH ĐÀN trong 0.8s! Đã gạt cá thể bò #VN-8842 (Sprecher Score: 3.8) vào Ô Bệnh Xá ${targetGateBarn}!`);
  };

  const handleResetGate = () => {
    setGateActuated(false);
    onDispatchAction?.('[CỔNG PLC] Cổng tách đàn tự động PLC đã hồi vị trí ban đầu (Lối về chuồng sản xuất B-01).');
  };

  const handleStepFrame = (frames: number) => {
    if (videoRef.current) {
      videoRef.current.pause();
      setIsPlaying(false);
      videoRef.current.currentTime += frames * (1 / 30); // 30 fps
    }
  };

  const handleTogglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeed(speed);
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#070B14] text-[#f1f5f9] overflow-hidden select-none font-mono">
      
      {/* 1. TOP HEADER: Slide 06 & 08 Objective */}
      <div className="px-5 py-3 bg-[#0d1017] border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-rose-400" />
            <h1 className="text-sm font-bold text-white uppercase tracking-wider">
              CỔNG TÁCH ĐÀN TỰ ĐỘNG PLC & BỆNH XÁ THÚ Y (SLIDE 06 & 08)
            </h1>
          </div>
          <span className="px-2 py-0.5 rounded text-[10px] bg-rose-500/15 text-rose-300 border border-rose-500/30">
            TỰ ĐỘNG PHÂN ĐÀN 100% QUA PLC S7-1200
          </span>
        </div>

        {/* Action Demo Button */}
        <div className="flex items-center gap-3 text-xs">
          <button
            onClick={handleTriggerSortingDemo}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs transition-all cursor-pointer shadow-lg shadow-rose-500/30 active:scale-95 animate-pulse"
          >
            <Zap className="w-4 h-4" />
            <span>DEMO: PHÁT HIỆN BÒ QUÈ & KÍCH HOẠT PLC GẠT CỔNG</span>
          </button>
        </div>
      </div>

      {/* 2. MAIN WORKSPACE: Left Slow-mo Player (7 cols) + Right Sorting Logic & Hoof Record (5 cols) */}
      <div className="flex-1 grid grid-cols-12 gap-3 p-3 overflow-hidden min-h-0">
        
        {/* LEFT COLUMN: FRAME-BY-FRAME GAIT ANALYZER (7 COLS) */}
        <div className="col-span-12 xl:col-span-7 flex flex-col bg-[#0F172A] rounded-xl border border-[#1E293B] overflow-hidden shadow-sm">
          {/* Header of Video Viewport */}
          <div className="p-3 border-b border-[#1E293B] bg-black/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
              <div className="text-xs font-bold text-white">
                CAM 02 · TRÌNH SOI DÁNG ĐI TUA CHẬM TỪNG KHUNG HÌNH (LỐI VẮT SỮA)
              </div>
            </div>

            <div className="flex items-center gap-2 text-[10px]">
              <button
                onClick={() => setShowSkeletonOverlay(!showSkeletonOverlay)}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                  showSkeletonOverlay 
                    ? 'bg-amber-500 text-black font-bold' 
                    : 'bg-white/[0.05] text-neutral-400 hover:text-white'
                }`}
              >
                {showSkeletonOverlay ? '✓ 18 KHỚP XƯƠNG BẬT' : 'TẮT KHUNG XƯƠNG'}
              </button>
              <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold">
                BÒ #VN-8842 (SPRECHER 3.8)
              </span>
            </div>
          </div>

          {/* Video Viewport with Interactive Skeleton Canvas Overlay */}
          <div className="relative flex-1 bg-black overflow-hidden flex items-center justify-center min-h-[240px]">
            <video
              ref={videoRef}
              src="/media/real_model_cbvd100_ai.mp4"
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />

            {/* Skeleton & Back-Arch Angle HUD Overlay */}
            {showSkeletonOverlay && (
              <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100">
                {/* Back Arch Angle measurement arc */}
                <path d="M 28,52 Q 48,40 68,54" fill="none" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="3,1" />
                <circle cx="48" cy="40" r="2.2" fill="#ef4444" />
                <text x="48" y="34" fill="#fca5a5" fontSize="3.2" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  GÓC GÙ LƯNG: 138° [ĐAU MÓNG]
                </text>

                {/* 18 Keypoints */}
                <circle cx="30" cy="52" r="1.5" fill="#f59e0b" />
                <circle cx="68" cy="54" r="1.5" fill="#f59e0b" />
                
                {/* Front Left / Right */}
                <line x1="30" y1="52" x2="32" y2="72" stroke="#10b981" strokeWidth="1" />
                <line x1="32" y1="72" x2="34" y2="86" stroke="#10b981" strokeWidth="1" />
                <circle cx="32" cy="72" r="1.5" fill="#10b981" />
                <circle cx="34" cy="86" r="1.8" fill="#10b981" />

                {/* Hind Left / Right (HR Diseased) */}
                <line x1="68" y1="54" x2="66" y2="72" stroke="#ef4444" strokeWidth="1.2" />
                <line x1="66" y1="72" x2="70" y2="88" stroke="#ef4444" strokeWidth="1.5" />
                <circle cx="66" cy="72" r="1.5" fill="#ef4444" />
                <circle cx="70" cy="88" r="2.5" fill="#ef4444" className="animate-ping" />
                <text x="70" y="95" fill="#f87171" fontSize="2.8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  HR VIÊM KẼ MÓNG
                </text>
              </svg>
            )}

            {/* Top Right Sprecher Tag */}
            <div className="absolute top-2.5 right-2.5 p-2.5 rounded-lg bg-black/85 backdrop-blur border border-rose-500/50 text-[10.5px] space-y-0.5 text-right">
              <div className="text-rose-400 font-bold">SPRECHER GAIT SCORE: 3.8 / 5.0</div>
              <div className="text-neutral-300">Sản lượng sữa: <strong className="text-rose-400">-44% (-14.3L)</strong></div>
              <div className="text-amber-300 text-[9.5px]">Độ bất đối xứng bước chân: 45%</div>
            </div>

            {/* Sorting Gate Actuation Animated Banner */}
            {gateActuated && (
              <div className="absolute bottom-3 left-3 right-3 p-2.5 rounded-lg bg-rose-600/90 backdrop-blur border border-white text-white text-xs flex items-center justify-between shadow-2xl animate-in zoom-in-95 duration-200">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
                  <span><strong>PLC S7-1200 ACTIVATED:</strong> Cổng gạt đã đóng góc 45° &rarr; Chuyển bò vào <strong>Ô Bệnh Xá {targetGateBarn}</strong>!</span>
                </div>
                <button
                  onClick={handleResetGate}
                  className="px-2 py-0.5 rounded bg-black/40 hover:bg-black/60 text-[10px] font-bold border border-white/20 transition-colors cursor-pointer"
                >
                  Hồi Cổng Lại
                </button>
              </div>
            )}
          </div>

          {/* Clinical Slow-Mo & Step-Frame Control Bar */}
          <div className="p-3 bg-[#070B14] border-t border-[#1E293B] flex flex-wrap items-center justify-between gap-3 shrink-0 text-xs">
            {/* Play/Pause & Step Frame Buttons */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleTogglePlay}
                className="p-2 rounded-lg bg-amber-500 text-black hover:bg-amber-400 font-bold transition-all cursor-pointer shadow-sm"
                title={isPlaying ? 'Tạm dừng video' : 'Tiếp tục phát'}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>

              <button
                onClick={() => handleStepFrame(-1)}
                className="px-2.5 py-1.5 rounded-lg bg-[#0F172A] hover:bg-white/[0.08] border border-white/[0.08] text-neutral-300 flex items-center gap-1 transition-colors cursor-pointer text-[10px]"
                title="Lùi 1 khung hình (-1 frame)"
              >
                <SkipBack className="w-3.5 h-3.5" />
                <span>-1F</span>
              </button>

              <button
                onClick={() => handleStepFrame(1)}
                className="px-2.5 py-1.5 rounded-lg bg-[#0F172A] hover:bg-white/[0.08] border border-white/[0.08] text-neutral-300 flex items-center gap-1 transition-colors cursor-pointer text-[10px]"
                title="Tiến 1 khung hình (+1 frame)"
              >
                <span>+1F</span>
                <SkipForward className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Playback Speeds: 0.25x / 0.5x / 1.0x */}
            <div className="flex items-center gap-1 text-[10.5px]">
              <span className="text-neutral-400 mr-1">Tốc độ tua:</span>
              {[0.25, 0.5, 1.0].map(s => (
                <button
                  key={s}
                  onClick={() => handleSpeedChange(s)}
                  className={`px-2 py-1 rounded font-bold transition-all cursor-pointer ${
                    playbackSpeed === s
                      ? 'bg-amber-500 text-black'
                      : 'bg-[#0F172A] text-neutral-400 hover:text-white border border-white/[0.06]'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            {/* Gate Target Selector */}
            <div className="flex items-center gap-1.5 text-[10.5px]">
              <span className="text-neutral-400">Ô gạt đích:</span>
              <button
                onClick={() => setTargetGateBarn('T-01')}
                className={`px-2 py-1 rounded font-bold cursor-pointer transition-all ${
                  targetGateBarn === 'T-01' ? 'bg-rose-500 text-white' : 'bg-[#0F172A] text-neutral-400'
                }`}
              >
                T-01 (Móng)
              </button>
              <button
                onClick={() => setTargetGateBarn('T-02')}
                className={`px-2 py-1 rounded font-bold cursor-pointer transition-all ${
                  targetGateBarn === 'T-02' ? 'bg-rose-500 text-white' : 'bg-[#0F172A] text-neutral-400'
                }`}
              >
                T-02 (Cách ly)
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: PLC GATE LOGIC DIAGRAM & HOOF ANATOMY (5 COLS) */}
        <div className="col-span-12 xl:col-span-5 flex flex-col bg-[#0F172A] rounded-xl border border-[#1E293B] overflow-hidden shadow-sm">
          {/* Header */}
          <div className="p-3 border-b border-[#1E293B] bg-black/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-rose-400" />
              <div>
                <div className="text-xs font-bold text-white uppercase">
                  SƠ ĐỒ CỔNG GẠT PLC & BỆNH ÁN MÓNG CHÂN
                </div>
                <div className="text-[10px] text-neutral-400">
                  Slide 06 & 08 · Tách đàn tự động & Thú y
                </div>
              </div>
            </div>

            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              gateActuated 
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse' 
                : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
            }`}>
              {gateActuated ? 'CỔNG GẠT: ĐANG ĐÓNG ĐÍCH T-01' : 'CỔNG: VỀ CHUỒNG SX (B-01)'}
            </span>
          </div>

          <div className="flex-1 p-3 overflow-y-auto space-y-3">
            {/* 1. PLC Auto-Sorting Gate Logic Diagram (Slide 06) */}
            <div className="p-3 rounded-xl bg-[#070B14] border border-[#1E293B] space-y-2 text-xs">
              <div className="text-[10.5px] text-neutral-400 uppercase tracking-wider flex items-center justify-between font-bold">
                <span>LOGIC TÁCH ĐÀN TỰ ĐỘNG PLC S7-1200</span>
                <span className="text-cyan-400">PULSE: 0.8 GIÂY</span>
              </div>

              {/* Logic Flow SVG Diagram */}
              <div className="p-2.5 rounded-lg bg-black/50 border border-white/[0.04] space-y-2 text-[10.5px]">
                <div className="flex items-center justify-between">
                  <span className="text-neutral-400">1. CAM 02 & CAM 03:</span>
                  <span className="text-white font-bold">Sprecher 3.8 + Sốt 39.8°C</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-neutral-400">2. Ngưỡng Logic:</span>
                  <span className="text-rose-400 font-bold">Sprecher &gt; 3.0 (KÍCH HOẠT LỆNH)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-neutral-400">3. Tủ PLC S7-1200:</span>
                  <span className="text-cyan-300 font-bold">%Q0.4 = PULSE 24VDC (Xi-lanh mở)</span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-white/[0.06]">
                  <span className="text-neutral-400">4. Hướng di chuyển:</span>
                  <span className="text-amber-400 font-bold">Gạt sang Chuồng Bệnh Xá {targetGateBarn}</span>
                </div>
              </div>
            </div>

            {/* 2. Interactive Hoof Anatomy Diagram */}
            <div className="p-3 rounded-xl bg-[#070B14] border border-[#1E293B] space-y-2">
              <div className="text-[10.5px] text-neutral-400 uppercase tracking-wider flex items-center justify-between font-bold">
                <span>GIẢI PHẪU MÓNG CHÂN BÒ (HOOF ANATOMY)</span>
                <span className="text-rose-400 font-bold">HR: TỔN THƯƠNG VÙNG 6</span>
              </div>

              {/* Embed SVG Hoof Sole Anatomy */}
              <HoofAnatomyDiagram cowId="VN-8842" isTreated={gateActuated} />
            </div>

            {/* 3. Clinical Case Card (Bò #VN-8842) */}
            <div className="p-3 rounded-xl bg-[#070B14] border border-[#1E293B] space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-rose-300 font-bold">
                <span>BỆNH ÁN ĐIỆN TỬ: BÒ #VN-8842</span>
                <span className="text-neutral-400 font-normal">Chuồng gốc: B-01</span>
              </div>
              <div className="text-neutral-300 text-[10.5px] leading-relaxed">
                <strong>Chẩn đoán thú y: </strong> Viêm kẽ móng kép (Digital Dermatitis M2) & Áp xe gót móng chân sau phải (HR).
              </div>
              <div className="text-neutral-400 text-[10.5px] leading-relaxed">
                <strong>Phác đồ xử lý: </strong> Gọt phẳng móng, bôi cồn Oxytetracycline, dán guốc gỗ nâng cao 2.5cm để triệt tiêu lực tì đè.
              </div>
              <div className="text-[10px] text-emerald-400 pt-1 font-bold">
                Bác sĩ phụ trách: BS. Lê Minh Tuấn (Trực ca 1)
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-2.5 bg-[#05080f] border-t border-[#1E293B] text-[10.5px] text-neutral-400 flex items-center justify-between shrink-0">
            <span>Tách đàn tự động: <strong>100% không dùng sức người</strong></span>
            <span className="text-emerald-400 font-bold">PLC Valve Q0.4 Ready</span>
          </div>
        </div>

      </div>

    </div>
  );
}
