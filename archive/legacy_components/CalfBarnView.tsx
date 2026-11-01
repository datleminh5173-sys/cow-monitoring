import { useState } from 'react';
import { 
  HeartPulse, 
  Thermometer, 
  Milk, 
  Flame, 
  AlertTriangle, 
  CheckCircle2, 
  Activity, 
  Calendar, 
  Send,
  Zap,
  TrendingUp,
  ShieldCheck,
  Play
} from 'lucide-react';
import { CalfInfo } from '../types';
import { initialCalves } from '../data/mockData';

interface CalfBarnViewProps {
  onDispatchAction?: (msg: string) => void;
}

export default function CalfBarnView({ onDispatchAction }: CalfBarnViewProps) {
  const [calves, setCalves] = useState<CalfInfo[]>(initialCalves);
  const [selectedCalfId, setSelectedCalfId] = useState<string>(calves[2].id); // Calf-03 with fever
  const [isHeatingActive, setIsHeatingActive] = useState(false);

  const selectedCalf = calves.find(c => c.id === selectedCalfId) || calves[0];

  const handleActivateHeater = (calfId: string) => {
    setIsHeatingActive(true);
    setCalves(prev => prev.map(c => {
      if (c.id === calfId) {
        return { ...c, healthStatus: 'healthy', bodyTempC: 38.8 };
      }
      return c;
    }));
    onDispatchAction?.(`[ĐÈN SƯỞI] Đã kích hoạt đèn sưởi hồng ngoại công suất 250W tại ô chuồng cá thể của bê #${selectedCalf.eartag}! Đã gửi lệnh điều động BS Thú y tiêm kháng thể hạ sốt.`);
  };

  const handleRecordFeeding = (calfId: string) => {
    onDispatchAction?.(`[DINH DƯỠNG] Đã ghi nhận cữ bú sữa đầu 2.5 Lít (Brix 24.5%) cho bê #${selectedCalf.eartag}. Hấp thu IgG đạt chuẩn tối ưu!`);
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row overflow-hidden p-4 sm:p-6 gap-6 bg-[#0c0e14]">
      {/* LEFT COLUMN: CALF HUTCHES LIST & COLOSTRUM BRIX METRICS */}
      <div className="w-full lg:w-5/12 flex flex-col justify-between overflow-y-auto space-y-4">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg border border-pink-500/30 bg-pink-500/10 flex items-center justify-center text-pink-400">
                <HeartPulse className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white tracking-tight">
                  Khu Nuôi Bê Sơ Sinh & Quản Lý Sữa Đầu (Colostrum)
                </h2>
                <p className="text-[11px] font-mono text-neutral-400">
                  Chuồng nuôi cá thể (Calf Hutches) & Cảm biến thân nhiệt tầm nhiệt IR
                </p>
              </div>
            </div>

            <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
              Tỷ lệ sống: 99.4%
            </span>
          </div>

          {/* Colostrum Refractometer Card */}
          <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400 flex items-center gap-2">
                <Milk className="w-4 h-4" />
                <span>Khúc Xạ Kế Đo Độ Đậm Đặc Sữa Đầu (Colostrum Brix)</span>
              </span>
              <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-500/20 px-2 py-0.5 rounded">
                Chuẩn TH: &ge; 22.0% Brix
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              {calves.map(calf => (
                <div key={calf.id} className="p-2.5 rounded-lg bg-black/50 border border-white/[0.06]">
                  <div className="text-[10px] text-neutral-400 font-mono">#{calf.eartag.slice(-3)}</div>
                  <div className="text-base font-bold font-mono text-amber-300 mt-0.5">{calf.colostrumBrix}%</div>
                  <div className="text-[9px] text-emerald-400 mt-0.5">Xuất sắc</div>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-neutral-300 leading-relaxed">
              100% bê sơ sinh được bú đủ 4 lít sữa đầu đạt độ Brix &gt; 22% trong vòng 2 giờ đầu sau khi sinh, đảm bảo nồng độ kháng thể IgG trong huyết thanh &gt; 10 mg/ml chống tiêu chảy và viêm phổi.
            </p>
          </div>

          {/* List of Calves in Hutches */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
              Danh Sách Bê Cá Thể Đang Theo Dõi ({calves.length})
            </div>

            {calves.map(calf => {
              const isSelected = calf.id === selectedCalfId;
              const hasFever = calf.healthStatus === 'fever_pneumonia';

              return (
                <div
                  key={calf.id}
                  onClick={() => setSelectedCalfId(calf.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer space-y-2 ${
                    isSelected 
                      ? 'border-pink-500 bg-pink-500/[0.08] shadow-md ring-1 ring-pink-500/30' 
                      : (hasFever 
                          ? 'border-rose-500/40 bg-rose-950/20 hover:border-rose-400' 
                          : 'border-white/[0.08] bg-[#141721] hover:border-white/[0.14]')
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-white/[0.08] text-pink-300 border border-white/[0.06]">
                        {calf.eartag}
                      </span>
                      <span className="text-xs font-semibold text-white">
                        Mẹ: #{calf.motherId}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {hasFever ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 flex items-center gap-1 animate-pulse">
                          <Thermometer className="w-3 h-3" />
                          SỐT {calf.bodyTempC}°C
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono text-emerald-300 bg-emerald-500/20 border border-emerald-500/30">
                          {calf.bodyTempC}°C Bình thường
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[11px] font-mono text-neutral-400 pt-1">
                    <div>Tuổi: <strong className="text-neutral-200">{calf.ageDays} ngày</strong></div>
                    <div>Cân nặng: <strong className="text-white">{calf.weightKg} kg</strong></div>
                    <div>Tăng trọng: <strong className="text-emerald-400">+{calf.dailyGainKg} kg/d</strong></div>
                  </div>

                  <div className="text-[11px] text-neutral-400 border-t border-white/[0.06] pt-1.5 flex justify-between">
                    <span>{calf.housingHutch}</span>
                    <span>Bú gần nhất: <strong className="text-neutral-200">{calf.lastFedTime}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: THERMAL IR FEVER DETECTION & CARE DISPATCH */}
      <div className="w-full lg:w-7/12 flex flex-col justify-between p-6 rounded-xl border border-white/[0.08] bg-[#141721] overflow-y-auto shadow-xl space-y-6">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold font-mono text-white">Bê #{selectedCalf.eartag}</span>
                <span className="px-2 py-0.5 rounded text-xs font-mono bg-pink-500/15 text-pink-300 border border-pink-500/30">
                  {selectedCalf.housingHutch}
                </span>
                {selectedCalf.healthStatus === 'fever_pneumonia' && (
                  <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                    Cần Can Thiệp Sưởi & Hạ Sốt
                  </span>
                )}
              </div>
              <div className="text-xs text-neutral-400 mt-1">
                Bò mẹ: #{selectedCalf.motherId} (Dòng bò cao sản) · {selectedCalf.ageDays} ngày tuổi
              </div>
            </div>

            <div className="text-right">
              <div className="text-[10px] text-neutral-400">Thân Nhiệt Cảm Biến FLIR</div>
              <div className={`text-2xl font-bold font-mono ${selectedCalf.bodyTempC > 39.5 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {selectedCalf.bodyTempC.toFixed(1)}°C
              </div>
            </div>
          </div>

          {/* Thermal Image Display & Vision Analysis */}
          <div className="rounded-xl border border-white/[0.08] overflow-hidden bg-black shadow-inner">
            <div className="px-3.5 py-2 bg-[#181c28] border-b border-white/[0.06] flex items-center justify-between text-xs text-neutral-300">
              <span className="flex items-center gap-2">
                <Thermometer className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-medium">Camera Ảnh Nhiệt Hồng Ngoại (FLIR Industrial IR)</span>
              </span>
              <span className="text-rose-400 font-mono text-[11px] font-bold">
                {selectedCalf.bodyTempC > 39.5 ? 'VÙNG NHIỆT CAO BẤT THƯỜNG Ở ĐẦU & MŨI' : 'PHỔ NHIỆT ĐỒNG ĐỀU'}
              </span>
            </div>
            
            <div className="relative aspect-video flex items-center justify-center bg-neutral-950">
              <img 
                src={selectedCalf.thermalImageUrl || '/media/hardware/thermal_concept_diagram.png'} 
                alt="Thermal IR View"
                className="w-full h-full object-cover opacity-90"
              />

              {/* Thermal Overlay Tags */}
              <div className="absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-black/80 backdrop-blur border border-white/10 text-xs font-mono text-white space-y-0.5">
                <div>Điểm nhiệt đỉnh: <strong className="text-rose-400">{selectedCalf.bodyTempC}°C</strong></div>
                <div className="text-[10px] text-neutral-400">Vùng tai: 37.8°C | Mũi: 39.4°C</div>
              </div>

              {selectedCalf.healthStatus === 'fever_pneumonia' && (
                <div className="absolute bottom-3 inset-x-3 p-3 rounded-lg bg-rose-950/85 backdrop-blur border border-rose-500/50 text-xs text-rose-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>Cảnh báo: Thân nhiệt vượt ngưỡng 39.5°C liên tục 2 giờ. Nguy cơ chớm viêm phế quản do gió lùa!</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Growth & Nutrition Telemetry */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-[#0c0e14] border border-white/[0.06] space-y-1">
              <div className="text-[10px] text-neutral-400 font-mono uppercase">Tốc Độ Tăng Trọng</div>
              <div className="text-lg font-bold font-mono text-emerald-400">+{selectedCalf.dailyGainKg} kg/ngày</div>
              <div className="text-[10px] text-neutral-400">Mục tiêu: &gt; 0.8 kg/ngày</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0c0e14] border border-white/[0.06] space-y-1">
              <div className="text-[10px] text-neutral-400 font-mono uppercase">Lượng Sữa Tiêu Thụ</div>
              <div className="text-lg font-bold font-mono text-blue-400">{selectedCalf.dailyMilkIntakeLiters} Lít/ngày</div>
              <div className="text-[10px] text-neutral-400">Chia làm 2 cữ (8h & 16h)</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0c0e14] border border-white/[0.06] space-y-1">
              <div className="text-[10px] text-neutral-400 font-mono uppercase">Độ Brix Sữa Đầu Lúc Sinh</div>
              <div className="text-lg font-bold font-mono text-amber-400">{selectedCalf.colostrumBrix}% Brix</div>
              <div className="text-[10px] text-emerald-400">Kháng thể dồi dào</div>
            </div>
          </div>

          {/* Action Row */}
          <div className="p-4 rounded-xl bg-[#0c0e14] border border-white/[0.08] flex items-center justify-between gap-4">
            <div className="space-y-1 text-xs">
              <div className="font-semibold text-white">Can Thiệp Chăm Sóc Bê Con:</div>
              <div className="text-neutral-400">
                Bật đèn sưởi công suất cao khi phát hiện sốt hoặc ghi nhận cữ bú bổ sung dinh dưỡng.
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {selectedCalf.healthStatus === 'fever_pneumonia' && (
                <button
                  onClick={() => handleActivateHeater(selectedCalf.id)}
                  className="py-2.5 px-4 bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs rounded-lg flex items-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  <Flame className="w-4 h-4" />
                  <span>Bật Đèn Sưởi Hồng Ngoại 250W</span>
                </button>
              )}

              <button
                onClick={() => handleRecordFeeding(selectedCalf.id)}
                className="py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs rounded-lg flex items-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer"
              >
                <Milk className="w-4 h-4" />
                <span>Ghi Nhận Cữ Bú Sữa</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs text-neutral-400">
          <div className="flex items-center gap-2 font-mono text-[11px]">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Chương Trình Chăm Sóc Bê TH: Nuôi Chuồng Cá Thể Sạch Khô Thoáng</span>
          </div>
          <span>Bác sĩ phụ trách: BS. Hoàng Văn Nam</span>
        </div>
      </div>
    </div>
  );
}
