import { useState } from 'react';
import { 
  RotateCw, 
  CheckCircle2, 
  Cpu, 
  BarChart3, 
  ShieldCheck, 
  ArrowRight, 
  Sparkles, 
  Layers, 
  Database, 
  FileText, 
  Eye, 
  GitBranch, 
  Stethoscope, 
  Award,
  RefreshCw
} from 'lucide-react';

interface ClosedLoopProcessViewProps {
  onDispatchAction?: (msg: string) => void;
}

export default function ClosedLoopProcessView({ onDispatchAction }: ClosedLoopProcessViewProps) {
  const [activeStep, setActiveStep] = useState<number>(2); // Default to Step 2/3
  const [retrainSimulated, setRetrainSimulated] = useState(false);

  // The 6-Step Closed-Loop O&M exactly defined in Slide 07 of the Pitch Deck
  const steps = [
    {
      step: 1,
      name: 'TIẾP NHẬN DỮ LIỆU',
      subtitle: 'Thu Thập Đa Nguồn Hiện Trường',
      icon: Eye,
      color: 'blue',
      description: 'Camera IP PoE 4K, Camera nhiệt hồng ngoại FLIR và đầu đọc thẻ tai RFID liên tục ghi nhận hình ảnh và video thời gian thực từ 12 chuồng nuôi.',
      input: 'Luồng RTSP 60FPS + Mã thẻ tai RFID',
      output: 'Gói tin frame hình ảnh độ nét cao đã chuẩn hóa',
      status: 'Hoạt động liên tục 24/7'
    },
    {
      step: 2,
      name: 'AI PHÂN TÍCH ĐỘNG HỌC',
      subtitle: 'Trích Xuất Khung Xương 18 Keypoints',
      icon: Cpu,
      color: 'amber',
      description: 'Mô hình Deep Learning YOLOv8-Pose chạy trực tiếp trên máy chủ Edge AI GPU Server tại trang trại, tự động nhận diện 18 khớp xương, góc gù sống lưng và nhịp bước chân của từng cá thể.',
      input: 'Khung hình video từ CAM 02 & CAM 01',
      output: 'Tọa độ vector 18 khớp xương + Tỷ lệ bất đối xứng bước đi',
      status: 'Xử lý độ trễ < 45ms'
    },
    {
      step: 3,
      name: 'SÀNG LỌC BỆNH LÝ SỚM',
      subtitle: 'Chẩn Đoán Khập Khiễng & Stress Nhiệt',
      icon: ActivityIcon,
      color: 'rose',
      description: 'Hệ thống tự động chấm điểm dáng đi Sprecher Score (1.0 đến 5.0). Khi điểm số vượt ngưỡng 3.0 hoặc thân nhiệt vượt 39.5°C, hệ thống lập tức gắn cờ bệnh lý.',
      input: 'Góc gù sống lưng (>12°) + Tốc độ di chuyển',
      output: 'Phân loại mức độ: Cấp 1 (Bình thường) đến Cấp 5 (Què liệt)',
      status: 'Độ nhạy phát hiện sớm 94.8%'
    },
    {
      step: 4,
      name: 'CẢNH BÁO THÔNG MINH',
      subtitle: 'Đồng Bộ Đa Thiết Bị Trực Ban',
      icon: Sparkles,
      color: 'purple',
      description: 'Phát tín hiệu cảnh báo trực tiếp trên màn hình IOC trung tâm và gửi thông báo khẩn cấp đến máy tính bảng của bác sĩ thú y phụ trách cụm chuồng.',
      input: 'Hồ sơ cá thể bò có dấu hiệu bất thường',
      output: 'Phiếu yêu cầu khám thú y (E-WorkOrder) + Lệnh cổng gạt PLC',
      status: 'Phát thông báo tức thì < 1 giây'
    },
    {
      step: 5,
      name: 'TÁCH ĐÀN & ĐIỀU TRỊ',
      subtitle: 'Kích Hoạt Cổng Gạt Tự Động & Thú Y',
      icon: GitBranch,
      color: 'emerald',
      description: 'Cổng phân đàn PLC tự động gạt bò bệnh vào Chuồng Bệnh Xá T-01 / T-02 sau khi vắt sữa xong. Bác sĩ thú y tiến hành gọt tỉa móng, bôi thuốc sát trùng và dán guốc gỗ nâng cao.',
      input: 'Tín hiệu xung 24VDC từ Edge AI tới tủ PLC S7-1200',
      output: 'Bò bệnh được cách ly an toàn, nhập liệu bệnh án điện tử',
      status: 'Tách đàn tự động 100% không cần lùa tay'
    },
    {
      step: 6,
      name: 'NGHIỆM THU HỒI PHỤC',
      subtitle: 'Theo Dõi Phục Hồi & Retrain Mô Hình',
      icon: RotateCw,
      color: 'cyan',
      description: 'Camera tiếp tục theo dõi nhịp bước chân sau điều trị để đánh giá mức độ hồi phục. Hình ảnh thực địa được lưu vào kho dữ liệu để huấn luyện lại (Retrain) mô hình AI ngày càng chính xác hơn.',
      input: 'Dữ liệu dáng đi sau 7 ngày điều trị',
      output: 'Nghiệm thu khỏi bệnh + Tập dữ liệu gán nhãn mới',
      status: 'Chu trình khép kín tự cải tiến liên tục'
    }
  ];

  const handleTriggerRetrain = () => {
    setRetrainSimulated(true);
    onDispatchAction?.('[AI RETRAIN] Đang kích hoạt tiến trình Retrain mô hình AI với 1.250 mẫu dữ liệu thực tế mới nhất... Hoàn tất: mAP tăng +1.4%!');
    setTimeout(() => setRetrainSimulated(false), 4000);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#080a0f] text-[#f1f5f9] overflow-hidden select-none">
      
      {/* 1. TOP HEADER: Slide 07 & Slide 12 Summary */}
      <div className="px-5 py-3 bg-[#0d1017] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <RotateCw className="w-5 h-5 text-amber-400" />
            <h1 className="text-sm font-mono font-bold text-white uppercase tracking-wider">
              VÒNG KÍN NGHIỆP VỤ 6 BƯỚC & ĐÁNH GIÁ MÔ HÌNH AI
            </h1>
          </div>
          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30">
            QUY TRÌNH SLIDE 05 & ĐÁNH GIÁ SLIDE 12
          </span>
        </div>

        {/* Retrain Action */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleTriggerRetrain}
            disabled={retrainSimulated}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs font-mono transition-all cursor-pointer shadow-sm active:scale-95"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${retrainSimulated ? 'animate-spin' : ''}`} />
            <span>{retrainSimulated ? 'Đang Huấn Luyện Lại...' : 'Tự Động Retrain Mô Hình'}</span>
          </button>
        </div>
      </div>

      {/* 2. MAIN WORKSPACE: Left 6-Step Stepper (7 cols) + Right AI Model Benchmark (5 cols) */}
      <div className="flex-1 grid grid-cols-12 gap-3 p-3 overflow-hidden min-h-0">
        
        {/* LEFT COLUMN: INTERACTIVE 6-STEP CLOSED-LOOP STEPPER (7 COLS) */}
        <div className="col-span-12 xl:col-span-7 flex flex-col bg-[#0d1017] rounded-xl border border-white/[0.08] overflow-hidden shadow-sm">
          {/* Header */}
          <div className="p-3 border-b border-white/[0.08] bg-black/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <div className="font-mono text-xs font-bold text-white">
                QUY TRÌNH VẬN HÀNH KHÉP KÍN — CLOSED-LOOP O&M (SLIDE 05)
              </div>
            </div>
            <span className="text-[10px] font-mono text-neutral-400">
              Nhấp vào từng bước để xem chi tiết
            </span>
          </div>

          {/* Stepper Horizontal Navigation Bar */}
          <div className="p-2.5 bg-[#0c0e14] border-b border-white/[0.08] grid grid-cols-6 gap-1 shrink-0">
            {steps.map((s, idx) => {
              const isSel = activeStep === idx;
              return (
                <button
                  key={s.step}
                  onClick={() => setActiveStep(idx)}
                  className={`p-2 rounded-lg border text-center transition-all cursor-pointer flex flex-col items-center justify-between ${
                    isSel 
                      ? 'bg-amber-500/20 border-amber-400 text-white shadow-sm' 
                      : 'bg-[#141721] border-white/[0.06] text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded ${
                    isSel ? 'bg-amber-400 text-black' : 'bg-white/[0.08] text-neutral-300'
                  }`}>
                    0{s.step}
                  </span>
                  <span className="text-[9.5px] truncate font-medium mt-1">
                    {s.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Step Detail Card */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 font-mono">
            {/* Step Hero Banner */}
            <div className="p-4 rounded-xl bg-[#141721] border border-white/[0.08] space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold text-xs">
                    BƯỚC 0{steps[activeStep].step}
                  </span>
                  <h3 className="text-base font-bold text-white">
                    {steps[activeStep].name}
                  </h3>
                </div>
                <span className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  {steps[activeStep].status}
                </span>
              </div>

              <div className="text-xs text-amber-300/80">
                {steps[activeStep].subtitle}
              </div>

              <p className="text-xs text-neutral-300 leading-relaxed font-sans pt-1">
                {steps[activeStep].description}
              </p>
            </div>

            {/* Input & Output Specifications */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06] space-y-1">
                <span className="text-neutral-500 text-[10.5px] block font-bold">ĐẦU VÀO (INPUT)</span>
                <span className="text-neutral-200">{steps[activeStep].input}</span>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06] space-y-1">
                <span className="text-neutral-500 text-[10.5px] block font-bold">ĐẦU RA (OUTPUT)</span>
                <span className="text-amber-300 font-medium">{steps[activeStep].output}</span>
              </div>
            </div>

            {/* Architectural Flow Diagram */}
            <div className="p-3.5 rounded-xl bg-[#0c0e14] border border-white/[0.06] space-y-2">
              <div className="text-[10.5px] text-neutral-400 uppercase tracking-wider">
                LUỒNG CHUYỂN TIẾP TRONG HỆ THỐNG
              </div>
              <div className="flex items-center justify-between text-[11px] p-2 rounded bg-black/60 border border-white/[0.04]">
                <span className="text-neutral-400">
                  {activeStep > 0 ? `Bước 0${activeStep}: ${steps[activeStep - 1].name}` : 'Bắt đầu quy trình'}
                </span>
                <ArrowRight className="w-4 h-4 text-amber-400" />
                <span className="text-white font-bold">
                  Bước 0{activeStep + 1}: {steps[activeStep].name}
                </span>
                <ArrowRight className="w-4 h-4 text-amber-400" />
                <span className="text-neutral-400">
                  {activeStep < 5 ? `Bước 0${activeStep + 2}: ${steps[activeStep + 1].name}` : 'Vòng lặp khép kín'}
                </span>
              </div>
            </div>
          </div>

          {/* Stepper Footer */}
          <div className="p-2.5 bg-[#0c0e14] border-t border-white/[0.08] text-[10.5px] font-mono text-neutral-400 flex items-center justify-between shrink-0">
            <span>Tối ưu vận hành · Đảm bảo chất lượng · Phát triển bền vững</span>
            <span className="text-amber-400">Chuẩn SumoLab × TH True Milk</span>
          </div>
        </div>

        {/* RIGHT COLUMN: AI MODEL EVALUATION BENCHMARK (SLIDE 12) (5 COLS) */}
        <div className="col-span-12 xl:col-span-5 flex flex-col bg-[#0d1017] rounded-xl border border-white/[0.08] overflow-hidden shadow-sm">
          {/* Header */}
          <div className="p-3 border-b border-white/[0.08] bg-black/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              <div>
                <div className="text-xs font-mono font-bold text-white uppercase">
                  KẾT QUẢ ĐÁNH GIÁ MÔ HÌNH AI (SLIDE 12)
                </div>
                <div className="text-[10px] text-neutral-400">
                  Kiểm thử trên dữ liệu thực tế tại trang trại
                </div>
              </div>
            </div>

            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
              TRUE-POSITIVE 79%
            </span>
          </div>

          <div className="flex-1 p-3 overflow-y-auto space-y-3 font-mono">
            {/* 2 Core Headline Metrics from Slide 12 */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-center space-y-1">
                <span className="text-[10.5px] text-neutral-400 block">Số Lượng Cá Thể Nhận Diện</span>
                <strong className="text-2xl font-bold text-amber-400 font-mono block">20.717</strong>
                <span className="text-[9.5px] text-emerald-400 block font-bold">Phát hiện chính xác</span>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-1">
                <span className="text-[10.5px] text-neutral-400 block">Tỷ Lệ Phát Hiện Đúng (TP)</span>
                <strong className="text-2xl font-bold text-emerald-400 font-mono block">79.0%</strong>
                <span className="text-[9.5px] text-emerald-400 block font-bold">Điều kiện che khuất & rào</span>
              </div>
            </div>

            {/* Confusion Matrix Table from Slide 12 */}
            <div className="p-3 rounded-xl bg-[#121620] border border-white/[0.06] space-y-2">
              <div className="text-[10.5px] text-neutral-400 uppercase tracking-wider flex items-center justify-between">
                <span>MA TRẬN NHẦM LẪN CHUẨN HÓA (SLIDE 12)</span>
                <span className="text-[10px] text-neutral-500">Mô hình tự hành</span>
              </div>

              {/* Confusion Matrix Breakdown */}
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between p-2 rounded bg-black/40 border border-white/[0.04]">
                  <span className="text-neutral-300">Bò bình thường (Gait Score 1-2):</span>
                  <span className="text-emerald-400 font-bold">91.2% chính xác</span>
                </div>

                <div className="flex items-center justify-between p-2 rounded bg-black/40 border border-amber-500/20">
                  <span className="text-neutral-300">Khập khiễng nhẹ (Gait Score 3):</span>
                  <span className="text-amber-400 font-bold">76.5% phát hiện sớm</span>
                </div>

                <div className="flex items-center justify-between p-2 rounded bg-black/40 border border-rose-500/20">
                  <span className="text-neutral-300">Què nặng (Gait Score 4-5):</span>
                  <span className="text-rose-400 font-bold">84.8% cảnh báo tức thì</span>
                </div>

                <div className="flex items-center justify-between p-2 rounded bg-black/40 border border-white/[0.04]">
                  <span className="text-neutral-300">Tư thế nằm nghỉ & nhai lại:</span>
                  <span className="text-cyan-400 font-bold">94.6% chính xác</span>
                </div>

                <div className="flex items-center justify-between p-2 rounded bg-emerald-950/20 border border-emerald-500/30">
                  <span className="text-emerald-300 font-bold">Độ chính xác đọc thẻ tai OCR (CAM 03):</span>
                  <span className="text-emerald-400 font-bold text-sm">99.2%</span>
                </div>
              </div>
            </div>

            {/* Field Occlusion Bounding Box Samples */}
            <div className="p-3 rounded-xl bg-[#121620] border border-white/[0.06] space-y-2 text-xs">
              <div className="text-[10.5px] text-neutral-400 uppercase tracking-wider flex items-center justify-between">
                <span>BẰNG CHỨNG NHẬN DIỆN CHE KHUẤT RÀO CHẮN THỰC ĐỊA</span>
                <span className="text-amber-400 font-bold">SLIDE 09</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <div className="p-2 rounded bg-black/50 border border-white/[0.04] space-y-1">
                  <div className="text-neutral-400">Khung ảnh: <strong>+86_01B587.jpg</strong></div>
                  <div className="text-emerald-400 font-bold">Bắt dính 8/8 bò sau rào sắt</div>
                  <div className="text-[9px] text-neutral-500">Ánh sáng ngược nắng chói</div>
                </div>
                <div className="p-2 rounded bg-black/50 border border-white/[0.04] space-y-1">
                  <div className="text-neutral-400">Khung ảnh: <strong>+86_015973.jpg</strong></div>
                  <div className="text-emerald-400 font-bold">Bắt dính 12/12 cá thể nằm</div>
                  <div className="text-[9px] text-neutral-500">Đàn bò chen chúc che nhau</div>
                </div>
              </div>
            </div>

            {/* Complex Farm Environment Resilience Note */}
            <div className="p-3 rounded-xl bg-[#121620] border border-white/[0.06] space-y-1.5 text-xs">
              <div className="text-white font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Hoạt Động Tốt Trong Điều Kiện Phức Tạp</span>
              </div>
              <p className="text-[10.5px] text-neutral-300 leading-relaxed font-sans">
                Mô hình AI của SumoLab đã được tôi luyện và thích ứng với các rào cản thực tế tại chuồng trại TH True Milk:
                ánh sáng chói lóa ngược nắng ban trưa, bóng đổ râm mát, đàn bò đứng chen chúc che khuất lẫn nhau và các thanh song sắt chuồng nuôi.
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="p-2.5 bg-[#0c0e14] border-t border-white/[0.08] text-[10.5px] font-mono text-neutral-400 flex items-center justify-between shrink-0">
            <span>Tập dữ liệu: <strong>Hàng ngàn ảnh gán nhãn thực địa</strong></span>
            <span className="text-emerald-400">GPU Edge Inferencing OK</span>
          </div>
        </div>

      </div>

    </div>
  );
}

function ActivityIcon(props: any) {
  return (
    <svg 
      {...props} 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  );
}
