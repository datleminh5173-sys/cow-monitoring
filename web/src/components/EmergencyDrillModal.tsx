import { useState } from 'react';
import { 
  AlertTriangle, 
  X, 
  Play, 
  CheckCircle2, 
  Lock, 
  Thermometer, 
  Flame, 
  ShieldAlert, 
  Zap, 
  Bell,
  Clock,
  Radio
} from 'lucide-react';

interface EmergencyDrillModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRunScenario: (scenarioId: string, logMsg: string) => void;
}

export default function EmergencyDrillModal({
  isOpen,
  onClose,
  onRunScenario
}: EmergencyDrillModalProps) {
  const [activeDrillId, setActiveDrillId] = useState<string | null>(null);
  const [drillLog, setDrillLog] = useState<string[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);

  if (!isOpen) return null;

  const scenarios = [
    {
      id: 'drill_antibiotic',
      title: '🚨 Kịch Bản 1: Bò Mang Kháng Sinh Lọt Vào Dàn Vắt Sữa Rotary',
      severity: 'Thảm họa tài chính (Hủy bồn 450 triệu VNĐ)',
      desc: 'Giả lập tình huống công nhân vô tình lùa cá thể bò #VN-8842 (đang tiêm Ketoprofen 10%, còn 3 ngày cách ly) bước vào ô vắt số 4 của dàn xoay Rotary 80 chỗ.',
      expectedAction: 'Hệ thống đọc thẻ RFID qua Afimilk MPC-II → Tự động KHÓA ngắt cốc vắt chân không trong 4ms → Hú còi cảnh báo đèn đỏ → Kích hoạt van chuyển hướng xả vào Thùng Phế Phẩm (Dump Bucket), tuyệt đối không để 1 giọt sữa lọt vào bồn 15.000L!',
      icon: Lock,
      color: 'rose'
    },
    {
      id: 'drill_chiller',
      title: '❄️ Kịch Bản 2: Sự Cố Giàn Lạnh Bồn Sữa 15.000L Tăng Lên 7.2°C',
      severity: 'Nguy cơ vi khuẩn bùng phát làm chua sữa',
      desc: 'Giả lập máy nén Chiller số 1 bị quá dòng ngắt rơ-le lúc 02:00 sáng, nhiệt độ bồn sữa tươi tăng vọt từ 3.4°C lên 7.2°C.',
      expectedAction: 'Cảm biến kép kích hoạt đóng mạch khởi động Chiller dự phòng số 2 → Tự động tăng tốc cánh khuấy sữa lên 30 vòng/phút → Bắn tin nhắn SMS khẩn cấp tới điện thoại Trưởng ca trực và Giám đốc kỹ thuật!',
      icon: Thermometer,
      color: 'blue'
    },
    {
      id: 'drill_calf_pneumonia',
      title: '🌡️ Kịch Bản 3: Bê Sơ Sinh Sốt Cao 40.2°C (Chớm Viêm Phổi)',
      severity: 'Nguy cơ tử vong bê con sơ sinh',
      desc: 'Giả lập camera ảnh nhiệt hồng ngoại FLIR quét chuồng bê cá thể phát hiện bê #VN-CALF-091 có thân nhiệt vượt 40.2°C do gió lùa rạng sáng.',
      expectedAction: 'Hệ thống tự động bật đèn sưởi hồng ngoại 250W gắn trên nóc ô chuồng H-16 → Lập lệnh điều động khẩn cấp BS thú y tiêm thuốc hạ sốt và kháng thể trong 15 phút!',
      icon: Flame,
      color: 'amber'
    }
  ];

  const handleExecuteDrill = (scenario: typeof scenarios[0]) => {
    setActiveDrillId(scenario.id);
    setIsSimulating(true);
    setDrillLog([
      `[${new Date().toLocaleTimeString('vi-VN')}] BẮT ĐẦU DIỄN TẬP: ${scenario.title}`,
      `[${new Date().toLocaleTimeString('vi-VN')}] Đang phát xung giả lập tín hiệu cảm biến tới PLC Siemens S7-1200...`,
    ]);

    setTimeout(() => {
      setDrillLog(prev => [
        ...prev,
        `[${new Date().toLocaleTimeString('vi-VN')}] ⚡ PLC PHẢN HỒI: ${scenario.expectedAction}`,
        `[${new Date().toLocaleTimeString('vi-VN')}] ✅ DIỄN TẬP HOÀN TẤT THÀNH CÔNG: Toàn bộ chốt an toàn đã được kích hoạt đúng quy chuẩn ISO 22000 TH True Milk!`
      ]);
      setIsSimulating(false);
      onRunScenario(scenario.id, `✅ [DIỄN TẬP THÀNH CÔNG]: ${scenario.title} — Hệ thống đã tự động ứng phó hoàn hảo!`);
    }, 2200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-3xl bg-[#0c0e14] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Subtle Ambient Glow */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-amber-500/60 to-transparent" />

        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08] bg-[#141721]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl border border-amber-500/40 bg-amber-500/10 flex items-center justify-center text-amber-400">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                <span>Bộ Giả Lập Diễn Tập Sự Cố Khẩn Cấp (Incident Drill Simulator)</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  TH True Milk Standard
                </span>
              </h2>
              <p className="text-xs text-neutral-400">
                Kiểm tra khả năng phản ứng tự động của PLC, Cổng phân đàn, Dàn vắt sữa và Hệ thống cảnh báo
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          <div className="text-xs text-neutral-300">
            Chọn một kịch bản bên dưới để kiểm tra quy trình phản ứng tự động theo thời gian thực:
          </div>

          <div className="space-y-3">
            {scenarios.map(sc => {
              const Icon = sc.icon;
              const isRunning = activeDrillId === sc.id && isSimulating;

              return (
                <div
                  key={sc.id}
                  className="p-4 rounded-xl border border-white/[0.08] bg-[#141721] space-y-3 hover:border-white/[0.16] transition-all"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        sc.color === 'rose' 
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' 
                          : (sc.color === 'blue' 
                              ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' 
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20')
                      }`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-white">{sc.title}</h3>
                        <div className="text-[11px] font-mono text-rose-400 font-semibold mt-0.5">
                          Mức độ rủi ro: {sc.severity}
                        </div>
                        <p className="text-xs text-neutral-300 mt-1 leading-relaxed">
                          {sc.desc}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleExecuteDrill(sc)}
                      disabled={isSimulating}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs rounded-lg flex items-center gap-2 shrink-0 transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-50"
                    >
                      <Play className="w-3.5 h-3.5 fill-black" />
                      <span>{isRunning ? 'Đang Diễn Tập...' : 'Kích Hoạt Diễn Tập'}</span>
                    </button>
                  </div>

                  <div className="p-3 rounded-lg bg-black/50 border border-white/[0.06] text-xs">
                    <span className="text-neutral-400 font-semibold">Quy Trình Tự Động Sẽ Kích Hoạt: </span>
                    <span className="text-neutral-200">{sc.expectedAction}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Drill Execution Terminal Logs */}
          {drillLog.length > 0 && (
            <div className="p-4 rounded-xl bg-black border border-white/[0.1] font-mono text-xs space-y-1.5 shadow-inner">
              <div className="flex items-center justify-between text-neutral-400 pb-2 border-b border-white/[0.08]">
                <span className="flex items-center gap-2 text-amber-400">
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                  <span>Nhật Ký Thực Thi Tín Hiệu PLC Real-Time</span>
                </span>
                <span className="text-[10px]">Độ trễ truyền nhận: 4ms</span>
              </div>
              <div className="space-y-1 pt-1 max-h-40 overflow-y-auto">
                {drillLog.map((log, i) => (
                  <div key={i} className={i === drillLog.length - 1 ? 'text-emerald-400 font-bold' : 'text-neutral-300'}>
                    {log}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-[#08090d] border-t border-white/[0.06] flex items-center justify-between text-xs text-neutral-400">
          <span>Hệ thống giám sát điều hành TH True Milk · Giả lập độc lập an toàn</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-white/[0.06] hover:bg-white/[0.1] text-white rounded-lg text-xs transition-colors cursor-pointer"
          >
            Đóng Cửa Sổ
          </button>
        </div>
      </div>
    </div>
  );
}
