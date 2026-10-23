import { useState } from 'react';
import { 
  Camera, 
  Eye, 
  Thermometer, 
  Maximize2, 
  Activity, 
  CheckCircle2, 
  Layers, 
  MapPin, 
  ShieldCheck, 
  Cpu, 
  Flame, 
  Wind,
  Zap,
  Info
} from 'lucide-react';

interface StandardCameraViewProps {
  initialBarnId?: string;
  onDispatchAction?: (msg: string) => void;
}

interface CameraSpec {
  id: string;
  code: string;
  name: string;
  type: string;
  location: string;
  coverage: string;
  streamUrl: string;
  ip: string;
  port: number;
  heightMeters: string;
  tiltAngle: string;
  ipRating: string;
  poePowerWatts: string;
  aiFunction: string;
  badge: string;
  pos: { x: number; y: number; angle: number }; // For SVG floorplan 60m x 24m
}

export default function StandardCameraView({
  initialBarnId = 'B-01',
  onDispatchAction
}: StandardCameraViewProps) {
  const [selectedBarnId, setSelectedBarnId] = useState<string>(initialBarnId);
  const [selectedCamIndex, setSelectedCamIndex] = useState<number>(1); // Default to CAM 02 (Pose)
  const [aiOverlayActive, setAiOverlayActive] = useState<boolean>(true);
  const [thermalViewActive, setThermalViewActive] = useState<boolean>(false);

  // Exact 6-camera catalog defined in Slide 4 of the SumoLab Pitch Deck
  const cameras: CameraSpec[] = [
    {
      id: 'CAM-01',
      code: 'CAM 01',
      name: 'Toàn Cảnh Chuồng (Quét Mật Độ Đàn)',
      type: 'Quang Học 4MP DarkFighter (Góc Siêu Rộng 120°)',
      location: 'Đầu hồi chuồng trung tâm, bao quát toàn dải 60m',
      coverage: 'Toàn bộ mặt bằng 60m × 24m, phân tích mật độ phân bố',
      streamUrl: '/media/demo_4in1.mp4',
      ip: '192.168.10.41',
      port: 554,
      heightMeters: '4.2m',
      tiltAngle: '35°',
      ipRating: 'IP67',
      poePowerWatts: '8.5W (PoE Cat6)',
      aiFunction: 'Phát hiện cá thể (OBB), đếm tổng đàn, vẽ bản đồ mật độ (Density Heatmap)',
      badge: 'QUANG HỌC · TOÀN CẢNH',
      pos: { x: 50, y: 15, angle: 90 }
    },
    {
      id: 'CAM-02',
      code: 'CAM 02',
      name: 'Lối Vắt Sữa (Phân Tích Dáng Đi & Què Chân)',
      type: 'Quang Học 4K Tốc Độ Cao 60FPS (Varifocal Motorized)',
      location: 'Hành lang dẫn ra nhà vắt sữa Rotary, soi góc nghiêng bước đi',
      coverage: 'Đoạn đường đi bộ thẳng 15m, soi chi tiết 4 móng chân',
      streamUrl: '/media/demo_pose.mp4',
      ip: '192.168.10.42',
      port: 554,
      heightMeters: '3.6m',
      tiltAngle: '30°',
      ipRating: 'IP67',
      poePowerWatts: '11.2W (PoE Cat6)',
      aiFunction: 'AI phân tích 18 khớp xương, góc gù sống lưng, phát hiện khập khiễng Sprecher Score 1-5',
      badge: 'POSE 18-KP · KHẬP KHIỄNG',
      pos: { x: 88, y: 35, angle: 180 }
    },
    {
      id: 'CAM-03',
      code: 'CAM 03',
      name: 'Lối Đi Hẹp (Đo Thân Nhiệt + Đọc Thẻ Tai OCR)',
      type: 'Dual-Lens Quang Học 4K + Cảm Biến Nhiệt Hồng Ngoại',
      location: 'Cổng thắt nút cổ chai (Chute) trước cân điện tử',
      coverage: 'Cận cảnh từng con bò đi đơn lẻ qua cổng',
      streamUrl: '/media/demo_eartag.mp4',
      ip: '192.168.10.43',
      port: 554,
      heightMeters: '3.5m',
      tiltAngle: '45°',
      ipRating: 'IP67',
      poePowerWatts: '14.0W (PoE Cat6)',
      aiFunction: 'OCR đọc mã thẻ tai chính xác 99.2% + Đo thân nhiệt hốc mắt (Phát hiện sốt/viêm vú)',
      badge: 'DUAL-LENS · THÂN NHIỆT + THẺ TAI',
      pos: { x: 88, y: 75, angle: 220 }
    },
    {
      id: 'CAM-04',
      code: 'CAM 04',
      name: 'Máng Ăn (Đo Thể Tích & Giám Sát Cỏ TMR)',
      type: 'Camera 3D RGB-D Công Nghiệp (Orbbec Gemini Industrial)',
      location: 'Treo dọc hành lang trung tâm máng ăn chuồng 60m',
      coverage: 'Toàn bộ rãnh máng ăn TMR bên trái & bên phải',
      streamUrl: '/media/demo_depth.mp4',
      ip: '192.168.10.44',
      port: 8554,
      heightMeters: '3.8m',
      tiltAngle: '40°',
      ipRating: 'IP67',
      poePowerWatts: '12.5W (PoE Cat6)',
      aiFunction: 'Quét 3D PointCloud ước lượng thể tích cỏ, phát hiện máng hụt, điều hướng Robot AGV',
      badge: 'RGB-D 3D · MÁNG CỎ',
      pos: { x: 50, y: 50, angle: 90 }
    },
    {
      id: 'CAM-05',
      code: 'CAM 05',
      name: 'Ô Đệm Nằm Nghỉ (Giám Sát Nằm & Nhai Lại)',
      type: 'Quang Học ColorVu Ban Đêm Không Cần Đèn (Ultra Low-Light)',
      location: 'Phía trên dải đệm cát nằm nghỉ ngơi tự do',
      coverage: 'Các ô nằm cá thể (Cubicles), soi cử động quai hàm',
      streamUrl: '/media/demo_behavior.mp4',
      ip: '192.168.10.45',
      port: 554,
      heightMeters: '3.8m',
      tiltAngle: '35°',
      ipRating: 'IP67',
      poePowerWatts: '9.0W (PoE Cat6)',
      aiFunction: 'Giám sát chỉ số nhai lại (Rumination Time), thời gian nằm nghỉ (Welfare Index)',
      badge: 'BEHAVIOR · NHAI LẠI & Ô NẰM',
      pos: { x: 20, y: 35, angle: 45 }
    },
    {
      id: 'CAM-06',
      code: 'CAM 06',
      name: 'Giàn Làm Mát (Đo Thân Nhiệt Kích Hoạt Phun Sương)',
      type: 'Camera Nhiệt FLIR Radiometric Thermal Array',
      location: 'Khu vực giàn quạt & béc phun sương làm mát',
      coverage: 'Toàn bộ vùng bò đứng đón gió quạt và tắm mát',
      streamUrl: '/media/demo_box.mp4',
      ip: '192.168.10.46',
      port: 554,
      heightMeters: '4.0m',
      tiltAngle: '45°',
      ipRating: 'IP67',
      poePowerWatts: '13.5W (PoE Cat6)',
      aiFunction: 'Bản đồ nhiệt bức xạ da lưng, tự động gửi lệnh PLC kích hoạt quạt và béc phun sương',
      badge: 'THERMAL FLIR · GIÀN LÀM MÁT',
      pos: { x: 20, y: 75, angle: 315 }
    }
  ];

  const currentCam = cameras[selectedCamIndex];

  return (
    <div className="flex-1 flex flex-col h-full bg-[#080a0f] text-[#f1f5f9] overflow-hidden select-none">
      
      {/* 1. TOP HEADER BANNER: Standard 6-Camera System of SumoLab */}
      <div className="px-5 py-2.5 bg-[#0d1017] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-amber-400" />
            <h1 className="text-sm font-mono font-bold text-white uppercase tracking-wider">
              HỆ THỐNG 6 CAMERA CHUẨN SUMOLAB (MẶT BẰNG 60M × 24M)
            </h1>
          </div>
          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30">
            QUY CHUẨN THIẾT KẾ SLIDE 04
          </span>
        </div>

        {/* Barn Selector */}
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="text-neutral-400">Đang xem chuồng:</span>
          <select
            value={selectedBarnId}
            onChange={e => {
              setSelectedBarnId(e.target.value);
              onDispatchAction?.(`Đã chuyển luồng camera sang ${e.target.value}`);
            }}
            className="px-3 py-1 bg-[#141721] border border-white/[0.1] rounded-lg text-white font-bold cursor-pointer focus:outline-none focus:border-amber-400"
          >
            {['B-01', 'B-02', 'B-03', 'B-04', 'B-05', 'B-06', 'B-07', 'B-08', 'B-09', 'B-10', 'T-01', 'T-02'].map(b => (
              <option key={b} value={b}>Chuồng {b} (60m × 24m)</option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. MAIN WORKSPACE: Left Video Viewport (7 cols) + Right Floorplan & Specs (5 cols) */}
      <div className="flex-1 grid grid-cols-12 gap-3 p-3 overflow-hidden min-h-0">
        
        {/* LEFT COLUMN: ACTIVE CAMERA VIDEO FEED (7 COLS) */}
        <div className="col-span-12 xl:col-span-7 flex flex-col bg-[#0d1017] rounded-xl border border-white/[0.08] overflow-hidden shadow-sm">
          {/* Top Bar of Video */}
          <div className="p-3 border-b border-white/[0.08] bg-black/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
              <div className="font-mono text-xs font-bold text-white">
                {currentCam.code}: {currentCam.name}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setAiOverlayActive(!aiOverlayActive)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono transition-all cursor-pointer ${
                  aiOverlayActive 
                    ? 'bg-amber-500 text-black font-bold' 
                    : 'bg-white/[0.05] text-neutral-400 hover:text-white'
                }`}
              >
                {aiOverlayActive ? '✓ AI OVERLAY BẬT' : 'AI OVERLAY TẮT'}
              </button>

              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                1080P · 30 FPS
              </span>
            </div>
          </div>

          {/* Video Viewport with Industrial Telemetry HUD */}
          <div className="relative flex-1 bg-black overflow-hidden flex items-center justify-center min-h-[260px]">
            <video
              key={currentCam.streamUrl}
              src={currentCam.streamUrl}
              autoPlay
              loop
              muted
              playsInline
              className={`w-full h-full object-cover ${thermalViewActive ? 'filter hue-rotate-180 contrast-125' : ''}`}
            />

            {/* Top-Left Telemetry Tag */}
            <div className="absolute top-2.5 left-2.5 px-2.5 py-1.5 rounded-lg bg-black/80 backdrop-blur border border-white/10 text-[10px] font-mono text-neutral-300 space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span className="text-white font-bold">{currentCam.code} · {selectedBarnId}</span>
              </div>
              <div className="text-neutral-400 text-[9.5px]">
                IP: {currentCam.ip}:{currentCam.port} · {currentCam.poePowerWatts}
              </div>
            </div>

            {/* Top-Right AI Function Tag */}
            <div className="absolute top-2.5 right-2.5 px-2.5 py-1.5 rounded-lg bg-amber-500/20 backdrop-blur border border-amber-500/40 text-[10px] font-mono text-amber-200">
              <div className="flex items-center gap-1.5 font-bold">
                <Cpu className="w-3 h-3 text-amber-400" />
                <span>{currentCam.badge}</span>
              </div>
              <div className="text-[9px] text-neutral-400">
                Lắp đặt: Cao {currentCam.heightMeters} · Góc {currentCam.tiltAngle}
              </div>
            </div>

            {/* SPECIALIZED AI HUD OVERLAYS PER CAMERA (GROUND TRUTH SPECIFICATION) */}
            {aiOverlayActive && (
              <>
                {/* CAM 01 OVERLAY: Density Heatmap & Zone Counters */}
                {selectedCamIndex === 0 && (
                  <div className="absolute inset-0 pointer-events-none p-6 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                      <div className="p-2 rounded bg-black/75 border border-white/10 font-mono text-[10px] text-neutral-300 space-y-1">
                        <div className="text-amber-400 font-bold uppercase">MẬT ĐỘ PHÂN BỐ ĐÀN BÒ (DENSITY HEATMAP)</div>
                        <div>Khu Máng Ăn: <strong className="text-white">142 con</strong> (33.8%)</div>
                        <div>Khu Ô Đệm Nằm: <strong className="text-emerald-400">198 con</strong> (47.1%)</div>
                        <div>Lối Đi & Trạm Nước: <strong className="text-cyan-400">80 con</strong> (19.1%)</div>
                      </div>
                      <div className="px-2 py-1 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold">
                        TỔNG KIỂM ĐẾM: 420 CON
                      </div>
                    </div>
                  </div>
                )}

                {/* CAM 02 OVERLAY: 18-Keypoint Pose Estimation & Back-Arch Angle & Sprecher Score */}
                {selectedCamIndex === 1 && (
                  <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4">
                    <div className="flex justify-end">
                      <div className="p-2.5 rounded-lg bg-rose-950/85 backdrop-blur border border-rose-500/50 font-mono text-[10.5px] text-rose-200 space-y-1 text-right">
                        <div className="font-bold flex items-center justify-end gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping" />
                          <span>SPRECHER SCORE: 3.8 / 5.0 [CẢNH BÁO QUÈ]</span>
                        </div>
                        <div className="text-neutral-300">
                          Góc cong sống lưng: <strong className="text-rose-400">138° (Đau gù lưng)</strong> vs Chuẩn 162°
                        </div>
                        <div className="text-amber-300 text-[9.5px]">
                          Phát hiện bất đối xứng bước chân: Chân sau phải (HR) giảm 45% thời gian tì lực
                        </div>
                      </div>
                    </div>

                    {/* Simulated 18-Keypoint Skeleton Lines SVG */}
                    <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100">
                      {/* Spine arch line */}
                      <path d="M 30,52 Q 48,42 68,54" fill="none" stroke="#ef4444" strokeWidth="1.2" strokeDasharray="2,1" />
                      <circle cx="48" cy="42" r="1.8" fill="#ef4444" />
                      <text x="48" y="38" fill="#fca5a5" fontSize="2.8" textAnchor="middle" fontFamily="monospace">138° GÙ LƯNG</text>
                      
                      {/* Leg keypoints */}
                      <circle cx="32" cy="72" r="1.4" fill="#10b981" />
                      <circle cx="34" cy="85" r="1.4" fill="#10b981" />
                      <circle cx="65" cy="74" r="1.4" fill="#f59e0b" />
                      <circle cx="68" cy="88" r="1.8" fill="#ef4444" />
                      <text x="68" y="93" fill="#fca5a5" fontSize="2.5" textAnchor="middle" fontFamily="monospace">HR VIÊM KẼ MÓNG</text>
                    </svg>
                  </div>
                )}

                {/* CAM 03 OVERLAY: Dual-Lens Eye Temp & OCR Ear Tag */}
                {selectedCamIndex === 2 && (
                  <div className="absolute inset-0 pointer-events-none p-6">
                    {/* Crosshair Eye Thermometry */}
                    <div className="absolute top-[35%] left-[42%] transform -translate-x-1/2 -translate-y-1/2">
                      <div className="w-8 h-8 border border-rose-400 rounded-full flex items-center justify-center animate-pulse">
                        <div className="w-1.5 h-1.5 bg-rose-400 rounded-full" />
                      </div>
                      <div className="absolute left-10 top-0 px-2 py-1 rounded bg-black/85 border border-rose-400/50 text-[10px] font-mono text-rose-300 whitespace-nowrap">
                        Hốc mắt (Medial Canthus): <strong>39.8°C (SỐT NHẸ)</strong>
                      </div>
                    </div>

                    {/* Bounding Box OCR Ear Tag */}
                    <div className="absolute top-[48%] left-[55%] transform -translate-x-1/2 -translate-y-1/2">
                      <div className="w-16 h-10 border-2 border-amber-400 rounded bg-amber-400/10 flex items-center justify-center" />
                      <div className="absolute left-0 -top-6 px-2 py-0.5 rounded bg-amber-400 text-black text-[10px] font-mono font-bold whitespace-nowrap">
                        ID: TH-08421 (OCR Conf: 99.2%)
                      </div>
                    </div>
                  </div>
                )}

                {/* CAM 04 OVERLAY: 3D PointCloud 0-80cm Reach Zone */}
                {selectedCamIndex === 3 && (
                  <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between">
                    <div className="flex justify-end">
                      <div className="p-2 rounded bg-black/80 border border-purple-500/40 text-[10px] font-mono text-purple-200 space-y-1 text-right">
                        <div className="text-purple-300 font-bold">MẶT CẮT 3D POINTCLOUD MÁNG CỎ (60M)</div>
                        <div>Vùng trong tầm với (0–80cm): <strong className="text-rose-400">HỤT CỎ &lt; 38%</strong></div>
                        <div>Vùng ngoài tầm với (&gt;80cm): <strong className="text-amber-400">TỒN ĐỌNG 62%</strong></div>
                        <div className="text-emerald-400 font-bold">LỆNH: GỌI AGV VUN CỎ VÀO MÉP</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* CAM 05 OVERLAY: Lying Time & Rumination Wave */}
                {selectedCamIndex === 4 && (
                  <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between">
                    <div className="flex justify-end">
                      <div className="p-2.5 rounded-lg bg-black/85 border border-cyan-500/40 font-mono text-[10px] text-cyan-200 space-y-1 text-right">
                        <div className="font-bold text-cyan-300">THEO DÕI NẰM NGHỈ & NHAI LẠI (WELFARE INDEX)</div>
                        <div>Thời gian nằm trung bình: <strong className="text-white">4.2 giờ / ngày</strong></div>
                        <div>Tần suất cơ hàm nhai lại: <strong className="text-emerald-400">58 nhai / phút (Tốt)</strong></div>
                        <div>Tỷ lệ bò đang nằm nghỉ: <strong className="text-cyan-400">78.5%</strong></div>
                      </div>
                    </div>
                  </div>
                )}

                {/* CAM 06 OVERLAY: FLIR Radiometric Thermal Ironbow & PLC */}
                {selectedCamIndex === 5 && (
                  <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between">
                    <div className="flex justify-end">
                      <div className="p-2.5 rounded-lg bg-black/85 border border-cyan-500/40 font-mono text-[10px] text-cyan-200 space-y-1 text-right">
                        <div className="font-bold text-cyan-300">FLIR RADIOMETRIC THERMAL ARRAY</div>
                        <div>Nhiệt độ bề mặt da lưng: <strong className="text-amber-400">38.7°C</strong></div>
                        <div>Chỉ số Stress THI chuồng: <strong className="text-white">71.4 (Bình thường)</strong></div>
                        <div className="text-emerald-400 font-bold">PLC S7-1200: SẴN SÀNG CHU KỲ 3M/5M</div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Bottom Overlay Description */}
            <div className="absolute bottom-2.5 left-2.5 right-2.5 p-2 rounded-lg bg-black/85 backdrop-blur border border-white/10 text-[10.5px] font-mono text-neutral-300 flex items-center justify-between">
              <div className="truncate pr-2">
                <span className="text-amber-400 font-bold">Chức năng: </span>
                <span>{currentCam.aiFunction}</span>
              </div>
              <button
                onClick={() => onDispatchAction?.(`📸 Đã chụp snapshot bằng chứng AI từ ${currentCam.code} (${selectedBarnId})`)}
                className="px-2 py-0.5 rounded bg-white/[0.08] hover:bg-white/[0.15] text-white text-[10px] font-mono transition-colors shrink-0 cursor-pointer"
              >
                Chụp Snapshot
              </button>
            </div>
          </div>

          {/* 6 Camera Selector Strip (Under Video) */}
          <div className="p-2 bg-[#0c0e14] border-t border-white/[0.08] grid grid-cols-3 sm:grid-cols-6 gap-1.5 shrink-0">
            {cameras.map((cam, idx) => {
              const isSelected = selectedCamIndex === idx;
              return (
                <button
                  key={cam.id}
                  onClick={() => setSelectedCamIndex(idx)}
                  className={`p-2 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-amber-500/20 border-amber-400 text-white shadow-sm'
                      : 'bg-[#141721] border-white/[0.06] text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10.5px] font-mono">
                    <span className="font-bold text-white">{cam.code}</span>
                    <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                  </div>
                  <div className="text-[9.5px] truncate text-neutral-300 mt-1">
                    {cam.name.split('(')[0]}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: 60M × 24M FLOORPLAN & SUMOLAB INSTALLATION SPECS (5 COLS) */}
        <div className="col-span-12 xl:col-span-5 flex flex-col bg-[#0d1017] rounded-xl border border-white/[0.08] overflow-hidden shadow-sm">
          {/* Header */}
          <div className="p-3 border-b border-white/[0.08] bg-black/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-amber-400" />
              <div>
                <div className="text-xs font-mono font-bold text-white uppercase">
                  SƠ ĐỒ BỐ TRÍ MẶT BẰNG CHUỒNG (60M × 24M)
                </div>
                <div className="text-[10px] text-neutral-400">
                  Slide 04 · Nhấp vào điểm đặt camera để mở luồng
                </div>
              </div>
            </div>

            <span className="text-[10px] font-mono text-neutral-400 px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08]">
              TỶ LỆ 1:100
            </span>
          </div>

          <div className="flex-1 p-3 overflow-y-auto space-y-3">
            {/* Interactive SVG Floorplan of the 60m x 24m Barn */}
            <div className="p-3 rounded-xl bg-black/60 border border-white/[0.08] relative">
              <div className="text-[10px] font-mono text-neutral-400 mb-2 flex items-center justify-between">
                <span>MẶT BẰNG CHUỒNG TRẠI (60m × 24m = 1.440 m²)</span>
                <span className="text-amber-400 font-bold">6 VỊ TRÍ CAMERA TIÊU CHUẨN</span>
              </div>

              {/* SVG Barn Diagram */}
              <svg viewBox="0 0 100 45" className="w-full h-auto rounded border border-white/[0.1] bg-[#090c12]">
                {/* Barn Perimeter Outline */}
                <rect x="2" y="2" width="96" height="41" fill="none" stroke="#334155" strokeWidth="0.8" />
                
                {/* Central Feeding Bunk (Máng ăn trung tâm 60m) */}
                <rect x="4" y="19" width="92" height="7" fill="#1e293b" stroke="#475569" strokeWidth="0.5" />
                <text x="50" y="23.5" fill="#94a3b8" fontSize="2.5" textAnchor="middle" fontFamily="monospace">
                  MÁNG CỎ TRUNG TÂM (CAM 04)
                </text>

                {/* Left Side: Cubicles / Resting Bedding (Ô đệm nằm nghỉ) */}
                <rect x="4" y="4" width="40" height="13" fill="#0f172a" stroke="#334155" strokeWidth="0.5" strokeDasharray="1,1" />
                <text x="24" y="11" fill="#64748b" fontSize="2.2" textAnchor="middle" fontFamily="monospace">
                  Ô ĐỆM NẰM NGHỈ (CAM 05)
                </text>

                {/* Left Side: Cooling Zone (Giàn làm mát quạt + phun sương) */}
                <rect x="4" y="28" width="40" height="13" fill="#0c1a2e" stroke="#0284c7" strokeWidth="0.5" strokeDasharray="1,1" />
                <text x="24" y="35" fill="#38bdf8" fontSize="2.2" textAnchor="middle" fontFamily="monospace">
                  GIÀN LÀM MÁT (CAM 06)
                </text>

                {/* Right Side: Milking Exit Lane & Chute (Lối ra vắt sữa & Cổng tách đàn) */}
                <rect x="75" y="4" width="23" height="37" fill="#1a1424" stroke="#a855f7" strokeWidth="0.5" />
                <text x="86.5" y="15" fill="#c084fc" fontSize="2.2" textAnchor="middle" fontFamily="monospace">
                  LỐI RA VẮT SỮA
                </text>
                <text x="86.5" y="18" fill="#c084fc" fontSize="2.0" textAnchor="middle" fontFamily="monospace">
                  (CAM 02 DÁNG ĐI)
                </text>

                <text x="86.5" y="32" fill="#f43f5e" fontSize="2.0" textAnchor="middle" fontFamily="monospace">
                  CỔNG HẸP / CỔ CHAI
                </text>
                <text x="86.5" y="35" fill="#f43f5e" fontSize="2.0" textAnchor="middle" fontFamily="monospace">
                  (CAM 03 THÂN NHIỆT)
                </text>

                {/* Render the 6 Camera Pins on the SVG Floorplan */}
                {cameras.map((c, idx) => {
                  const isSel = selectedCamIndex === idx;
                  return (
                    <g 
                      key={c.id} 
                      onClick={() => setSelectedCamIndex(idx)} 
                      className="cursor-pointer transition-transform hover:scale-110"
                    >
                      {/* Pulse circle if selected */}
                      {isSel && (
                        <circle cx={c.pos.x} cy={c.pos.y} r="3.2" fill="none" stroke="#f59e0b" strokeWidth="0.6">
                          <animate attributeName="r" values="2;4;2" dur="2s" repeatCount="indefinite" />
                          <animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite" />
                        </circle>
                      )}
                      
                      {/* Camera icon dot */}
                      <circle 
                        cx={c.pos.x} 
                        cy={c.pos.y} 
                        r="2.2" 
                        fill={isSel ? '#f59e0b' : '#38bdf8'} 
                        stroke="#ffffff" 
                        strokeWidth="0.5" 
                      />
                      
                      {/* Camera Label */}
                      <text 
                        x={c.pos.x} 
                        y={c.pos.y - 3} 
                        fill={isSel ? '#fbbf24' : '#e2e8f0'} 
                        fontSize="2.4" 
                        fontWeight="bold" 
                        textAnchor="middle" 
                        fontFamily="monospace"
                      >
                        {c.code}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="mt-2 text-[9.5px] font-mono text-neutral-400 flex items-center justify-between">
                <span>Chiều dài: 60m · Chiều rộng: 24m</span>
                <span className="text-amber-400">Nhấp vào chấm tròn để chuyển camera</span>
              </div>
            </div>

            {/* SumoLab Official Engineering Guidelines Card (From Slide 04) */}
            <div className="p-3 rounded-xl bg-[#121620] border border-white/[0.06] space-y-2">
              <div className="text-[10.5px] font-mono text-neutral-400 uppercase tracking-wider flex items-center justify-between">
                <span>QUY CHUẨN LẮP ĐẶT HIỆN TRƯỜNG (SLIDE 04)</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  CHUẨN TH TRUE MILK
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10.5px] font-mono">
                <div className="p-2 rounded-lg bg-black/40 border border-white/[0.04]">
                  <span className="text-neutral-500 block">Độ Cao Lắp Đặt</span>
                  <strong className="text-white">3.5m – 4.2m</strong>
                  <span className="text-[9.5px] text-neutral-400 block mt-0.5">Tránh bò húc & bụi bẩn</span>
                </div>

                <div className="p-2 rounded-lg bg-black/40 border border-white/[0.04]">
                  <span className="text-neutral-500 block">Góc Nghiêng Camera</span>
                  <strong className="text-white">30° – 45°</strong>
                  <span className="text-[9.5px] text-neutral-400 block mt-0.5">Tối ưu góc nhìn tư thế AI</span>
                </div>

                <div className="p-2 rounded-lg bg-black/40 border border-white/[0.04]">
                  <span className="text-neutral-500 block">Tiêu Chuẩn Bảo Vệ</span>
                  <strong className="text-white">IP67 Chống Nước & Bụi</strong>
                  <span className="text-[9.5px] text-neutral-400 block mt-0.5">Chịu vòi xịt rửa chuồng</span>
                </div>

                <div className="p-2 rounded-lg bg-black/40 border border-white/[0.04]">
                  <span className="text-neutral-500 block">Hạ Tầng Cấp Nguồn</span>
                  <strong className="text-amber-400">100% Cáp Cat6 PoE</strong>
                  <span className="text-[9.5px] text-neutral-400 block mt-0.5">Không dùng điện 220V ngoài chuồng</span>
                </div>
              </div>
            </div>

            {/* Currently Selected Camera Spec Deep-Dive */}
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1.5 font-mono text-[11px]">
              <div className="flex items-center justify-between text-amber-300 font-bold">
                <span>{currentCam.code}: {currentCam.type}</span>
                <span>{currentCam.poePowerWatts}</span>
              </div>
              <div className="text-neutral-300 text-[10.5px]">
                <strong>Vị trí lắp: </strong> {currentCam.location}
              </div>
              <div className="text-neutral-300 text-[10.5px]">
                <strong>Phạm vi bao phủ: </strong> {currentCam.coverage}
              </div>
              <div className="text-emerald-300 text-[10.5px]">
                <strong>Mục tiêu AI: </strong> {currentCam.aiFunction}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-2.5 bg-[#0c0e14] border-t border-white/[0.08] text-[10.5px] font-mono text-neutral-400 flex items-center justify-between shrink-0">
            <span>Thiết bị: <strong>Hikvision & Orbbec Công Nghiệp</strong></span>
            <span className="text-emerald-400">Đã đồng bộ Edge GPU Server</span>
          </div>
        </div>

      </div>

    </div>
  );
}
