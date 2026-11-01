import { useState } from 'react';
import { 
  Camera, 
  Thermometer, 
  Activity, 
  Cpu, 
  MapPin, 
  Layers, 
  Box, 
  Milk, 
  Wheat, 
  Radio,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ShieldCheck,
  Eye
} from 'lucide-react';

interface StandardCameraViewProps {
  initialBarnId?: string;
  onDispatchAction?: (msg: string) => void;
}

export type ViewMode = '2d' | '3d';
export type ZoneFilter = 'all' | 'milking' | 'housing';

export interface CameraSpec {
  id: string;
  code: string;
  name: string;
  type: string;
  zoneId: string;
  zoneName: string;
  group: 'milking' | 'housing';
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
  cowCount: number;
  metricLabel: string;
  metricValue: string;
  metricStatus: 'normal' | 'warning' | 'alert';
  // 2D SVG coords (viewBox 0 0 1000 500)
  pos2d: { x: number; y: number; fovAngle: number; fovArc: number };
  // 3D Isometric coords (viewBox 0 0 1000 500)
  pos3d: { isoX: number; isoY: number; floorX: number; floorY: number; angle: number };
}

export default function StandardCameraView({
  initialBarnId = 'B-01',
  onDispatchAction
}: StandardCameraViewProps) {
  const [selectedBarnId, setSelectedBarnId] = useState<string>(initialBarnId);
  const [viewMode, setViewMode] = useState<ViewMode>('2d');
  const [zoneFilter, setZoneFilter] = useState<ZoneFilter>('all');
  const [selectedCamIndex, setSelectedCamIndex] = useState<number>(1); // Default to CAM 02 (Smart Gate / Pose)
  const [aiOverlayActive, setAiOverlayActive] = useState<boolean>(true);
  const [thermalViewActive, setThermalViewActive] = useState<boolean>(false);
  const [showSpotlight, setShowSpotlight] = useState<boolean>(true);

  // 8 AI Cameras mapped to TH True Milk Standards & Blueprint Fig. 3
  const cameras: CameraSpec[] = [
    {
      id: 'CAM-01',
      code: 'CAM 01',
      name: 'Trạm Robot Vắt Sữa AMS',
      type: 'Dual-Lens 4K Optical + FLIR Thermal',
      zoneId: 'B-AMS',
      zoneName: 'Phòng Robot Vắt Sữa AMS #1',
      group: 'milking',
      location: 'Cột giàn thép trạm robot vắt sữa tự động số 1',
      coverage: 'Bao quát cũi Inox DeLaval VMS & 4 bầu vú bò',
      streamUrl: '/media/demo_eartag.mp4',
      ip: '192.168.10.41',
      port: 554,
      heightMeters: '3.0m',
      tiltAngle: '45°',
      ipRating: 'IP67 Inox 304',
      poePowerWatts: '14.2W',
      aiFunction: 'Soi nhiệt FLIR 4 bầu vú (phát hiện sớm viêm vú) & OCR chip tai RFID',
      badge: 'FLIR THERMAL · AMS VIÊM VÚ',
      cowCount: 2,
      metricLabel: 'Lưu lượng sữa',
      metricValue: '2.8 L/phút · Thân nhiệt vú 38.5°C',
      metricStatus: 'normal',
      pos2d: { x: 88, y: 205, fovAngle: 90, fovArc: 65 },
      pos3d: { isoX: 220, isoY: 200, floorX: 220, floorY: 260, angle: 45 }
    },
    {
      id: 'CAM-02',
      code: 'CAM 02',
      name: 'Khu Chờ Vắt Sữa & Cổng Smart Gate',
      type: 'Quang Học 4K Tốc Độ Cao 60FPS Varifocal',
      zoneId: 'F-WAITING',
      zoneName: 'Khu Chờ & Cổng Smart Gate 3 Ngả',
      group: 'milking',
      location: 'Hành lang dẫn trước Cổng Phân Luồng Thông Minh (5)',
      coverage: 'Đoạn đường dẫn 12m, bắt trọn dáng đi ngang hông cá thể',
      streamUrl: '/media/real_model_cbvd100_ai.mp4',
      ip: '192.168.10.42',
      port: 554,
      heightMeters: '3.4m',
      tiltAngle: '30°',
      ipRating: 'IP67',
      poePowerWatts: '11.8W',
      aiFunction: 'Pose 18 khớp xương, đo độ gù lưng, tính điểm Sprecher Score 1-5 điều khiển cổng',
      badge: 'POSE 18-KP · SPRECHER SCORE',
      cowCount: 6,
      metricLabel: 'Sprecher Score',
      metricValue: '3.8 / 5.0 [Cảnh báo gù lưng] → Gạt cổng sang Bệnh Xá G',
      metricStatus: 'warning',
      pos2d: { x: 209, y: 205, fovAngle: 90, fovArc: 65 },
      pos3d: { isoX: 310, isoY: 170, floorX: 310, floorY: 230, angle: 60 }
    },
    {
      id: 'CAM-03',
      code: 'CAM 03',
      name: 'Khu Bệnh Xá & Trạm Gọt Móng',
      type: 'Quang Học 4MP Chống Ngược Sáng DarkFighter',
      zoneId: 'G-SEP',
      zoneName: 'Khu Bệnh Xá Cách Ly & Gọt Móng',
      group: 'milking',
      location: 'Ô cách ly tách đàn và bàn gọt móng thú y',
      coverage: 'Toàn bộ ô đệm rơm lưu giữ bò bệnh và trạm xử lý móng',
      streamUrl: '/media/demo_tracking.mp4',
      ip: '192.168.10.43',
      port: 554,
      heightMeters: '3.6m',
      tiltAngle: '35°',
      ipRating: 'IP67',
      poePowerWatts: '8.8W',
      aiFunction: 'Nhận diện hồ sơ đáy móng 6 vùng (loét đệm Rusterholz), theo dõi phục hồi',
      badge: 'TRACKING · BỆNH XÁ & GỌT MÓNG',
      cowCount: 3,
      metricLabel: 'Tình trạng móng',
      metricValue: 'Đã dán guốc gỗ 2.5cm · Ngâm móng 3 ngày',
      metricStatus: 'normal',
      pos2d: { x: 149, y: 415, fovAngle: 270, fovArc: 70 },
      pos3d: { isoX: 230, isoY: 330, floorX: 230, floorY: 390, angle: 310 }
    },
    {
      id: 'CAM-04',
      code: 'CAM 04',
      name: 'Máng Ăn TMR Trung Tâm (60m)',
      type: 'Camera 3D RGB-D Công Nghiệp (ToF LiDAR)',
      zoneId: 'D-FEEDLINE',
      zoneName: 'Máng Ăn TMR Trung Tâm (Driveway)',
      group: 'housing',
      location: 'Treo trên đỉnh xà gồ tim trục đường xe bồn TMR',
      coverage: 'Toàn bộ rãnh máng ăn trung tâm kéo dài suốt chuồng',
      streamUrl: '/media/demo_depth.mp4',
      ip: '192.168.10.44',
      port: 8554,
      heightMeters: '4.2m',
      tiltAngle: '90° Top-Down',
      ipRating: 'IP67',
      poePowerWatts: '13.5W',
      aiFunction: 'Đám mây điểm 3D PointCloud đo độ vơi cỏ TMR, tự động điều phối Robot AGV',
      badge: '3D POINTCLOUD · MÁNG ĂN TMR',
      cowCount: 22,
      metricLabel: 'Độ vơi cỏ TMR',
      metricValue: 'Vùng gần mép 4.2cm [Hụt cỏ] → Điều phối Robot AGV vun cỏ',
      metricStatus: 'warning',
      pos2d: { x: 700, y: 266, fovAngle: 90, fovArc: 75 },
      pos3d: { isoX: 550, isoY: 240, floorX: 550, floorY: 300, angle: 90 }
    },
    {
      id: 'CAM-05',
      code: 'CAM 05',
      name: 'Dãy Bò Đứng Ăn & Máng Nước',
      type: 'Quang Học 4MP ColorVu F1.0 + AI Đếm Đàn',
      zoneId: 'C-FEEDING',
      zoneName: 'Hành Lang Đứng Ăn & Máng Nước Uống',
      group: 'housing',
      location: 'Hành lang đứng ăn dọc khung khóa cổ Headlock',
      coverage: 'Dãy bò thò đầu ăn cỏ và trạm bồn nước uống tự động',
      streamUrl: '/media/demo_4in1.mp4',
      ip: '192.168.10.45',
      port: 554,
      heightMeters: '3.8m',
      tiltAngle: '40°',
      ipRating: 'IP67',
      poePowerWatts: '9.5W',
      aiFunction: 'Đo thời gian đứng ăn cá thể (Feeding Time), đếm tần suất uống nước tại máng (2)',
      badge: '4-IN-1 FUSION · ĐỨNG ĂN & MÁNG NƯỚC',
      cowCount: 28,
      metricLabel: 'Mật độ đứng ăn',
      metricValue: '28/33 vị trí (84%) · Áp lực phao máng nước: 2.4 bar',
      metricStatus: 'normal',
      pos2d: { x: 800, y: 174, fovAngle: 110, fovArc: 65 },
      pos3d: { isoX: 470, isoY: 170, floorX: 470, floorY: 230, angle: 120 }
    },
    {
      id: 'CAM-06',
      code: 'CAM 06',
      name: 'Dãy Ô Nằm Nghỉ & Nhai Lại',
      type: 'Quang Học Ultra Low-Light ColorVu Ban Đêm',
      zoneId: 'A-RESTING',
      zoneName: 'Dãy Ô Nằm Nghỉ (Free-stall Cubicles)',
      group: 'housing',
      location: 'Cột biên dọc 2 dãy ô đệm cát nằm nghỉ tự do',
      coverage: 'Các ô nằm cá thể (Cubicles), soi cử động nhai cơ quai hàm',
      streamUrl: '/media/demo_behavior.mp4',
      ip: '192.168.10.46',
      port: 554,
      heightMeters: '3.8m',
      tiltAngle: '35°',
      ipRating: 'IP67',
      poePowerWatts: '9.0W',
      aiFunction: 'Đo thời gian nằm nghỉ (Welfare Index 12-14h/ngày), AI đếm nhịp sóng cơ hàm nhai lại',
      badge: 'BEHAVIOR · Ô NẰM & NHAI LẠI',
      cowCount: 36,
      metricLabel: 'Chỉ số nằm nghỉ',
      metricValue: 'Tỷ lệ nằm: 88% · Nhịp nhai lại: 58 nhịp/phút [Tốt]',
      metricStatus: 'normal',
      pos2d: { x: 915, y: 101, fovAngle: 75, fovArc: 65 },
      pos3d: { isoX: 620, isoY: 150, floorX: 620, floorY: 210, angle: 60 }
    },
    {
      id: 'CAM-07',
      code: 'CAM 07',
      name: 'Trạm Chổi Cọ & Máng Cám Tinh',
      type: 'Quang Học 4MP Tốc Độ Cao AI Action Recognition',
      zoneId: 'CROSS-3-7',
      zoneName: 'Trạm Chổi Cọ Massage & Cấp Cám Tinh',
      group: 'housing',
      location: 'Lối chuyển làn Crossover giữa dãy nằm và máng cám tinh',
      coverage: 'Trạm chổi massage tự xoay (3) và máng cám tinh tự động (7)',
      streamUrl: '/media/demo_box.mp4',
      ip: '192.168.10.47',
      port: 554,
      heightMeters: '3.5m',
      tiltAngle: '35°',
      ipRating: 'IP67',
      poePowerWatts: '8.8W',
      aiFunction: 'Bắt hành vi nhảy chồm động dục (Estrus Mounting) quanh khu chổi cọ',
      badge: 'ESTRUS AI · BẮT ĐỘNG DỤC & CỌ LƯNG',
      cowCount: 9,
      metricLabel: 'Hành vi động dục',
      metricValue: 'Bò #VN-2419 nhảy 4 lần / 30p → Khuyến nghị phối giống',
      metricStatus: 'alert',
      pos2d: { x: 915, y: 174, fovAngle: 210, fovArc: 65 },
      pos3d: { isoX: 680, isoY: 260, floorX: 680, floorY: 320, angle: 220 }
    },
    {
      id: 'CAM-08',
      code: 'CAM 08',
      name: 'Toàn Cảnh Chuồng Nuôi',
      type: 'Quang Học 4K Panoramic Siêu Rộng 120° DarkFighter',
      zoneId: 'OVERVIEW',
      zoneName: 'Toàn Cảnh Chuồng Nuôi & An Toàn Đàn',
      group: 'housing',
      location: 'Đầu hồi chuồng nhìn dọc toàn bộ chiều dài mặt bằng Farm C',
      coverage: 'Toàn cảnh chuồng nuôi, mật độ đàn và lối đi phân làn',
      streamUrl: '/media/demo_seg.mp4',
      ip: '192.168.10.48',
      port: 554,
      heightMeters: '4.8m',
      tiltAngle: '35°',
      ipRating: 'IP67',
      poePowerWatts: '10.5W',
      aiFunction: 'Phân đoạn ngữ nghĩa, bản đồ nhiệt mật độ đàn, phát hiện bò kẹt rào',
      badge: 'PANORAMIC 4K · BẢN ĐỒ MẬT ĐỘ ĐÀN',
      cowCount: 124,
      metricLabel: 'Tổng cá thể',
      metricValue: '124 con trong chuồng · Lưu thông 1 chiều thông suốt',
      metricStatus: 'normal',
      pos2d: { x: 915, y: 266, fovAngle: 180, fovArc: 90 },
      pos3d: { isoX: 810, isoY: 320, floorX: 740, floorY: 350, angle: 180 }
    }
  ];

  const filteredCameras = cameras.filter(c => {
    if (zoneFilter === 'all') return true;
    return c.group === zoneFilter;
  });

  const currentCam = cameras[selectedCamIndex] || cameras[0];

  return (
    <div className="flex-1 flex flex-col h-full bg-[#05070c] text-[#f1f5f9] overflow-hidden select-none">
      
      {/* 1. TOP CONTROL BAR - TỐI GIẢN & TINH TẾ */}
      <div className="px-4 py-2 bg-[#070a12] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 shrink-0">
        
        {/* Left: Project Title */}
        <div className="flex items-center gap-3">
          <div className="h-8 px-2 py-0.5 bg-white rounded border border-white/20 flex items-center justify-center">
            <img 
              src="/assets/logos/th_milk_clean.png" 
              alt="TH True Milk" 
              className="h-6 w-auto object-contain"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xs sm:text-sm font-mono font-bold text-white uppercase tracking-wider">
                MẶT BẰNG CHUỒNG NUÔI & TRẠM VẮT SỮA
              </h1>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#005baa]/25 text-[#38bdf8] border border-[#005baa]/50 font-bold">
                8 CAMERA AI CHUẨN FIG. 3
              </span>
            </div>
            <div className="text-[10px] text-neutral-400 font-mono mt-0.5 flex items-center gap-2">
              <span>Cụm Trang Trại Nghĩa Đàn</span>
              <span className="text-neutral-600">·</span>
              <span className="text-cyan-400 font-medium">Khu Vắt Sữa (CAM 01 - 03)</span>
              <span className="text-neutral-600">·</span>
              <span className="text-emerald-400 font-medium">Khu Chuồng Nuôi (CAM 04 - 08)</span>
            </div>
          </div>
        </div>

        {/* Right: Zone Filter & View Mode Switcher */}
        <div className="flex items-center gap-2.5 text-xs font-mono">
          
          {/* Zone Filter Tabs */}
          <div className="flex items-center p-0.5 bg-black/60 rounded border border-white/[0.08]">
            <button
              onClick={() => {
                setZoneFilter('all');
                onDispatchAction?.('Hiển thị toàn bộ 8 camera');
              }}
              className={`px-2.5 py-1 rounded text-[11px] font-mono transition-all cursor-pointer ${
                zoneFilter === 'all' 
                  ? 'bg-amber-500 text-black font-bold' 
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              Tất Cả (8)
            </button>
            <button
              onClick={() => {
                setZoneFilter('milking');
                onDispatchAction?.('Lọc phân khu: Vắt Sữa & Tách Đàn');
              }}
              className={`px-2.5 py-1 rounded text-[11px] font-mono transition-all flex items-center gap-1 cursor-pointer ${
                zoneFilter === 'milking' 
                  ? 'bg-cyan-500 text-black font-bold' 
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Milk className="w-3.5 h-3.5" />
              <span>Vắt Sữa & Tách Đàn (3)</span>
            </button>
            <button
              onClick={() => {
                setZoneFilter('housing');
                onDispatchAction?.('Lọc phân khu: Chuồng Nuôi');
              }}
              className={`px-2.5 py-1 rounded text-[11px] font-mono transition-all flex items-center gap-1 cursor-pointer ${
                zoneFilter === 'housing' 
                  ? 'bg-emerald-500 text-black font-bold' 
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Wheat className="w-3.5 h-3.5" />
              <span>Chuồng Nuôi (5)</span>
            </button>
          </div>

          {/* 2D vs 3D Switcher */}
          <div className="flex items-center p-0.5 bg-black/70 rounded border border-white/[0.1]">
            <button
              onClick={() => {
                setViewMode('2d');
                onDispatchAction?.('Đã chuyển sang Chế độ 2D Mặt Bằng');
              }}
              className={`px-3 py-1 rounded text-[11px] font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === '2d' 
                  ? 'bg-amber-500 text-black shadow-sm' 
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>2D MẶT BẰNG</span>
            </button>

            <button
              onClick={() => {
                setViewMode('3d');
                onDispatchAction?.('Đã chuyển sang Chế độ 3D Isometric');
              }}
              className={`px-3 py-1 rounded text-[11px] font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === '3d' 
                  ? 'bg-[#0284c7] text-white shadow-sm' 
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D ISOMETRIC</span>
            </button>
          </div>

          {/* Barn Selector */}
          <select
            value={selectedBarnId}
            onChange={e => {
              setSelectedBarnId(e.target.value);
              onDispatchAction?.(`Chuyển sang ${e.target.value}`);
            }}
            className="px-2 py-1 bg-[#0f1422] border border-white/[0.1] rounded text-white font-bold cursor-pointer text-xs"
          >
            {['B-01', 'B-02', 'B-03', 'B-04', 'B-05', 'B-06'].map(b => (
              <option key={b} value={b}>Chuồng {b}</option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. MAIN WORKSPACE: Left Column Video + Right Column Floorplan */}
      <div className="flex-1 grid grid-cols-12 gap-3 p-3 overflow-hidden min-h-0">
        
        {/* ============================================================== */}
        {/* LEFT COLUMN: ACTIVE CAMERA VIDEO STREAM (7 COLS)               */}
        {/* ============================================================== */}
        <div className="col-span-12 xl:col-span-7 flex flex-col bg-[#070a14] rounded-lg border border-white/[0.08] overflow-hidden shadow-lg min-h-0">
          
          {/* Top Bar of Active Camera */}
          <div className="p-2.5 px-3.5 border-b border-white/[0.08] bg-black/60 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shadow-[0_0_8px_rgba(244,63,94,0.8)]" />
              <div className="font-mono text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                <span className="text-amber-400 font-extrabold">{currentCam.code}:</span>
                <span>{currentCam.name}</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/[0.06] text-neutral-300 border border-white/[0.1]">
                {currentCam.zoneId}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setAiOverlayActive(!aiOverlayActive)}
                className={`px-2.5 py-1 rounded text-[10.5px] font-mono transition-all cursor-pointer flex items-center gap-1 ${
                  aiOverlayActive 
                    ? 'bg-amber-500 text-black font-bold shadow-sm' 
                    : 'bg-white/[0.06] text-neutral-400 hover:text-white'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>{aiOverlayActive ? 'AI HUD: BẬT' : 'AI HUD: TẮT'}</span>
              </button>

              <button
                onClick={() => setThermalViewActive(!thermalViewActive)}
                className={`px-2.5 py-1 rounded text-[10.5px] font-mono transition-all cursor-pointer flex items-center gap-1 ${
                  thermalViewActive 
                    ? 'bg-rose-500 text-white font-bold shadow-sm' 
                    : 'bg-white/[0.06] text-neutral-400 hover:text-white'
                }`}
              >
                <Thermometer className="w-3.5 h-3.5" />
                <span>FLIR NHIỆT</span>
              </button>

              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
                1080P60 LIVE
              </span>
            </div>
          </div>

          {/* Clean Video Viewport */}
          <div className="relative flex-1 bg-black overflow-hidden flex items-center justify-center min-h-[300px]">
            <video
              key={currentCam.streamUrl}
              src={currentCam.streamUrl}
              autoPlay
              loop
              muted
              playsInline
              className={`w-full h-full object-cover ${thermalViewActive ? 'filter hue-rotate-180 contrast-125' : ''}`}
            />

            {/* Top Minimal Status Badges (Clean, no clutter) */}
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-black/80 backdrop-blur border border-white/10 text-[10.5px] font-mono text-neutral-300 flex items-center gap-2 z-10">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-white font-bold">{currentCam.code} · Chuồng {selectedBarnId}</span>
              <span className="text-neutral-500">│</span>
              <span className="text-amber-400">{currentCam.zoneName}</span>
            </div>

            <div className="absolute top-3 right-3 px-2.5 py-1 rounded bg-black/80 backdrop-blur border border-white/10 text-[10.5px] font-mono text-neutral-300 flex items-center gap-2 z-10">
              <span className="text-neutral-400">Treo: Cao {currentCam.heightMeters} · Góc {currentCam.tiltAngle}</span>
              <span className="text-neutral-500">│</span>
              <span className="text-emerald-400 font-bold">{currentCam.cowCount} con trong tầm quét</span>
            </div>

            {/* Single Clean AI Telemetry Glass Ribbon at Video Bottom */}
            {aiOverlayActive && (
              <div className="absolute bottom-3 left-3 right-3 z-10 pointer-events-none">
                <div className="px-3.5 py-2 rounded-lg bg-black/90 backdrop-blur border border-white/15 text-xs font-mono shadow-2xl flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      currentCam.metricStatus === 'alert' 
                        ? 'bg-rose-500 animate-ping' 
                        : currentCam.metricStatus === 'warning' 
                        ? 'bg-amber-400 animate-pulse' 
                        : 'bg-emerald-400'
                    }`} />
                    <div className="truncate">
                      <span className="text-neutral-400 font-medium mr-1.5">{currentCam.metricLabel}:</span>
                      <strong className={`${
                        currentCam.metricStatus === 'alert' 
                          ? 'text-rose-400' 
                          : currentCam.metricStatus === 'warning' 
                          ? 'text-amber-300' 
                          : 'text-emerald-300'
                      }`}>
                        {currentCam.metricValue}
                      </strong>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                      {currentCam.badge}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 8-Camera Quick Selector Bar */}
          <div className="p-2.5 bg-[#050810] border-t border-white/[0.08] grid grid-cols-4 sm:grid-cols-8 gap-1.5 shrink-0">
            {filteredCameras.map((cam) => {
              const originalIndex = cameras.findIndex(c => c.id === cam.id);
              const isSelected = selectedCamIndex === originalIndex;
              return (
                <button
                  key={cam.id}
                  onClick={() => {
                    setSelectedCamIndex(originalIndex);
                    onDispatchAction?.(`Đã chuyển luồng sang ${cam.code} (${cam.name})`);
                  }}
                  className={`p-2 rounded-md border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-amber-500/25 border-amber-400 text-white shadow-[0_0_12px_rgba(245,158,11,0.3)] ring-1 ring-amber-400/50'
                      : 'bg-[#0a0e18] border-white/[0.07] text-neutral-400 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className={`font-bold ${isSelected ? 'text-amber-300' : 'text-white'}`}>{cam.code}</span>
                    <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
                  </div>
                  <div className="text-[9.5px] truncate font-medium text-neutral-300 mt-1">
                    {cam.name}
                  </div>
                  <div className="text-[8.5px] font-mono text-neutral-500 truncate mt-0.5">
                    {cam.zoneId}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ============================================================== */}
        {/* RIGHT COLUMN: CLEAN MINIMALIST 2D & 3D INTERACTIVE FLOORPLAN   */}
        {/* ============================================================== */}
        <div className="col-span-12 xl:col-span-5 flex flex-col bg-[#070a14] rounded-lg border border-white/[0.08] overflow-hidden shadow-lg min-h-0">
          
          {/* Floorplan Header */}
          <div className="p-2.5 px-3.5 border-b border-white/[0.08] bg-black/60 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-amber-400" />
              <div>
                <div className="text-xs sm:text-sm font-mono font-bold text-white uppercase flex items-center gap-2">
                  <span>SƠ ĐỒ {viewMode.toUpperCase()} · 2 KHỐI PHÂN KHU CHÍNH</span>
                </div>
                <div className="text-[10px] text-neutral-400 font-mono">
                  Phân định rõ: Khu Vắt Sữa (Trái) ◄ │ ► Khu Chuồng Nuôi (Phải)
                </div>
              </div>
            </div>

            {/* Spotlight Toggle */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowSpotlight(!showSpotlight)}
                title="Bật/Tắt nón quét camera đang chọn"
                className={`px-2.5 py-1 rounded text-[10.5px] font-mono border transition-all cursor-pointer flex items-center gap-1.5 ${
                  showSpotlight 
                    ? 'bg-amber-500/20 border-amber-500/60 text-amber-300 font-bold' 
                    : 'bg-black/40 border-white/[0.1] text-neutral-500'
                }`}
              >
                <Radio className="w-3 h-3" />
                <span>{showSpotlight ? 'SPOTLIGHT: BẬT' : 'SPOTLIGHT: TẮT'}</span>
              </button>
            </div>
          </div>

          {/* Diagram & Diagnostics Scrollable Area */}
          <div className="flex-1 p-3 overflow-y-auto space-y-3 flex flex-col">
            
            {/* ========================================================== */}
            {/* 1. 2D MINIMALIST FLOORPLAN (CLEAN, NO OVERLAPPING TEXTS)   */}
            {/* ========================================================== */}
            {viewMode === '2d' && (
              <div className="p-2 rounded-lg bg-[#04060c] border border-white/[0.08] relative overflow-hidden flex flex-col items-center justify-center">
                
                {/* 2D Clean Floorplan SVG (viewBox 0 0 1000 500) */}
                <svg viewBox="0 0 1000 500" className="w-full h-auto rounded border border-white/[0.08] bg-[#070b16]">
                  <defs>
                    {/* Soft Radial Gradient for Active Camera Spotlight */}
                    <radialGradient id="cleanActiveSpotlight" cx="0%" cy="0%" r="100%">
                      <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.45" />
                      <stop offset="60%" stopColor="#f59e0b" stopOpacity="0.12" />
                      <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.0" />
                    </radialGradient>
                  </defs>

                  {/* Outer Barn Perimeter Wall */}
                  <rect x="16" y="16" width="968" height="468" rx="8" fill="#060913" stroke="#1e293b" strokeWidth="1.5" />

                  {/* ======================================================== */}
                  {/* ZONE 1 (LEFT): KHU VẮT SỮA & TÁCH ĐÀN (MILKING & SEP)   */}
                  {/* ======================================================== */}
                  <g>
                    {/* Zone 1 Outer Container */}
                    <rect 
                      x="24" 
                      y="24" 
                      width="250" 
                      height="452" 
                      rx="6" 
                      fill="rgba(14, 165, 233, 0.04)" 
                      stroke="#0284c7" 
                      strokeWidth="1.5" 
                      strokeOpacity="0.4" 
                    />

                    {/* Zone 1 Header Badge */}
                    <rect x="32" y="32" width="234" height="26" rx="4" fill="rgba(2, 132, 199, 0.25)" stroke="#0284c7" strokeWidth="1" />
                    <text x="149" y="49" fill="#38bdf8" fontSize="10.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                      1. KHU VẮT SỮA & TÁCH ĐÀN
                    </text>

                    {/* 1.1: Phòng Robot Vắt Sữa AMS (Khu B & 1) */}
                    <g 
                      className="cursor-pointer group"
                      onClick={() => {
                        setSelectedCamIndex(0);
                        onDispatchAction?.('Đã chọn: Phòng Robot Vắt Sữa AMS');
                      }}
                    >
                      <rect 
                        x="32" 
                        y="66" 
                        width="112" 
                        height="170" 
                        rx="6" 
                        fill={selectedCamIndex === 0 ? 'rgba(6, 182, 212, 0.25)' : 'rgba(6, 182, 212, 0.08)'} 
                        stroke="#06b6d4" 
                        strokeWidth={selectedCamIndex === 0 ? '2' : '1.2'} 
                      />
                      
                      <text x="88" y="90" fill="#67e8f9" fontSize="10" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        PHÒNG ROBOT AMS
                      </text>
                      <text x="88" y="104" fill="#94a3b8" fontSize="8.5" textAnchor="middle" fontFamily="sans-serif">
                        Trạm Vắt Tự Động #1
                      </text>

                      {/* Clean Milking Stall Graphic */}
                      <rect x="48" y="116" width="80" height="54" rx="4" fill="#082b4a" stroke="#38bdf8" strokeWidth="1" />
                      <circle cx="88" cy="143" r="12" fill="#0284c7" opacity="0.6" />
                      <path d="M 80,143 L 88,135 L 96,143" fill="none" stroke="#67e8f9" strokeWidth="2" />
                    </g>

                    {/* 1.2: Khu Chờ Vắt Sữa & Cổng Smart Gate (5) */}
                    <g 
                      className="cursor-pointer group"
                      onClick={() => {
                        setSelectedCamIndex(1);
                        onDispatchAction?.('Đã chọn: Khu Chờ & Cổng Smart Gate 3 Ngả');
                      }}
                    >
                      <rect 
                        x="152" 
                        y="66" 
                        width="114" 
                        height="170" 
                        rx="6" 
                        fill={selectedCamIndex === 1 ? 'rgba(245, 158, 11, 0.25)' : 'rgba(245, 158, 11, 0.08)'} 
                        stroke="#f59e0b" 
                        strokeWidth={selectedCamIndex === 1 ? '2' : '1.2'} 
                      />

                      <text x="209" y="90" fill="#fde68a" fontSize="10" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        KHU CHỜ & CỔNG
                      </text>
                      <text x="209" y="104" fill="#f59e0b" fontSize="8.5" textAnchor="middle" fontFamily="sans-serif">
                        Smart Gate 3 Ngả (5)
                      </text>

                      {/* Clean Gate Graphic */}
                      <rect x="168" y="116" width="82" height="54" rx="4" fill="#2d1d07" stroke="#d97706" strokeWidth="1" />
                      <circle cx="209" cy="143" r="14" fill="#b45309" stroke="#fde68a" strokeWidth="1.2" />
                      <text x="209" y="147" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        5
                      </text>
                    </g>

                    {/* 1.3: Khu Cách Ly & Bệnh Xá (G) + Trạm Gọt Móng (E) */}
                    <g 
                      className="cursor-pointer group"
                      onClick={() => {
                        setSelectedCamIndex(2);
                        onDispatchAction?.('Đã chọn: Bệnh Xá Cách Ly & Bàn Gọt Móng');
                      }}
                    >
                      <rect 
                        x="32" 
                        y="244" 
                        width="234" 
                        height="222" 
                        rx="6" 
                        fill={selectedCamIndex === 2 ? 'rgba(244, 63, 94, 0.22)' : 'rgba(244, 63, 94, 0.08)'} 
                        stroke="#f43f5e" 
                        strokeWidth={selectedCamIndex === 2 ? '2' : '1.2'} 
                      />

                      <text x="149" y="272" fill="#fda4af" fontSize="10.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        BỆNH XÁ CÁCH LY & GỌT MÓNG
                      </text>
                      <text x="149" y="288" fill="#f43f5e" fontSize="9" textAnchor="middle" fontFamily="sans-serif">
                        Ô Đệm Rơm Thú Y (G) · Bàn Xử Lý Móng (E)
                      </text>

                      {/* Medical Cross Graphic */}
                      <circle cx="149" cy="340" r="22" fill="#881337" stroke="#fda4af" strokeWidth="1.2" />
                      <path d="M 149,328 L 149,352 M 137,340 L 161,340" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
                    </g>
                  </g>

                  {/* ======================================================== */}
                  {/* ZONE 2 (RIGHT): KHU CHUỒNG NUÔI (HOUSING AREA)          */}
                  {/* ======================================================== */}
                  <g>
                    {/* Zone 2 Outer Container */}
                    <rect 
                      x="284" 
                      y="24" 
                      width="700" 
                      height="452" 
                      rx="6" 
                      fill="rgba(16, 185, 129, 0.03)" 
                      stroke="#10b981" 
                      strokeWidth="1.5" 
                      strokeOpacity="0.35" 
                    />

                    {/* Zone 2 Header Badge */}
                    <rect x="292" y="32" width="684" height="26" rx="4" fill="rgba(16, 185, 129, 0.22)" stroke="#10b981" strokeWidth="1" />
                    <text x="634" y="49" fill="#6ee7b7" fontSize="10.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                      2. KHU CHUỒNG NUÔI (HOUSING AREA)
                    </text>

                    {/* 2.1: Dãy Ô Nằm Nghỉ Bắc (Resting Cubicles North) */}
                    <g 
                      className="cursor-pointer group"
                      onClick={() => {
                        setSelectedCamIndex(5);
                        onDispatchAction?.('Đã chọn: Dãy Ô Nằm Nghỉ (Cubicles)');
                      }}
                    >
                      <rect 
                        x="292" 
                        y="66" 
                        width="684" 
                        height="70" 
                        rx="6" 
                        fill={selectedCamIndex === 5 ? 'rgba(37, 99, 235, 0.25)' : 'rgba(30, 58, 138, 0.12)'} 
                        stroke="#3b82f6" 
                        strokeWidth={selectedCamIndex === 5 ? '2' : '1'} 
                      />
                      
                      <text x="310" y="88" fill="#93c5fd" fontSize="10" fontWeight="bold" fontFamily="monospace">
                        DÃY Ô NẰM NGHỈ BẮC (CUBICLES) · ĐỆM CÁT TỰ DO
                      </text>

                      {/* Clean spaced cubicle lines */}
                      {Array.from({ length: 14 }).map((_, i) => (
                        <line key={`cubicle-n-${i}`} x1={310 + i * 40} y1="96" x2={310 + i * 40} y2="128" stroke="#1e3a8a" strokeWidth="1.2" />
                      ))}
                    </g>

                    {/* 2.2: Dãy Đứng Ăn & Máng Nước Bắc */}
                    <g 
                      className="cursor-pointer group"
                      onClick={() => {
                        setSelectedCamIndex(4);
                        onDispatchAction?.('Đã chọn: Hành Lang Đứng Ăn & Máng Nước');
                      }}
                    >
                      <rect 
                        x="292" 
                        y="144" 
                        width="684" 
                        height="60" 
                        rx="6" 
                        fill={selectedCamIndex === 4 ? 'rgba(16, 185, 129, 0.22)' : 'rgba(16, 185, 129, 0.08)'} 
                        stroke="#10b981" 
                        strokeWidth={selectedCamIndex === 4 ? '2' : '1'} 
                      />
                      
                      <text x="310" y="168" fill="#a7f3d0" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
                        DÃY ĐỨNG ĂN BẮC · HÀNG RÀO KHÓA CỔ HEADLOCK
                      </text>

                      {/* Water Trough (2) */}
                      <g transform="translate(560, 154)">
                        <rect x="0" y="0" width="85" height="22" rx="4" fill="#0284c7" stroke="#38bdf8" strokeWidth="1" />
                        <text x="42.5" y="15" fill="#ffffff" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                          (2) MÁNG NƯỚC
                        </text>
                      </g>

                      {/* Brush Station (3) */}
                      <g 
                        transform="translate(660, 154)" 
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCamIndex(6);
                          onDispatchAction?.('Đã chọn: Trạm Chổi Cọ Massage (3)');
                        }}
                      >
                        <rect x="0" y="0" width="85" height="22" rx="4" fill="#d97706" stroke="#fbbf24" strokeWidth="1" />
                        <text x="42.5" y="15" fill="#ffffff" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                          (3) CHỔI CỌ
                        </text>
                      </g>
                    </g>

                    {/* 2.3: Máng Ăn TMR Trung Tâm (Central TMR Feeding Driveway) */}
                    <g 
                      className="cursor-pointer group"
                      onClick={() => {
                        setSelectedCamIndex(3);
                        onDispatchAction?.('Đã chọn: Máng Ăn TMR Trung Tâm');
                      }}
                    >
                      <rect 
                        x="292" 
                        y="212" 
                        width="684" 
                        height="108" 
                        rx="6" 
                        fill={selectedCamIndex === 3 ? 'rgba(245, 158, 11, 0.25)' : 'rgba(245, 158, 11, 0.08)'} 
                        stroke="#f59e0b" 
                        strokeWidth={selectedCamIndex === 3 ? '2.2' : '1.5'} 
                      />

                      {/* Centerline Dash for AGV Robot Track */}
                      <line x1="300" y1="266" x2="966" y2="266" stroke="#f59e0b" strokeWidth="1.8" strokeDasharray="10,6" opacity="0.8" />

                      {/* AGV Feed Pusher Puck Icon */}
                      <g transform="translate(380, 252)">
                        <circle cx="14" cy="14" r="14" fill="#b45309" stroke="#fde68a" strokeWidth="1.5" />
                        <text x="14" y="18" fill="#ffffff" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                          AGV
                        </text>
                      </g>

                      <text x="540" y="242" fill="#fde68a" fontSize="10.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        MÁNG ĂN TMR TRUNG TÂM · ĐƯỜNG XE BỒN & ROBOT AGV (60m)
                      </text>
                      <text x="540" y="292" fill="#fcd34d" fontSize="8.5" textAnchor="middle" fontFamily="sans-serif">
                        Quét 3D PointCloud kiểm soát độ vơi cỏ tự động
                      </text>
                    </g>

                    {/* 2.4: Dãy Đứng Ăn & Máng Nước Nam */}
                    <g 
                      className="cursor-pointer group"
                      onClick={() => {
                        setSelectedCamIndex(4);
                        onDispatchAction?.('Đã chọn: Hành Lang Đứng Ăn Nam');
                      }}
                    >
                      <rect 
                        x="292" 
                        y="328" 
                        width="684" 
                        height="60" 
                        rx="6" 
                        fill={selectedCamIndex === 4 ? 'rgba(16, 185, 129, 0.22)' : 'rgba(16, 185, 129, 0.08)'} 
                        stroke="#10b981" 
                        strokeWidth={selectedCamIndex === 4 ? '2' : '1'} 
                      />

                      <text x="310" y="352" fill="#a7f3d0" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
                        DÃY ĐỨNG ĂN NAM · HÀNG RÀO KHÓA CỔ HEADLOCK
                      </text>

                      {/* Water Trough South (2) */}
                      <g transform="translate(560, 338)">
                        <rect x="0" y="0" width="85" height="22" rx="4" fill="#0284c7" stroke="#38bdf8" strokeWidth="1" />
                        <text x="42.5" y="15" fill="#ffffff" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                          (2) MÁNG NƯỚC
                        </text>
                      </g>
                    </g>

                    {/* 2.5: Dãy Ô Nằm Nghỉ Nam (Resting Cubicles South) */}
                    <g 
                      className="cursor-pointer group"
                      onClick={() => {
                        setSelectedCamIndex(5);
                        onDispatchAction?.('Đã chọn: Dãy Ô Nằm Nghỉ Nam');
                      }}
                    >
                      <rect 
                        x="292" 
                        y="396" 
                        width="684" 
                        height="70" 
                        rx="6" 
                        fill={selectedCamIndex === 5 ? 'rgba(37, 99, 235, 0.25)' : 'rgba(30, 58, 138, 0.12)'} 
                        stroke="#3b82f6" 
                        strokeWidth={selectedCamIndex === 5 ? '2' : '1'} 
                      />

                      <text x="310" y="418" fill="#93c5fd" fontSize="10" fontWeight="bold" fontFamily="monospace">
                        DÃY Ô NẰM NGHỈ NAM (CUBICLES) · ĐỆM CÁT TỰ DO
                      </text>

                      {/* Clean spaced cubicle lines */}
                      {Array.from({ length: 14 }).map((_, i) => (
                        <line key={`cubicle-s-${i}`} x1={310 + i * 40} y1="426" x2={310 + i * 40} y2="458" stroke="#1e3a8a" strokeWidth="1.2" />
                      ))}
                    </g>
                  </g>

                  {/* ======================================================== */}
                  {/* ACTIVE CAMERA SOFT SPOTLIGHT (ONLY FOR SELECTED CAMERA) */}
                  {/* ======================================================== */}
                  {showSpotlight && (
                    <g transform={`rotate(${currentCam.pos2d.fovAngle - 90}, ${currentCam.pos2d.x}, ${currentCam.pos2d.y})`}>
                      <path
                        d={`M ${currentCam.pos2d.x},${currentCam.pos2d.y} L ${currentCam.pos2d.x - 50},${currentCam.pos2d.y + 75} A ${currentCam.pos2d.fovArc} ${currentCam.pos2d.fovArc} 0 0 0 ${currentCam.pos2d.x + 50},${currentCam.pos2d.y + 75} Z`}
                        fill="url(#cleanActiveSpotlight)"
                        opacity="0.8"
                      />
                    </g>
                  )}

                  {/* ======================================================== */}
                  {/* 8 BOLD, WELL-SPACED CAMERA BADGES (CAM 01 - CAM 08)     */}
                  {/* ======================================================== */}
                  {cameras.map((cam, idx) => {
                    const isSelected = selectedCamIndex === idx;

                    return (
                      <g
                        key={`cam-2d-clean-${cam.id}`}
                        className="cursor-pointer transition-transform duration-200"
                        onClick={() => {
                          setSelectedCamIndex(idx);
                          onDispatchAction?.(`Đã chọn camera: ${cam.code} (${cam.name})`);
                        }}
                      >
                        {/* Selected Pulsing Halo */}
                        {isSelected && (
                          <circle cx={cam.pos2d.x} cy={cam.pos2d.y} r="22" fill="#f59e0b" opacity="0.35">
                            <animate attributeName="r" values="16;26;16" dur="2s" repeatCount="indefinite" />
                            <animate attributeName="opacity" values="0.45;0.1;0.45" dur="2s" repeatCount="indefinite" />
                          </circle>
                        )}

                        {/* Large Tactile Camera Badge */}
                        <rect
                          x={cam.pos2d.x - 30}
                          y={cam.pos2d.y - 13}
                          width="60"
                          height="26"
                          rx="6"
                          fill={isSelected ? '#f59e0b' : '#0b1322'}
                          stroke={isSelected ? '#ffffff' : cam.group === 'milking' ? '#06b6d4' : '#10b981'}
                          strokeWidth={isSelected ? '2' : '1.4'}
                          filter="drop-shadow(0 2px 5px rgba(0,0,0,0.8))"
                        />

                        {/* Status Dot */}
                        <circle
                          cx={cam.pos2d.x - 17}
                          cy={cam.pos2d.y}
                          r={isSelected ? 4 : 3.5}
                          fill={isSelected ? '#000000' : '#10b981'}
                        />

                        {/* Camera Code Label */}
                        <text
                          x={cam.pos2d.x + 6}
                          y={cam.pos2d.y + 4}
                          fill={isSelected ? '#000000' : '#ffffff'}
                          fontSize="10.5"
                          fontWeight="bold"
                          textAnchor="middle"
                          fontFamily="monospace"
                        >
                          {cam.code}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                {/* Subtitle Legend Indicator */}
                <div className="mt-2 text-[10px] font-mono text-neutral-400 flex items-center justify-between w-full px-2">
                  <span className="text-amber-400 font-bold flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded bg-amber-400 inline-block shadow-[0_0_8px_#f59e0b]" />
                    Màu Vàng: Đang Chọn
                  </span>
                  <span className="text-cyan-400 font-bold flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded bg-[#06b6d4] inline-block" />
                    Khu Vắt Sữa (CAM 01-03)
                  </span>
                  <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded bg-[#10b981] inline-block" />
                    Khu Chuồng Nuôi (CAM 04-08)
                  </span>
                </div>
              </div>
            )}

            {/* ========================================================== */}
            {/* 2. 3D ISOMETRIC VIEW (CLEAN, NO LASER NOISE)               */}
            {/* ========================================================== */}
            {viewMode === '3d' && (
              <div className="p-3 rounded-lg bg-[#04060c] border border-white/[0.08] relative overflow-hidden flex flex-col items-center justify-center min-h-[380px]">
                
                {/* 3D Isometric SVG (viewBox 0 0 1000 500) */}
                <svg viewBox="0 0 1000 500" className="w-full h-auto max-h-[460px]">
                  <defs>
                    <linearGradient id="cleanIsoSlabGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#151e2e" />
                      <stop offset="100%" stopColor="#080c14" />
                    </linearGradient>

                    {/* Smooth Non-Intersecting Spotlight Beam Gradient */}
                    <linearGradient id="cleanIsoSpotlight3d" x1="50%" y1="0%" x2="50%" y2="100%">
                      <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.75" />
                      <stop offset="70%" stopColor="#f59e0b" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* 1. 3D Foundation Slab */}
                  <g>
                    <polygon 
                      points="500,70 940,285 500,470 60,285" 
                      fill="url(#cleanIsoSlabGrad)" 
                      stroke="#0284c7" 
                      strokeWidth="1.8" 
                    />
                    <polygon 
                      points="60,285 500,470 500,490 60,305" 
                      fill="#0b1220" 
                      stroke="#005baa" 
                      strokeWidth="1" 
                    />
                    <polygon 
                      points="500,470 940,285 940,305 500,490" 
                      fill="#111c2e" 
                      stroke="#005baa" 
                      strokeWidth="1" 
                    />
                  </g>

                  {/* 2. ZONE 1 (3D BLOCKS): MILKING & SEPARATION */}
                  <g>
                    {/* AMS Milking Room (1) */}
                    <g 
                      className="cursor-pointer group"
                      onClick={() => {
                        setSelectedCamIndex(0);
                        onDispatchAction?.('[3D] Đã chọn: Trạm Robot Vắt Sữa AMS');
                      }}
                      transform="translate(220, 230)"
                    >
                      <polygon points="0,0 40,20 0,40 -40,20" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.5" />
                      <polygon points="-40,20 0,40 0,65 -40,45" fill="#0369a1" stroke="#38bdf8" strokeWidth="1" />
                      <polygon points="0,40 40,20 40,45 0,65" fill="#075985" stroke="#38bdf8" strokeWidth="1" />
                      <text x="0" y="25" fill="#ffffff" fontSize="9.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        (1) AMS ROBOT
                      </text>
                    </g>

                    {/* Waiting Area & Smart Gate (5) */}
                    <g 
                      className="cursor-pointer group"
                      onClick={() => {
                        setSelectedCamIndex(1);
                        onDispatchAction?.('[3D] Đã chọn: Khu Chờ & Smart Gate');
                      }}
                      transform="translate(310, 200)"
                    >
                      <polygon points="0,0 35,17 0,35 -35,17" fill="rgba(245, 158, 11, 0.35)" stroke="#f59e0b" strokeWidth="1.5" />
                      <polygon points="-35,17 0,35 0,55 -35,37" fill="#78350f" stroke="#f59e0b" strokeWidth="1" />
                      <polygon points="0,35 35,17 35,37 0,55" fill="#92400e" stroke="#f59e0b" strokeWidth="1" />
                      <text x="0" y="23" fill="#fde68a" fontSize="9" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        (5) SMART GATE
                      </text>
                    </g>

                    {/* Separation Pen (G) */}
                    <g 
                      className="cursor-pointer group"
                      onClick={() => {
                        setSelectedCamIndex(2);
                        onDispatchAction?.('[3D] Đã chọn: Bệnh Xá Cách Ly');
                      }}
                      transform="translate(230, 360)"
                    >
                      <polygon points="0,0 44,22 0,44 -44,22" fill="#881337" stroke="#f43f5e" strokeWidth="1.5" />
                      <polygon points="-44,22 0,44 0,60 -44,38" fill="#4c0519" stroke="#f43f5e" strokeWidth="1" />
                      <polygon points="0,44 44,22 44,38 0,60" fill="#3b0714" stroke="#f43f5e" strokeWidth="1" />
                      <text x="0" y="28" fill="#fecdd3" fontSize="9.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        (G) BỆNH XÁ
                      </text>
                    </g>
                  </g>

                  {/* 3. ZONE 2 (3D BLOCKS): HOUSING & FEEDING DRIVEWAY */}
                  <g>
                    {/* Central TMR Feeding Driveway */}
                    <polygon 
                      points="405,245 715,400 765,375 455,220" 
                      fill="#182234" 
                      stroke="#f59e0b" 
                      strokeWidth="1.5" 
                    />
                    <text 
                      x="585" 
                      y="310" 
                      fill="#fde68a" 
                      fontSize="9.5" 
                      fontWeight="bold" 
                      fontFamily="monospace"
                      transform="rotate(27 585 310)"
                    >
                      MÁNG CỎ TMR & AGV (60m)
                    </text>

                    {/* 3D Resting Cubicles */}
                    <g transform="translate(435, 150)" stroke="#38bdf8" strokeWidth="1.2">
                      <line x1="0" y1="0" x2="160" y2="80" />
                      <line x1="20" y1="-10" x2="180" y2="70" />
                      <text x="100" y="16" fill="#93c5fd" fontSize="9" fontWeight="bold" fontFamily="monospace" stroke="none">
                        (A) Ô NẰM NGHỈ CUBICLES
                      </text>
                    </g>

                    <g transform="translate(560, 360)" stroke="#38bdf8" strokeWidth="1.2">
                      <line x1="0" y1="0" x2="160" y2="80" />
                      <line x1="20" y1="-10" x2="180" y2="70" />
                    </g>
                  </g>

                  {/* 4. ACTIVE CAMERA 3D SMOOTH CONICAL SPOTLIGHT (NO DISTORTION) */}
                  {showSpotlight && (
                    <g>
                      {/* Triangular Conical Beam from Camera to Floor */}
                      <polygon
                        points={`${currentCam.pos3d.isoX},${currentCam.pos3d.isoY} ${currentCam.pos3d.floorX - 45},${currentCam.pos3d.floorY} ${currentCam.pos3d.floorX + 45},${currentCam.pos3d.floorY}`}
                        fill="url(#cleanIsoSpotlight3d)"
                        opacity="0.85"
                      />
                      {/* Floor Elliptical Target */}
                      <ellipse
                        cx={currentCam.pos3d.floorX}
                        cy={currentCam.pos3d.floorY}
                        rx="45"
                        ry="20"
                        fill="rgba(245, 158, 11, 0.12)"
                        stroke="#f59e0b"
                        strokeWidth="1.5"
                        strokeDasharray="4,2"
                      />
                    </g>
                  )}

                  {/* 5. 3D CAMERA PINS & BADGES */}
                  {cameras.map((cam, idx) => {
                    const isSelected = selectedCamIndex === idx;

                    return (
                      <g
                        key={`cam-3d-clean-${cam.id}`}
                        className="cursor-pointer transition-all duration-200"
                        onClick={() => {
                          setSelectedCamIndex(idx);
                          onDispatchAction?.(`[3D] Đã chọn camera: ${cam.code}`);
                        }}
                      >
                        {/* Vertical Mounting Pin */}
                        <line 
                          x1={cam.pos3d.isoX} 
                          y1={cam.pos3d.isoY} 
                          x2={cam.pos3d.isoX} 
                          y2={cam.pos3d.isoY - 14} 
                          stroke={isSelected ? '#f59e0b' : '#94a3b8'} 
                          strokeWidth="1.5" 
                        />

                        {/* Camera Sphere */}
                        <circle
                          cx={cam.pos3d.isoX}
                          cy={cam.pos3d.isoY}
                          r={isSelected ? 6 : 4.5}
                          fill={isSelected ? '#f59e0b' : '#38bdf8'}
                          stroke="#ffffff"
                          strokeWidth="1.5"
                          filter={isSelected ? 'drop-shadow(0 0 8px rgba(245,158,11,0.9))' : 'none'}
                        />

                        {/* Floating Code Tag */}
                        <g transform={`translate(${cam.pos3d.isoX}, ${cam.pos3d.isoY - 22})`}>
                          <rect
                            x="-22"
                            y="-10"
                            width="44"
                            height="16"
                            rx="4"
                            fill={isSelected ? '#f59e0b' : '#0b1322'}
                            stroke={isSelected ? '#ffffff' : '#475569'}
                            strokeWidth={isSelected ? '1.5' : '1'}
                          />
                          <text
                            x="0"
                            y="2"
                            fill={isSelected ? '#000000' : '#ffffff'}
                            fontSize="9"
                            fontWeight="bold"
                            textAnchor="middle"
                            fontFamily="monospace"
                          >
                            {cam.code}
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </svg>

                <div className="mt-2 text-[10px] font-mono text-neutral-400 text-center">
                  Nhấp trực tiếp vào mã hiệu Camera để đổi góc nhìn thời gian thực
                </div>
              </div>
            )}

            {/* 3. SELECTED CAMERA CONCISE SPEC & AI INTELLIGENCE CARD */}
            <div className="p-3.5 rounded-lg bg-[#080d18] border border-white/[0.08] space-y-2.5 shrink-0 shadow-md">
              <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]" />
                  <span className="font-mono text-xs sm:text-sm font-bold text-white">
                    {currentCam.code} — {currentCam.name}
                  </span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                  {currentCam.badge}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10.5px] font-mono">
                <div className="p-2 rounded bg-black/40 border border-white/[0.04]">
                  <span className="text-neutral-500 block text-[9.5px]">Phân Khu:</span>
                  <span className="text-white font-bold">{currentCam.zoneName}</span>
                </div>
                <div className="p-2 rounded bg-black/40 border border-white/[0.04]">
                  <span className="text-neutral-500 block text-[9.5px]">Đàn Bò Trong Khung Hình:</span>
                  <span className="text-emerald-400 font-bold">{currentCam.cowCount} cá thể</span>
                </div>
                <div className="p-2 rounded bg-black/40 border border-white/[0.04]">
                  <span className="text-neutral-500 block text-[9.5px]">Cảm Biến & Ống Kính:</span>
                  <span className="text-cyan-300 font-bold truncate block">{currentCam.type}</span>
                </div>
                <div className="p-2 rounded bg-black/40 border border-white/[0.04]">
                  <span className="text-neutral-500 block text-[9.5px]">Tiêu Chuẩn Lắp Đặt:</span>
                  <span className="text-white font-bold">Cao {currentCam.heightMeters} · Góc {currentCam.tiltAngle}</span>
                </div>
              </div>

              <div className="p-2.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10.5px] font-mono text-neutral-200 leading-relaxed">
                <strong className="text-amber-400">Nhiệm vụ AI cốt lõi: </strong>
                {currentCam.aiFunction}
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
