import { useState } from 'react';
import { 
  ShieldCheck, 
  AlertTriangle, 
  RotateCw, 
  Thermometer, 
  Droplets, 
  Lock, 
  CheckCircle2, 
  Activity, 
  Layers, 
  Flame, 
  Zap,
  Clock,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { BulkMilkTank, CowAlert } from '../types';

interface BulkMilkTankViewProps {
  tank: BulkMilkTank;
  alerts: CowAlert[];
  onDispatchAction?: (msg: string) => void;
  onTriggerAntibioticTest?: () => void;
}

export default function BulkMilkTankView({
  tank,
  alerts,
  onDispatchAction,
  onTriggerAntibioticTest
}: BulkMilkTankViewProps) {
  const [tankState, setTankState] = useState<BulkMilkTank>(tank);
  const [isAgitating, setIsAgitating] = useState(tank.agitatorStatus === 'running');
  const [isTestingLockout, setIsTestingLockout] = useState(false);

  // Cows currently under antibiotic withholding
  const antibioticCows = alerts.filter(
    a => a.pedigree && a.pedigree.antibioticWithholdingDaysRemaining > 0
  );

  const handleToggleAgitator = () => {
    const next = !isAgitating;
    setIsAgitating(next);
    setTankState(prev => ({ ...prev, agitatorStatus: next ? 'running' : 'idle' }));
    onDispatchAction?.(next 
      ? '[CÁNH KHUẤY] Đã bật cánh khuấy sữa tự động bồn 15.000L (Chu kỳ đảo 2 phút/15 phút)' 
      : '[CÁNH KHUẤY] Đã tạm dừng cánh khuấy sữa.');
  };

  const handleTestLockout = () => {
    setIsTestingLockout(true);
    onDispatchAction?.('[PLC TEST] Đang kích hoạt thử nghiệm khóa van PLC Dàn Vắt Rotary với bò có thẻ RFID kháng sinh...');
    setTimeout(() => {
      setIsTestingLockout(false);
      onDispatchAction?.('[PLC TEST] KIỂM TRA THÀNH CÔNG: Tủ PLC S7-1200 phản hồi 4ms! Cốc hút chân không stall #04 đã ngắt lập tức và mở van xả vào Thùng Phế Phẩm (Dump Bucket)!');
    }, 1800);
  };

  const handleRunCIPClean = () => {
    onDispatchAction?.('[CIP] Đã gửi lệnh khởi động Chu trình Rửa Tự Động CIP 5 bước (Nước ấm → Kiềm nóng 85°C → Tráng nước → Axit → Sát trùng). Thời gian dự kiến: 45 phút.');
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row overflow-hidden p-4 sm:p-6 gap-6 bg-[#0c0e14]">
      {/* LEFT COLUMN: 15,000L BULK TANK STATUS & CHILLING TELEMETRY */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between overflow-y-auto space-y-4">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg border border-blue-500/30 bg-blue-500/10 flex items-center justify-center text-blue-400">
                <Droplets className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white tracking-tight">
                  {tankState.name}
                </h2>
                <p className="text-[11px] font-mono text-neutral-400">
                  Hệ thống bảo quản lạnh nhanh & Kiểm soát chất lượng sữa tươi nguyên liệu TH
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-400 font-bold">CHILLER HOẠT ĐỘNG 100%</span>
            </div>
          </div>

          {/* Large Tank Display Card */}
          <div className="p-5 rounded-xl border border-white/[0.08] bg-[#141721] space-y-4 shadow-sm relative overflow-hidden">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-neutral-400">Sản lượng sữa hiện tại trong bồn</div>
                <div className="text-3xl font-bold font-mono text-white mt-1">
                  {tankState.volumeLiters.toLocaleString('vi-VN')} <span className="text-base font-normal text-neutral-400">/ {tankState.capacityLiters.toLocaleString('vi-VN')} Lít</span>
                </div>
              </div>

              {/* Temperature Badge */}
              <div className="text-right p-3 rounded-xl bg-black/60 border border-blue-500/30">
                <div className="text-[10px] text-blue-300 font-mono uppercase">Nhiệt Độ Bồn Lạnh</div>
                <div className="text-3xl font-bold font-mono text-blue-400 mt-0.5">
                  {tankState.temperatureC.toFixed(1)}°C
                </div>
                <div className="text-[10px] text-emerald-400 mt-0.5">Chuẩn: {tankState.targetTempRange}</div>
              </div>
            </div>

            {/* Tank Capacity Fill Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono text-neutral-400">
                <span>Dung tích nạp: {((tankState.volumeLiters / tankState.capacityLiters) * 100).toFixed(1)}%</span>
                <span>Còn trống: {(tankState.capacityLiters - tankState.volumeLiters).toLocaleString('vi-VN')} Lít</span>
              </div>
              <div className="h-3 w-full rounded-full bg-black/60 border border-white/[0.08] overflow-hidden p-0.5">
                <div 
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-700 shadow-sm"
                  style={{ width: `${(tankState.volumeLiters / tankState.capacityLiters) * 100}%` }}
                />
              </div>
            </div>

            {/* Quality Metrics Grid */}
            <div className="grid grid-cols-3 gap-2.5 pt-2">
              <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06] text-center">
                <div className="text-[10px] text-neutral-400 uppercase font-mono">Hàm Lượng Béo</div>
                <div className="text-lg font-bold font-mono text-amber-300 mt-0.5">{tankState.fatPercent}%</div>
                <div className="text-[10px] text-neutral-400 mt-0.5">Tiêu chuẩn &ge; 3.5%</div>
              </div>
              <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06] text-center">
                <div className="text-[10px] text-neutral-400 uppercase font-mono">Hàm Lượng Protein</div>
                <div className="text-lg font-bold font-mono text-blue-300 mt-0.5">{tankState.proteinPercent}%</div>
                <div className="text-[10px] text-neutral-400 mt-0.5">Tiêu chuẩn &ge; 3.1%</div>
              </div>
              <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06] text-center">
                <div className="text-[10px] text-neutral-400 uppercase font-mono">Tế Bào Soma (SCC)</div>
                <div className="text-lg font-bold font-mono text-emerald-400 mt-0.5">
                  {(tankState.somaticCellCount / 1000).toFixed(0)}k <span className="text-[10px] text-neutral-400">/ml</span>
                </div>
                <div className="text-[10px] text-emerald-400 mt-0.5">Loại A (&lt; 200k)</div>
              </div>
            </div>

            {/* Agitator & CIP Controls */}
            <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <button
                  onClick={handleToggleAgitator}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer ${
                    isAgitating 
                      ? 'bg-blue-500/20 text-blue-300 border-blue-500/40' 
                      : 'bg-white/[0.04] text-neutral-400 border-white/[0.08]'
                  }`}
                >
                  <RotateCw className={`w-3.5 h-3.5 ${isAgitating ? 'animate-spin text-blue-400' : ''}`} />
                  <span>Cánh Khuấy: {isAgitating ? 'ĐANG QUAY' : 'DỪNG'}</span>
                </button>

                <button
                  onClick={handleRunCIPClean}
                  className="px-3 py-1.5 bg-white/[0.04] hover:bg-white/[0.08] text-neutral-300 border border-white/[0.08] rounded-lg text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Rửa CIP Tự Động</span>
                </button>
              </div>

              <span className="text-[11px] font-mono text-neutral-400">
                CIP gần nhất: <strong className="text-neutral-200">{tankState.lastCleanedCIP}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Cold-Chain Assurance Note */}
        <div className="p-4 rounded-xl border border-blue-500/20 bg-blue-500/[0.04] text-xs space-y-1.5">
          <div className="font-semibold text-blue-400 flex items-center gap-2">
            <Thermometer className="w-4 h-4" />
            <span>Quy Trình Chuỗi Lạnh Khép Kín TH True Milk</span>
          </div>
          <p className="text-neutral-300 leading-relaxed">
            Sữa sau khi vắt từ dàn Rotary 80 chỗ được bơm qua giàn trao đổi nhiệt dạng tấm (Plate Heat Exchanger) làm lạnh tức thì từ 38°C xuống 4°C trong 5 giây trước khi vào bồn gom. Cảm biến kép cảnh báo ngay lập tức nếu nhiệt độ vượt quá 4.5°C.
          </p>
        </div>
      </div>

      {/* RIGHT COLUMN: ANTIBIOTIC WITHHOLDING LOCKOUT SYSTEM */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-6 rounded-xl border border-white/[0.08] bg-[#141721] overflow-y-auto shadow-xl space-y-6">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg border border-rose-500/30 bg-rose-500/10 flex items-center justify-center text-rose-400">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white tracking-tight flex items-center gap-2">
                  <span>Hệ Thống Khóa PLC Chặn Kháng Sinh (Antibiotic Lockout)</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    BẢO VỆ TUYỆT ĐỐI
                  </span>
                </h3>
                <p className="text-[11px] font-mono text-neutral-400">
                  Tự động khóa cốc vắt sữa & xả vào thùng phế phẩm riêng (Tránh hủy bồn 450 triệu)
                </p>
              </div>
            </div>

            <div className="text-right">
              <div className="text-[10px] text-neutral-400">Thùng Thải Phế Phẩm</div>
              <div className="text-sm font-bold font-mono text-rose-400">{tankState.dumpBucketLiters} Lít</div>
            </div>
          </div>

          {/* Active Protection Status Card */}
          <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>CHẾ ĐỘ KHÓA CHẶN KHÁNG SINH: ĐANG KÍCH HOẠT (ARMED)</span>
              </div>
              <span className="text-[10px] font-mono text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded">
                Giao thức Afimilk MPC-II
              </span>
            </div>
            <p className="text-xs text-neutral-300 leading-relaxed">
              Mỗi con bò mang vòng cổ RFID hoặc thẻ tai điện tử khi bước vào ô vắt sữa số 1 - 80 của dàn Rotary sẽ được đối chiếu thời gian thực với cơ sở dữ liệu thú y. Nếu bò đang trong thời gian cách ly thuốc (Withholding Period), van điện từ tự động ngắt hút vào đường ống chính.
            </p>
          </div>

          {/* List of Cows Under Antibiotic Quarantine */}
          <div className="space-y-3">
            <div className="text-xs font-semibold text-neutral-300 uppercase tracking-wider flex items-center justify-between">
              <span>Danh Sách Cá Thể Đang Trong Diện Cách Ly Kháng Sinh ({antibioticCows.length})</span>
              <span className="text-[11px] font-mono text-rose-400">Tuyệt đối không thu sữa</span>
            </div>

            {antibioticCows.map(cow => (
              <div
                key={cow.id}
                className="p-4 rounded-xl border border-rose-500/30 bg-rose-950/20 space-y-2.5 relative"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded text-xs font-mono font-bold bg-white/[0.08] text-rose-300 border border-rose-500/30">
                      #{cow.cowId}
                    </span>
                    <span className="text-xs font-bold text-white">
                      Kháng sinh: Ceftiofur / Ketoprofen 10%
                    </span>
                  </div>
                  <span className="text-xs font-mono font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/20">
                    Cách ly còn: {cow.pedigree?.antibioticWithholdingDaysRemaining} ngày
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-black/50 border border-white/[0.06] font-mono text-xs space-y-1">
                  <div className="flex justify-between text-neutral-400">
                    <span>Phản Ứng Dàn Vắt Rotary:</span>
                    <strong className="text-rose-400 font-bold">KHÓA CỐC HÚT VẮT TỰ ĐỘNG</strong>
                  </div>
                  <div className="flex justify-between text-neutral-400">
                    <span>Hướng Xả Sữa Thải:</span>
                    <strong className="text-amber-400 font-bold">XẢ VÀO THÙNG DUMP BUCKET RIÊNG</strong>
                  </div>
                  <div className="flex justify-between text-neutral-400">
                    <span>Bác sĩ chỉ định:</span>
                    <span className="text-neutral-200">{cow.assignedVet || 'BS. Lê Minh Tuấn'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Test Lockout Action Box */}
          <div className="p-4 rounded-xl bg-[#0c0e14] border border-white/[0.08] space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-neutral-200 flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>Kiểm Tra Mô Phỏng Khóa Kháng Sinh PLC</span>
              </span>
              <span className="text-[11px] font-mono text-emerald-400">Thời gian phản hồi: 4ms</span>
            </div>

            <p className="text-neutral-400 leading-relaxed">
              Nhấn nút để kích hoạt tín hiệu giả lập thẻ tai RFID bò #VN-8842 bước vào dàn vắt để kiểm tra tốc độ đóng van xi lanh ngắt chân không.
            </p>

            <button
              onClick={handleTestLockout}
              disabled={isTestingLockout}
              className="w-full py-2.5 px-4 bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              <span>{isTestingLockout ? 'Đang gửi xung PLC kiểm tra...' : 'THỬ NGHIỆM KHÓA VAN KHÁNG SINH TẠI DÀN VẮT (TEST LOCKOUT)'}</span>
            </button>
          </div>
        </div>

        {/* Footer Audit Guarantee */}
        <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs text-neutral-400">
          <div className="flex items-center gap-2 font-mono text-[11px]">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Tiêu Chuẩn Tươi Sạch TH: KHÔNG TỒN DƯ KHÁNG SINH 100%</span>
          </div>
          <span>Kiểm toán ISO 22000 & GlobalGAP</span>
        </div>
      </div>
    </div>
  );
}
