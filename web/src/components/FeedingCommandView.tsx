import { useState } from 'react';
import { 
  Truck, 
  Layers, 
  Send, 
  CheckCircle2, 
  AlertTriangle, 
  RefreshCw, 
  Sliders, 
  Clock,
  Play,
  RotateCw,
  Gauge,
  Scale
} from 'lucide-react';
import { TMRTruck } from '../types';
import { initialTMRTrucks } from '../data/mockData';

interface FeedingCommandViewProps {
  onDispatchAction?: (msg: string) => void;
}

export default function FeedingCommandView({ onDispatchAction }: FeedingCommandViewProps) {
  const [selectedBarn, setSelectedBarn] = useState('B142');
  const [trucks, setTrucks] = useState<TMRTruck[]>(initialTMRTrucks);
  const [isPushingFeed, setIsPushingFeed] = useState(false);
  const [activeTruckId, setActiveTruckId] = useState<string>('TRUCK-01');

  // Real-time Depth Bunk Metrics for Barn B142
  const bunkScore = 2.1;
  const residualKg = 185;
  const targetKg = 450;
  const deficitKg = targetKg - residualKg; // 265kg

  const handlePushFeed = () => {
    setIsPushingFeed(true);
    onDispatchAction?.(`[CÀO DỒN CỎ] Đã kích hoạt máy cào dồn cỏ tự động cho máng ăn chuồng ${selectedBarn}. Đang dồn cỏ sát lại tầm với bò...`);
    setTimeout(() => {
      setIsPushingFeed(false);
      onDispatchAction?.(`[CÀO DỒN CỎ] Hoàn tất chu kỳ cào dồn cỏ chuồng ${selectedBarn}. Khoảng cách cỏ đến mép máng đã giảm về chuẩn 25cm.`);
    }, 3000);
  };

  const handleDispatchTruck = (truckId: string, barnTarget: string) => {
    setTrucks(prev => prev.map(t => {
      if (t.id === truckId) {
        return {
          ...t,
          status: 'dispensing',
          assignedBarn: `Chuồng ${barnTarget}`,
          lastDispatched: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
        };
      }
      return t;
    }));
    const truck = trucks.find(t => t.id === truckId);
    onDispatchAction?.(`[ĐIỀU PHỐI TMR]: Đã phát lệnh xuất bến cho ${truck?.name} (Bác tài ${truck?.driverName}) nạp bổ sung ${deficitKg}kg công thức ${truck?.formulaCode} tới ô chuồng ${barnTarget}!`);
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row overflow-hidden p-4 sm:p-6 gap-6 bg-[#0c0e14]">
      {/* LEFT COLUMN: RGB-D 3D Depth Vision & Bunk Volume Analysis */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between overflow-hidden space-y-4">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg border border-purple-500/30 bg-purple-500/10 flex items-center justify-center text-purple-400">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white tracking-tight">
                  Camera Đo Chiều Sâu 3D Máng Cỏ (Orbbec Gemini 335L)
                </h2>
                <p className="text-[11px] font-mono text-neutral-400">
                  Ước tính thể tích điểm mây (Point Cloud Volume) · Chuồng {selectedBarn}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-400">28 FPS · 98ms</span>
            </div>
          </div>

          {/* Depth Video Stream */}
          <div className="rounded-xl border border-white/[0.08] overflow-hidden bg-black shadow-lg">
            <div className="px-3.5 py-2 bg-[#141721] border-b border-white/[0.06] flex items-center justify-between text-xs font-mono text-neutral-300">
              <span className="flex items-center gap-2">
                <Play className="w-3.5 h-3.5 text-amber-400" />
                <span>Bản Đồ Độ Sâu (Depth Heatmap) · Máng Cỏ {selectedBarn}</span>
              </span>
              <span className="text-purple-400 font-bold">1280x720 Depth Map</span>
            </div>
            <div className="relative aspect-video">
              <video
                src="/media/demo_depth.mp4"
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
              />

              {/* Real-time Depth HUD Overlays */}
              <div className="absolute inset-0 pointer-events-none p-3.5 flex flex-col justify-between">
                <div className="flex justify-between items-center">
                  <span className="px-2.5 py-1 rounded bg-black/75 backdrop-blur border border-white/10 text-[11px] font-mono text-neutral-200">
                    Khoảng cách đáy: 42.5cm | Lớp cỏ: 14.2cm
                  </span>
                  <span className="px-2.5 py-1 rounded bg-rose-900/70 backdrop-blur border border-rose-500/40 text-[11px] font-mono text-rose-200 font-semibold">
                    CẢNH BÁO: HỤT {deficitKg} KG CỎ
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-black/80 backdrop-blur border border-white/10 font-mono text-xs text-neutral-200 flex items-center justify-between">
                  <span>Thể tích thực: <strong className="text-white">0.62 m³</strong></span>
                  <span className="text-amber-400 font-bold">
                    Khối lượng tồn: {residualKg} kg (Mật độ 298 kg/m³)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Bunk Score Indicators */}
          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            <div className="p-3 rounded-lg border border-white/[0.06] bg-[#141721]">
              <div className="text-[10px] text-neutral-400 uppercase font-mono">Bunk Score</div>
              <div className="text-lg font-bold font-mono text-amber-400 mt-0.5">{bunkScore} / 4.0</div>
              <div className="text-[10px] text-neutral-400 mt-0.5">Mức trung bình</div>
            </div>

            <div className="p-3 rounded-lg border border-white/[0.06] bg-[#141721]">
              <div className="text-[10px] text-neutral-400 uppercase font-mono">Định Mức Yêu Cầu</div>
              <div className="text-lg font-bold font-mono text-neutral-200 mt-0.5">{targetKg} kg</div>
              <div className="text-[10px] text-neutral-400 mt-0.5">Khẩu phần 100 bò</div>
            </div>

            <div className="p-3 rounded-lg border border-white/[0.06] bg-[#141721]">
              <div className="text-[10px] text-neutral-400 uppercase font-mono">Tồn Dư Máng</div>
              <div className="text-lg font-bold font-mono text-neutral-300 mt-0.5">{residualKg} kg</div>
              <div className="text-[10px] text-neutral-400 mt-0.5">Thiếu hụt 58.9%</div>
            </div>

            <div className="p-3 rounded-lg border border-rose-500/20 bg-rose-950/20">
              <div className="text-[10px] text-rose-300 uppercase font-mono">Cần Bổ Sung</div>
              <div className="text-lg font-bold font-mono text-rose-400 mt-0.5">+{deficitKg} kg</div>
              <div className="text-[10px] text-rose-300/80 mt-0.5">Cần cấp ngay</div>
            </div>
          </div>

          {/* Feed Push-up Alert Panel */}
          <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/[0.05] flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>Cảnh Báo: Bò Vươn Cổ Không Với Tới Cỏ (&gt; 75cm)</span>
              </div>
              <p className="text-xs text-neutral-300">
                AI phát hiện bò dùng mõm đẩy cỏ dồn ra ngoài tầm với mép máng. Cần kích hoạt bộ cào dồn cỏ (Push-Up) để kích thích bò tiếp tục nhai ăn.
              </p>
            </div>

            <button
              onClick={handlePushFeed}
              disabled={isPushingFeed}
              className="py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs rounded-lg flex items-center gap-2 shrink-0 transition-all shadow-sm active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <RotateCw className={`w-4 h-4 ${isPushingFeed ? 'animate-spin' : ''}`} />
              <span>{isPushingFeed ? 'Đang cào dồn...' : 'Cào Dồn Cỏ Máng'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: 12-TON TMR MIXER TRUCK FLEET COMMAND */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-6 rounded-xl border border-white/[0.08] bg-[#141721] overflow-y-auto shadow-xl space-y-6">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg border border-blue-500/30 bg-blue-500/10 flex items-center justify-center text-blue-400">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white tracking-tight">
                  Đội Xe Bồn Trộn Rải Cỏ TMR Công Nghiệp (12 - 14 Tấn)
                </h3>
                <p className="text-[11px] font-mono text-neutral-400">
                  Điều phối khẩu phần dinh dưỡng toàn trang trại TH True Milk
                </p>
              </div>
            </div>

            <div className="text-right">
              <div className="text-[10px] text-neutral-400">Tổng Cấp Hôm Nay</div>
              <div className="text-sm font-bold font-mono text-white">318 / 412 Tấn</div>
            </div>
          </div>

          {/* TMR Truck Fleet Cards */}
          <div className="space-y-3">
            {trucks.map(truck => {
              const isActive = truck.id === activeTruckId;
              const isDispensing = truck.status === 'dispensing';
              const isMixing = truck.status === 'mixing';

              return (
                <div
                  key={truck.id}
                  onClick={() => setActiveTruckId(truck.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer space-y-3 ${
                    isActive 
                      ? 'border-amber-500 bg-amber-500/[0.07] ring-1 ring-amber-500/30' 
                      : 'border-white/[0.07] bg-[#0c0e14] hover:border-white/[0.14]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="p-1.5 rounded bg-white/[0.06] text-amber-400">
                        <Truck className="w-4 h-4" />
                      </span>
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-2">
                          <span>{truck.name}</span>
                          <span className="text-[10px] font-mono text-neutral-400">({truck.capacityTons} Tấn)</span>
                        </div>
                        <div className="text-[11px] text-neutral-400">
                          Tài xế: <strong className="text-neutral-200">{truck.driverName}</strong> · Khẩu phần: <strong className="text-amber-300">{truck.formulaCode}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      {isDispensing && (
                        <span className="px-2.5 py-1 rounded text-[11px] font-mono font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                          Đang Cấp Liệu
                        </span>
                      )}
                      {isMixing && (
                        <span className="px-2.5 py-1 rounded text-[11px] font-mono font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30 flex items-center gap-1.5">
                          <RotateCw className="w-3 h-3 text-blue-400 animate-spin" />
                          Đang Trộn Mẻ
                        </span>
                      )}
                      {truck.status === 'idle' && (
                        <span className="px-2.5 py-1 rounded text-[11px] font-mono bg-white/[0.06] text-neutral-300">
                          Chờ Lệnh
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Weight Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-mono text-neutral-400">
                      <span>Tải trọng bồn cân: <strong className="text-white">{truck.currentLoadKg.toLocaleString()} kg</strong></span>
                      <span>Định mức: {truck.capacityTons * 1000} kg ({Math.round((truck.currentLoadKg / (truck.capacityTons * 1000)) * 100)}%)</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-500 rounded-full ${
                          truck.currentLoadKg > 10000 ? 'bg-amber-400' : 'bg-blue-400'
                        }`}
                        style={{ width: `${(truck.currentLoadKg / (truck.capacityTons * 1000)) * 100}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-2 border-t border-white/[0.06] text-neutral-400">
                    <span>Đích đến: <strong className="text-neutral-200">{truck.assignedBarn}</strong></span>
                    <span>Lần xuất bến: <strong className="text-neutral-300 font-mono">{truck.lastDispatched}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Dispatch Action Box */}
          <div className="p-4 rounded-xl bg-[#0c0e14] border border-white/[0.08] space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-neutral-200 flex items-center gap-2">
                <Send className="w-4 h-4 text-amber-400" />
                <span>Phát Lệnh Điều Xe Bồn Cấp Cỏ Cho Chuồng {selectedBarn}</span>
              </span>
              <span className="text-[11px] font-mono text-rose-400 font-bold">Hụt {deficitKg} kg</span>
            </div>

            <p className="text-neutral-400 leading-relaxed">
              Hệ thống sẽ đồng bộ đơn hàng cấp liệu xuống màn hình cân điện tử gắn trên cabin xe bồn TMR đã chọn. Bác tài chỉ việc di chuyển đến đúng vị trí chuồng và bật băng tải xả theo khối lượng tự ngắt.
            </p>

            <button
              onClick={() => handleDispatchTruck(activeTruckId, selectedBarn)}
              className="w-full py-3 px-4 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition-all shadow-md active:scale-[0.99] cursor-pointer"
            >
              <Truck className="w-4 h-4" />
              <span>PHÁT LỆNH ĐIỀU XE BỒN TMR ({deficitKg} KG CHO CHUỒNG {selectedBarn})</span>
            </button>
          </div>
        </div>

        {/* Footer Sync */}
        <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs text-neutral-400">
          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Hệ thống cân Load-cell xe bồn: ĐỒNG BỘ 100%</span>
          </div>
          <span>Giao thức: Modbus-TCP / 4G LTE</span>
        </div>
      </div>
    </div>
  );
}
