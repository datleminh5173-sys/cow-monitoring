import React, { useState } from 'react';
import { 
  X, 
  Play, 
  Layers, 
  Info, 
  Video, 
  Compass, 
  CheckCircle2, 
  Maximize2,
  Sparkles,
  ArrowRight
} from 'lucide-react';

interface Barn3dWalkthroughModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Barn3dWalkthroughModal({ isOpen, onClose }: Barn3dWalkthroughModalProps) {
  const [activeTab, setActiveTab] = useState<'video' | 'section' | 'crossover_explain'>('video');
  const [selectedVideo, setSelectedVideo] = useState<'media1' | 'media3' | 'media2'>('media1');

  if (!isOpen) return null;

  const videoMeta = {
    media1: {
      title: 'Video 1: Toàn Cảnh Bên Trong Chuồng Nuôi & Ô Nằm Đệm Cát',
      src: '/media/media1.mp4',
      badge: 'CCTV THỰC TẾ · GÓC NHÌN DẦM NÓC',
      desc: 'Quay thực tế dọc hành lang chuồng nuôi 166m: 3 hàng ô nằm đệm cát khung inox chữ U bên trái, lối cào phân tự động ở giữa, rào tự khóa Headlock và máng ăn bên phải. Phía trên là quạt Cyclone và giàn phun ẩm hạ nhiệt.',
      keypoints: [
        'Hàng ô nằm đệm cát êm móng (bò nằm 12-14 tiếng/ngày)',
        'Lối cào phân bê tông xẻ rãnh ma sát chống trượt',
        'Rào thép tự khóa Headlock đối trọng mở khẩn cấp',
        'Giàn quạt trần Cyclone & vòi phun hạ nhiệt tự động'
      ]
    },
    media3: {
      title: 'Video 2: Bò Thò Đầu Qua Rào Headlock Ăn Cỏ Máng TMR',
      src: '/media/media3.mp4',
      badge: 'AI POSE ESTIMATION · TRỤC MÁNG ĂN TMR',
      desc: 'Mô hình AI bám khung xương nhận diện tư thế ăn (Pose Estimation: eat). Rào Headlock ngăn cách tuyệt đối đàn bò với lòng đường máng ăn TMR 5.1m - nơi xe bồn trộn rải cỏ và robot AGV OptiDuo vận hành liên tục.',
      keypoints: [
        'Trục máng cỏ TMR rộng 5.1m là đường chạy độc lập của xe rải thức ăn',
        'Bò chỉ thò đầu qua rào để ăn, tuyệt đối không nhảy qua lòng đường TMR',
        'AI theo dõi thời gian và tần suất ăn của từng cá thể qua thẻ tai',
        'Cần gạt cơ học khóa giữ hàng loạt bò khi tiêm phòng định kỳ'
      ]
    },
    media2: {
      title: 'Video 3: Soi Bước Chân Móng Guốc & Dáng Đi Trên Sàn Bê Tông',
      src: '/media/media2.mp4',
      badge: 'SPRECHER SCORE 1.0 - 5.0 · CHẨN ĐOÁN TẬT MÓNG',
      desc: 'Hệ thống AI theo dõi sải bước chân của bò trên nền bê tông xẻ rãnh, tự động chấm điểm dáng đi Sprecher 1.0 - 5.0 để phát hiện sớm viêm kẽ móng, gù lưng hoặc áp xe trước khi bò bị què nặng.',
      keypoints: [
        'Độ cao lắp camera 3.6m - 4.2m, góc chúc 18° - 22° bắt trọn 4 móng guốc',
        'Cự ly vàng ~27m giúp hình ảnh đạt độ phân giải cao 100-250 PPM',
        'Phát hiện khập khiễng, bước chân né trọng tải ngay từ Sprecher 2.0',
        'Tự động gửi cảnh báo về máy tính bảng bác sĩ thú y gọt móng'
      ]
    }
  };

  const currentVideo = videoMeta[selectedVideo];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="bg-[#0e0e12] border border-white/20 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.9)] text-white">
        
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#141418] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center border border-white/20">
              <Compass className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white tracking-wide uppercase flex items-center gap-2">
                Mô Hình Kiến Trúc & Video Thực Tế Chuồng Nuôi (166m × 33.3m)
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  CHUẨN FREESTALL QUỐC TẾ
                </span>
              </h3>
              <p className="text-xs text-neutral-400 font-mono">
                Khám phá chi tiết không gian 3D, video CCTV chuồng thực tế và nguyên lý bố trí 24 Camera AI không điểm mù
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-neutral-400 hover:text-white transition-colors cursor-pointer border-0"
            title="Đóng (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 py-2 bg-[#111116] border-b border-white/10 flex items-center gap-2 shrink-0 overflow-x-auto scrollbar-thin">
          <button
            onClick={() => setActiveTab('video')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold font-mono transition-all flex items-center gap-2 cursor-pointer border ${
              activeTab === 'video'
                ? 'bg-white text-black border-white shadow-lg'
                : 'bg-[#18181f] text-neutral-400 hover:text-white border-white/10'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>1. VIDEO THỰC TẾ CCTV ({selectedVideo.toUpperCase()})</span>
          </button>

          <button
            onClick={() => setActiveTab('section')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold font-mono transition-all flex items-center gap-2 cursor-pointer border ${
              activeTab === 'section'
                ? 'bg-white text-black border-white shadow-lg'
                : 'bg-[#18181f] text-neutral-400 hover:text-white border-white/10'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>2. BẢN VẼ MẶT CẮT KIẾN TRÚC 3D</span>
          </button>

          <button
            onClick={() => setActiveTab('crossover_explain')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold font-mono transition-all flex items-center gap-2 cursor-pointer border ${
              activeTab === 'crossover_explain'
                ? 'bg-white text-black border-white shadow-lg'
                : 'bg-[#18181f] text-neutral-400 hover:text-white border-white/10'
            }`}
          >
            <Info className="w-3.5 h-3.5" />
            <span>3. GIẢI THÍCH LỐI CROSSOVER & BỐ TRÍ CAM</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto scrollbar-thin p-5 bg-[#0a0a0d]">
          
          {/* ============================================================== */}
          {/* TAB 1: VIDEO THỰC TẾ TRANG TRẠI CCTV                           */}
          {/* ============================================================== */}
          {activeTab === 'video' && (
            <div className="space-y-4">
              {/* Video Selector Pills */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'media1', label: 'Video 1: Toàn Cảnh Chuồng & Ô Nằm', sub: 'Quay từ xà gồ dầm nóc' },
                  { id: 'media3', label: 'Video 2: Bò Ăn Cỏ Tại Rào Headlock', sub: 'AI Pose: Nhận diện ăn TMR' },
                  { id: 'media2', label: 'Video 3: Soi Bước Chân Móng Guốc', sub: 'AI Sprecher: Dáng đi' }
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setSelectedVideo(item.id as any)}
                    className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                      selectedVideo === item.id
                        ? 'bg-[#1e1e28] border-white/50 text-white shadow-md'
                        : 'bg-[#121217] border-white/10 text-neutral-400 hover:text-white hover:bg-[#181820]'
                    }`}
                  >
                    <div className="text-xs font-bold font-mono">{item.label}</div>
                    <div className="text-[10px] text-neutral-400 mt-0.5">{item.sub}</div>
                  </button>
                ))}
              </div>

              {/* Main Player & Explanatory Callouts */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                
                {/* Left: Video Player */}
                <div className="lg:col-span-8 bg-black rounded-xl overflow-hidden border border-white/15 relative flex flex-col justify-center">
                  <div className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-md bg-black/75 border border-white/20 text-[10px] font-mono font-bold text-white flex items-center gap-1.5 backdrop-blur-sm">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>{currentVideo.badge}</span>
                  </div>

                  <video
                    key={currentVideo.src}
                    src={currentVideo.src}
                    autoPlay
                    loop
                    muted
                    controls
                    playsInline
                    className="w-full h-auto max-h-[380px] object-contain block bg-black"
                  />

                  <div className="p-3 bg-[#111116] border-t border-white/10 text-xs font-mono text-neutral-300">
                    {currentVideo.desc}
                  </div>
                </div>

                {/* Right: Technical Highlights */}
                <div className="lg:col-span-4 bg-[#121218] border border-white/10 rounded-xl p-4 flex flex-col justify-between space-y-3">
                  <div>
                    <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider">
                      ĐẶC TÍNH KIẾN TRÚC TRONG VIDEO
                    </span>
                    <h4 className="text-sm font-bold text-white mt-1">
                      {currentVideo.title}
                    </h4>
                  </div>

                  <div className="space-y-2">
                    {currentVideo.keypoints.map((pt, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-neutral-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </div>
                    ))}
                  </div>

                  <div className="p-3 rounded-lg bg-[#181822] border border-white/10 text-[11px] font-mono text-neutral-300 space-y-1">
                    <div className="text-white font-bold flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-cyan-400" />
                      <span>Thông số kỹ thuật quang học AI:</span>
                    </div>
                    <div>· Độ cao dầm treo: 3.6m - 4.2m</div>
                    <div>· Góc chúc: 18° - 22° (soi dọc hành lang)</div>
                    <div>· Độ phân giải AI: 100 - 250 PPM</div>
                    <div>· Tỷ lệ che khuất (Occlusion): &lt; 2%</div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 2: MẶT CẮT KIẾN TRÚC 3D (CROSS-SECTION)                    */}
          {/* ============================================================== */}
          {activeTab === 'section' && (
            <div className="space-y-4">
              <div className="p-3 bg-[#121217] border border-white/10 rounded-xl text-xs font-mono text-neutral-300 leading-relaxed">
                <span className="text-white font-bold">MẶT CẮT NGANG CHUỒNG (RỘNG 33.3M): </span>
                Chuồng bò sữa tiêu chuẩn thế giới có 2 dãy đối xứng hoàn toàn (Dãy Bắc & Dãy Nam), mỗi dãy nuôi 150 bò độc lập.
                Ở chính giữa là <strong className="text-emerald-400">Trục Máng Ăn TMR (Rộng 5.1m)</strong> cho xe trộn rải cỏ chạy thẳng từ đầu đến cuối chuồng.
                Bò ở 2 bên không bao giờ băng qua máng ăn này!
              </div>

              {/* SVG 3D Isometric Cross-Section */}
              <div className="bg-[#0b0b0e] border border-white/15 rounded-xl p-4 overflow-x-auto scrollbar-thin">
                <svg viewBox="0 0 960 400" className="w-full min-w-[700px] h-auto block select-none font-sans">
                  <defs>
                    <linearGradient id="groundGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1a1a22" />
                      <stop offset="100%" stopColor="#0d0d12" />
                    </linearGradient>
                    <linearGradient id="roofGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2c2c36" />
                      <stop offset="100%" stopColor="#16161c" />
                    </linearGradient>
                  </defs>

                  {/* Sky/Background */}
                  <rect x="0" y="0" width="960" height="400" fill="#08080b" />

                  {/* KÈO THÉP NÓC NHÀ TIỀN CHẾ (Roof Truss) */}
                  <polygon points="40,160 480,40 920,160 910,168 480,55 50,168" fill="url(#roofGrad)" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
                  {/* Cột chống thép I-Beam 2 bên và ở giữa */}
                  <rect x="45" y="160" width="10" height="180" fill="#24242c" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                  <rect x="905" y="160" width="10" height="180" fill="#24242c" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                  <rect x="375" y="100" width="8" height="240" fill="#2a2a35" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />
                  <rect x="577" y="100" width="8" height="240" fill="#2a2a35" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />

                  {/* MẶT SÀN BÊ TÔNG TOÀN KHU (Floor Level: y = 340) */}
                  <rect x="40" y="340" width="880" height="45" fill="url(#groundGrad)" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />

                  {/* =================================================== */}
                  {/* KHU VỰC 1: DÃY Ô NẰM CÁT BẮC (10.0m · x: 55 - 280) */}
                  {/* =================================================== */}
                  <rect x="55" y="332" width="225" height="8" rx="2" fill="#c4a47c" opacity="0.4" />
                  {/* 3 Hàng ô chữ U Inox */}
                  {[75, 135, 195].map((cx, i) => (
                    <g key={`cubicle-u-north-${i}`}>
                      <path d={`M ${cx} 332 L ${cx} 275 A 12 12 0 0 1 ${cx + 30} 275 L ${cx + 30} 332`} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2" />
                      <line x1={cx - 10} y1="285" x2={cx + 40} y2="285" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" />
                    </g>
                  ))}
                  {/* Quạt trần HVLS 7.3m Dãy Bắc */}
                  <g transform="translate(165, 140)">
                    <circle r="12" fill="#22222a" stroke="#ffffff" strokeWidth="1.2" />
                    <line x1="-35" y1="0" x2="35" y2="0" stroke="rgba(255,255,255,0.4)" strokeWidth="2" />
                    <text x="0" y="24" textAnchor="middle" fill="#a3a3a3" fontSize="8" fontFamily="monospace">QUẠT HVLS 7.3M</text>
                  </g>
                  {/* Nhãn Dãy Ô Nằm Bắc */}
                  <text x="167" y="365" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">DÃY Ô NẰM CÁT BẮC (10.0M)</text>
                  <text x="167" y="377" textAnchor="middle" fill="#888888" fontSize="8" fontFamily="monospace">150 Ô NẰM ĐỆM CÁT ÊM</text>

                  {/* =================================================== */}
                  {/* KHU VỰC 2: LỐI CÀO PHÂN BẮC (4.1m · x: 280 - 375)  */}
                  {/* =================================================== */}
                  <rect x="280" y="340" width="95" height="5" fill="#18181f" />
                  {/* Vết xẻ rãnh ma sát */}
                  {Array.from({ length: 6 }).map((_, i) => (
                    <line key={`groove-${i}`} x1={290 + i * 14} y1="340" x2={290 + i * 14} y2="345" stroke="#ffffff" strokeWidth="0.8" opacity="0.3" />
                  ))}
                  <text x="327" y="365" textAnchor="middle" fill="#e5e5e5" fontSize="9" fontWeight="bold">LỐI CÀO PHÂN</text>
                  <text x="327" y="377" textAnchor="middle" fill="#888888" fontSize="8" fontFamily="monospace">RỘNG 4.1M</text>

                  {/* RÀO TỰ KHÓA HEADLOCK BẮC (x: 375) */}
                  <line x1="375" y1="260" x2="375" y2="340" stroke="#ffffff" strokeWidth="3" />
                  <line x1="365" y1="290" x2="385" y2="290" stroke="#ffffff" strokeWidth="1.5" />
                  <text x="375" y="250" textAnchor="middle" fill="#00ffff" fontSize="8" fontWeight="bold" fontFamily="monospace">RÀO HEADLOCK</text>

                  {/* =================================================== */}
                  {/* KHU VỰC 3: TRỤC MÁNG ĂN TMR TRUNG TÂM (5.1m · x: 380 - 580) */}
                  {/* =================================================== */}
                  <rect x="380" y="336" width="200" height="9" fill="#1e3a1e" stroke="#22c55e" strokeWidth="1" />
                  {/* Lớp cỏ TMR tươi xanh */}
                  <rect x="382" y="333" width="30" height="4" fill="#22c55e" rx="1" />
                  <rect x="548" y="333" width="30" height="4" fill="#22c55e" rx="1" />
                  {/* Vạch tim đường xe chạy */}
                  <line x1="380" y1="340" x2="580" y2="340" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" strokeDasharray="6 4" />
                  {/* Xe rải TMR biểu tượng */}
                  <g transform="translate(480, 310)">
                    <rect x="-35" y="-18" width="70" height="24" rx="4" fill="#1a1a24" stroke="#ffffff" strokeWidth="1.2" />
                    <circle cx="-20" cy="8" r="6" fill="#333333" stroke="#ffffff" strokeWidth="1" />
                    <circle cx="20" cy="8" r="6" fill="#333333" stroke="#ffffff" strokeWidth="1" />
                    <text x="0" y="-3" textAnchor="middle" fill="#22c55e" fontSize="7.5" fontWeight="bold" fontFamily="monospace">XE RẢI TMR</text>
                  </g>
                  <text x="480" y="365" textAnchor="middle" fill="#22c55e" fontSize="10" fontWeight="bold">TRỤC MÁNG ĂN TMR (5.1M)</text>
                  <text x="480" y="377" textAnchor="middle" fill="#888888" fontSize="8" fontFamily="monospace">XE TMR CHẠY THẲNG 166M · BÒ KHÔNG BĂNG QUA</text>

                  {/* RÀO TỰ KHÓA HEADLOCK NAM (x: 585) */}
                  <line x1="585" y1="260" x2="585" y2="340" stroke="#ffffff" strokeWidth="3" />
                  <line x1="575" y1="290" x2="595" y2="290" stroke="#ffffff" strokeWidth="1.5" />
                  <text x="585" y="250" textAnchor="middle" fill="#00ffff" fontSize="8" fontWeight="bold" fontFamily="monospace">RÀO HEADLOCK</text>

                  {/* =================================================== */}
                  {/* KHU VỰC 4: LỐI CÀO PHÂN NAM (4.1m · x: 585 - 680)  */}
                  {/* =================================================== */}
                  <rect x="585" y="340" width="95" height="5" fill="#18181f" />
                  {Array.from({ length: 6 }).map((_, i) => (
                    <line key={`groove-s-${i}`} x1={595 + i * 14} y1="340" x2={595 + i * 14} y2="345" stroke="#ffffff" strokeWidth="0.8" opacity="0.3" />
                  ))}
                  <text x="632" y="365" textAnchor="middle" fill="#e5e5e5" fontSize="9" fontWeight="bold">LỐI CÀO PHÂN</text>
                  <text x="632" y="377" textAnchor="middle" fill="#888888" fontSize="8" fontFamily="monospace">RỘNG 4.1M</text>

                  {/* =================================================== */}
                  {/* KHU VỰC 5: DÃY Ô NẰM CÁT NAM (10.0m · x: 680 - 905) */}
                  {/* =================================================== */}
                  <rect x="680" y="332" width="225" height="8" rx="2" fill="#c4a47c" opacity="0.4" />
                  {[700, 760, 820].map((cx, i) => (
                    <g key={`cubicle-u-south-${i}`}>
                      <path d={`M ${cx} 332 L ${cx} 275 A 12 12 0 0 1 ${cx + 30} 275 L ${cx + 30} 332`} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2" />
                      <line x1={cx - 10} y1="285" x2={cx + 40} y2="285" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" />
                    </g>
                  ))}
                  <g transform="translate(790, 140)">
                    <circle r="12" fill="#22222a" stroke="#ffffff" strokeWidth="1.2" />
                    <line x1="-35" y1="0" x2="35" y2="0" stroke="rgba(255,255,255,0.4)" strokeWidth="2" />
                    <text x="0" y="24" textAnchor="middle" fill="#a3a3a3" fontSize="8" fontFamily="monospace">QUẠT HVLS 7.3M</text>
                  </g>
                  <text x="792" y="365" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">DÃY Ô NẰM CÁT NAM (10.0M)</text>
                  <text x="792" y="377" textAnchor="middle" fill="#888888" fontSize="8" fontFamily="monospace">150 Ô NẰM ĐỆM CÁT ÊM</text>

                  {/* VỊ TRÍ GẮN CAMERA AI TRÊN DẦM THÉP */}
                  <g transform="translate(375, 200)">
                    <circle r="6" fill="#ffffff" />
                    <polygon points="6,-3 16,0 6,3" fill="#ffffff" />
                    <text x="-12" y="4" textAnchor="end" fill="#ffffff" fontSize="8" fontFamily="monospace" fontWeight="bold">CAM AI DỌC LỐI ĂN (H = 3.6M)</text>
                  </g>
                  <g transform="translate(585, 200)">
                    <circle r="6" fill="#ffffff" />
                    <polygon points="-6,-3 -16,0 -6,3" fill="#ffffff" />
                    <text x="12" y="4" textAnchor="start" fill="#ffffff" fontSize="8" fontFamily="monospace" fontWeight="bold">CAM AI DỌC LỐI ĂN (H = 3.6M)</text>
                  </g>
                </svg>
              </div>

              {/* Legend callouts */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
                <div className="p-3 bg-[#131318] rounded-xl border border-white/10">
                  <div className="text-white font-bold mb-1">1. Đàn Bò Bắc (150 con):</div>
                  <div className="text-neutral-400">Sinh hoạt trọn vẹn ở nửa phía Bắc chuồng. Nằm ngủ trên đệm cát, đi lại trên lối cào phân Bắc và ăn cỏ tại rào Headlock Bắc.</div>
                </div>
                <div className="p-3 bg-[#131318] rounded-xl border border-white/10">
                  <div className="text-emerald-400 font-bold mb-1">2. Trục Giữa TMR (5.1m):</div>
                  <div className="text-neutral-400">Dành riêng cho máy móc cơ giới (xe trộn TMR 12-16 khối, robot OptiDuo). Bò không đi qua đây nên không có bất kỳ lối cắt ngang nào trên máng ăn.</div>
                </div>
                <div className="p-3 bg-[#131318] rounded-xl border border-white/10">
                  <div className="text-white font-bold mb-1">3. Đàn Bò Nam (150 con):</div>
                  <div className="text-neutral-400">Sinh hoạt độc lập đối xứng ở nửa phía Nam chuồng. Hệ thống cào phân tự động và quạt làm mát hoạt động hoàn toàn độc lập với phía Bắc.</div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: GIẢI THÍCH LỐI CROSSOVER & BỐ TRÍ CAM                   */}
          {/* ============================================================== */}
          {activeTab === 'crossover_explain' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Card 1: Bản chất Crossover */}
                <div className="bg-[#121218] border border-white/10 rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-white font-bold text-sm">
                    <Compass className="w-4 h-4 text-white" />
                    <span>1. LỐI SANG NGANG (CROSSOVER) THỰC CHẤT LÀ GÌ?</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed font-mono">
                    Trong một dãy chuồng dài 166m, 3 hàng ô nằm đệm cát chiếm diện tích rất lớn.
                    Nếu 3 hàng ô nằm này kéo dài liên tục 166m không có lối hở, một con bò đang nằm nghỉ ở ô số 70 muốn đi ra uống nước hoặc ra máng ăn sẽ phải đi bộ gần 80 mét!
                  </p>
                  <p className="text-xs text-neutral-300 leading-relaxed font-mono">
                    Do đó, tiêu chuẩn chuồng bò thế giới quy định cứ mỗi <strong>~40 mét</strong> phải ngắt hàng ô nằm ra một lối đi rộng <strong>3.0m - 4.0m</strong>, gọi là <strong>Lối Sang Ngang (Crossover)</strong>.
                  </p>
                  <div className="p-3 bg-[#181822] rounded-lg border border-white/15 text-xs font-mono text-emerald-300">
                    <strong>Điểm mấu chốt:</strong> Lối sang ngang chỉ kết nối giữa <em>Hàng ô nằm</em> và <em>Lối đi cào phân</em> TRONG CÙNG MỘT DÃY. Nó <strong>tuyệt đối KHÔNG cắt ngang qua trục máng cỏ TMR</strong> để sang dãy đối diện!
                  </div>
                </div>

                {/* Card 2: Chổi cọ & Máng nước */}
                <div className="bg-[#121218] border border-white/10 rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-white font-bold text-sm">
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                    <span>2. VÌ SAO ĐẶT MÁNG NƯỚC & CHỔI MASSAGE TẠI ĐÂY?</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed font-mono">
                    Lối sang ngang là "ngã tư giao thông" nhộn nhịp nhất của đàn bò. Người ta tận dụng vị trí này để lắp đặt:
                  </p>
                  <ul className="text-xs text-neutral-300 space-y-1.5 font-mono list-disc list-inside">
                    <li>
                      <strong>Máng nước uống inox phao cơ:</strong> Bò sữa cao sản uống 100 - 150 lít nước/ngày. Máng nước đặt ở đây giúp bò uống ngay sau khi đứng dậy rời ô nằm.
                    </li>
                    <li>
                      <strong>Chổi massage DeLaval tự xoay:</strong> Khi bò tì lưng vào, chổi tự quay để cọ lưng, gãi ngứa và kích thích tiết sữa.
                    </li>
                    <li>
                      <strong>85% hành vi động dục (nhảy đè):</strong> Đàn bò thường tụ tập quay đầu tại Crossover, đây là "điểm vàng" để AI phát hiện bò động dục nhảy lên lưng nhau.
                    </li>
                  </ul>
                </div>

                {/* Card 3: Khắc phục lỗi bố trí Cam */}
                <div className="bg-[#121218] border border-white/10 rounded-xl p-4 space-y-3 md:col-span-2">
                  <div className="flex items-center gap-2 text-white font-bold text-sm">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>3. CÁCH ĐẶT CAMERA AI (CAM X-01..X-04) CHUẨN THỰC TẾ</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                    <div className="p-3 bg-[#181820] rounded-xl border border-red-500/20 text-neutral-300">
                      <div className="text-red-400 font-bold mb-1">❌ Bố trí cũ (Chưa chuẩn kiến trúc):</div>
                      <div>· Vẽ lối Crossover đục thủng xuyên qua cả trục máng cỏ TMR.</div>
                      <div>· Đặt camera lơ lửng ngay giữa tim đường xe TMR chạy (y: 184).</div>
                      <div>· Nhãn tên đè lên camera hành lang ô nằm gây rối mắt.</div>
                    </div>

                    <div className="p-3 bg-[#181820] rounded-xl border border-emerald-500/30 text-neutral-200">
                      <div className="text-emerald-400 font-bold mb-1">✓ Bố trí mới (Chuẩn kỹ thuật 100%):</div>
                      <div>· Trục máng cỏ TMR 5.1m chạy liền mạch 166m, không bị cắt đứt.</div>
                      <div>· Crossover tách thành 2 nhánh độc lập (Bắc y: 20-159 & Nam y: 210-349).</div>
                      <div>· <strong>CAM X-01 & CAM X-02</strong>: Gắn trên dầm tường Bắc Mốc 40m & 83m, soi dọc theo lối Crossover Bắc xuống chổi xoay & bồn nước.</div>
                      <div>· <strong>CAM X-03 & CAM X-04</strong>: Gắn trên dầm tường Nam Mốc 83m & 126m, soi dọc ngược lên Crossover Nam.</div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#141418] border-t border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs font-mono text-neutral-400">
            Hệ thống giám sát thị giác máy tính AI · Trang trại bò sữa 166m × 33.3m
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white hover:bg-neutral-200 text-black text-xs font-bold transition-all cursor-pointer border-0 shadow-md"
          >
            ĐÃ HIỂU & ĐÓNG LẠI
          </button>
        </div>

      </div>
    </div>
  );
}
