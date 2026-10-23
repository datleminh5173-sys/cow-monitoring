import { useState, useEffect } from 'react';
import { 
  Activity, 
  TrendingDown, 
  Truck, 
  ArrowRight, 
  CheckCircle2, 
  AlertTriangle,
  GitBranch,
  Thermometer,
  Eye,
  Sliders,
  Volume2,
  RefreshCw,
  Maximize2,
  Radio,
  FileSpreadsheet,
  Download,
  Flame,
  Wind,
  Droplets,
  HardDrive
} from 'lucide-react';
import { CowAlert, Device } from '../types';

interface OverviewViewProps {
  alerts: CowAlert[];
  devices: Device[];
  onNavigateToTab: (tab: any) => void;
  onDispatchAction?: (msg: string) => void;
}

interface BarnZone {
  id: string;
  name: string;
  type: string;
  totalCows: number;
  tempC: number;
  humidityPct: number;
  thi: number;
  fansActive: number;
  totalFans: number;
  feedBunkFillPct: number;
  status: 'normal' | 'warning' | 'critical';
  activeAlertCount: number;
  cowsAlertIds: string[];
}

export default function OverviewView({
  alerts,
  devices,
  onNavigateToTab,
  onDispatchAction
}: OverviewViewProps) {
  // Active camera selection
  const [selectedCamIndex, setSelectedCamIndex] = useState<number>(0);
  // Active barn selection
  const [selectedBarnId, setSelectedBarnId] = useState<string>('B142');
  // AI overlay mode: all | pose | depth | ocr
  const [overlayMode, setOverlayMode] = useState<'all' | 'pose' | 'depth' | 'clean'>('all');
  // Actuator simulated states
  const [gateDispatched, setGateDispatched] = useState(false);
  const [feederDispatched, setFeederDispatched] = useState(false);
  const [chillerBoosted, setChillerBoosted] = useState(false);
  const [hornActive, setHornActive] = useState(false);

  // Live Terminal Log state
  const [logs, setLogs] = useState<Array<{ time: string; tag: string; msg: string; type: 'info' | 'warn' | 'crit' }>>([
    { time: '14:44:58', tag: 'PLC_S7_1200', msg: 'Heartbeat OK · Cổng phân đàn #01 sẵn sàng nhận lệnh xung 24VDC', type: 'info' },
    { time: '14:44:50', tag: 'EDGE_AI_ORIN', msg: 'Nhận diện Bò #VN-8842 tại lối ra Rotary · Sprecher Score 3.8 (Khớp sau phải)', type: 'crit' },
    { time: '14:44:32', tag: 'AFIMILK_API', msg: 'Đồng bộ sản lượng vắt ca trưa: 18.2 Lít (-44% so với trung bình 32.5L)', type: 'warn' },
    { time: '14:44:15', tag: 'DEPTH_ORBBEC', msg: 'Máng ăn B142: Lượng cỏ tồn 38% (< 40% ngưỡng nạp). Đã gửi thông báo xe TMR', type: 'warn' },
    { time: '14:43:50', tag: 'BULK_CHILLER', msg: 'Bồn gom 15.000L duy trì 3.4°C ổn định · Cảm biến kháng sinh âm tính', type: 'info' },
  ]);

  // Simulate incoming live telemetry tick
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const timeStr = now.toTimeString().split(' ')[0];
      const mockEvents = [
        { tag: 'PLC_GATE', msg: 'Cảm biến quang học vị trí cổng gạt: Đóng hoàn toàn (0ms delay)', type: 'info' as const },
        { tag: 'AI_VISION', msg: 'Phát hiện bò #VN-7612 bước qua hành lang B089 · Điểm dáng đi 3.2', type: 'warn' as const },
        { tag: 'TMR_TRUCK', msg: 'Xe bồn TMR #01 hoàn tất trộn 12 tấn cỏ ủ chua + thức ăn tinh', type: 'info' as const },
        { tag: 'CLIMATE_THI', msg: 'Cụm chuồng B012: THI đạt 71.2 · Duy trì 8 quạt thông gió 100%', type: 'info' as const },
      ];
      const randomEvent = mockEvents[Math.floor(Math.random() * mockEvents.length)];
      setLogs(prev => [
        { time: timeStr, tag: randomEvent.tag, msg: randomEvent.msg, type: randomEvent.type },
        ...prev.slice(0, 18)
      ]);
    }, 9000);
    return () => clearInterval(interval);
  }, []);

  // 6 camera feeds for quick operator toggling
  const cameraFeeds = [
    {
      id: 'CAM-01',
      title: 'Lối Ra Rotary 80 Chỗ (Khung Xương AI)',
      streamUrl: '/media/demo_pose.mp4',
      badge: 'POSE 18-KP',
      ip: '192.168.10.41',
      fps: 30,
      bitrate: '4.2 Mbps',
      barnId: 'B142',
      alertNote: 'BÒ #VN-8842 (3.8 LAME)'
    },
    {
      id: 'CAM-02',
      title: 'Máng Cỏ Trung Tâm (Bản Đồ 3D Orbbec)',
      streamUrl: '/media/demo_depth.mp4',
      badge: 'RGB-D 3D',
      ip: '192.168.10.42',
      fps: 28,
      bitrate: '5.1 Mbps',
      barnId: 'B142',
      alertNote: 'CÒN 38% THỂ TÍCH'
    },
    {
      id: 'CAM-03',
      title: 'Cổng Quét Thẻ Tai RFID & Nhận Diện OCR',
      streamUrl: '/media/demo_eartag.mp4',
      badge: 'OCR 4K',
      ip: '192.168.10.55',
      fps: 30,
      bitrate: '6.8 Mbps',
      barnId: 'B089',
      alertNote: 'OCR CHÍNH XÁC 99.2%'
    },
    {
      id: 'CAM-04',
      title: 'Góc Chuồng Nghỉ & Giám Sát Nhai Lại',
      streamUrl: '/media/demo_behavior.mp4',
      badge: 'BEHAVIOR',
      ip: '192.168.10.60',
      fps: 30,
      bitrate: '3.8 Mbps',
      barnId: 'B012',
      alertNote: 'NHAI LẠI 485 PHÚT'
    },
    {
      id: 'CAM-05',
      title: 'Tổng Thể 4 Phân Vùng Trang Trại (4-in-1)',
      streamUrl: '/media/demo_4in1.mp4',
      badge: 'MULTI-VIEW',
      ip: '192.168.10.70',
      fps: 29,
      bitrate: '8.4 Mbps',
      barnId: 'ALL',
      alertNote: '4 LUỒNG TỔNG HỢP'
    },
    {
      id: 'CAM-06',
      title: 'Phân Đoạn Thể Trọng & Trạm Cọ Lưng',
      streamUrl: '/media/demo_seg.mp4',
      badge: 'SEGMENTATION',
      ip: '192.168.10.82',
      fps: 30,
      bitrate: '4.0 Mbps',
      barnId: 'B058',
      alertNote: 'THỂ TRẠNG BCS 3.25'
    }
  ];

  // Barn Topology Heatmap Grid Data
  const barnZones: BarnZone[] = [
    {
      id: 'B142',
      name: 'Chuồng B142 · Bò Vắt Sữa Nhóm 1',
      type: 'Bò Vắt Cao Sản',
      totalCows: 420,
      tempC: 25.8,
      humidityPct: 68,
      thi: 71.4,
      fansActive: 8,
      totalFans: 8,
      feedBunkFillPct: 38,
      status: 'critical',
      activeAlertCount: 1,
      cowsAlertIds: ['VN-8842']
    },
    {
      id: 'B089',
      name: 'Chuồng B089 · Bò Vắt Sữa Nhóm 2',
      type: 'Bò Vắt Cao Sản',
      totalCows: 415,
      tempC: 26.2,
      humidityPct: 72,
      thi: 72.8,
      fansActive: 8,
      totalFans: 8,
      feedBunkFillPct: 65,
      status: 'warning',
      activeAlertCount: 1,
      cowsAlertIds: ['VN-7612']
    },
    {
      id: 'B012',
      name: 'Chuồng B012 · Bò Khô & Chờ Đẻ',
      type: 'Bò Cạn Sữa',
      totalCows: 380,
      tempC: 25.1,
      humidityPct: 64,
      thi: 70.1,
      fansActive: 6,
      totalFans: 8,
      feedBunkFillPct: 82,
      status: 'normal',
      activeAlertCount: 0,
      cowsAlertIds: []
    },
    {
      id: 'B058',
      name: 'Chuồng B058 · Hậu Bị Sinh Sản 14-16 Tháng',
      type: 'Hậu Bị',
      totalCows: 395,
      tempC: 24.9,
      humidityPct: 62,
      thi: 69.5,
      fansActive: 6,
      totalFans: 8,
      feedBunkFillPct: 79,
      status: 'normal',
      activeAlertCount: 0,
      cowsAlertIds: []
    },
    {
      id: 'B201',
      name: 'Chuồng B201 · Bò Mới Đẻ & Kích Sữa',
      type: 'Tân Đáo',
      totalCows: 280,
      tempC: 25.4,
      humidityPct: 67,
      thi: 70.8,
      fansActive: 8,
      totalFans: 8,
      feedBunkFillPct: 44,
      status: 'warning',
      activeAlertCount: 0,
      cowsAlertIds: []
    },
    {
      id: 'T-02',
      name: 'Khu Bệnh Xá Thú Y & Cách Ly T-02',
      type: 'Điều Trị Chuyên Sâu',
      totalCows: 18,
      tempC: 24.0,
      humidityPct: 60,
      thi: 68.0,
      fansActive: 4,
      totalFans: 4,
      feedBunkFillPct: 92,
      status: 'normal',
      activeAlertCount: 0,
      cowsAlertIds: []
    }
  ];

  const currentCam = cameraFeeds[selectedCamIndex];
  const currentBarn = barnZones.find(b => b.id === selectedBarnId) || barnZones[0];

  // Actions
  const handleTriggerGate = () => {
    setGateDispatched(true);
    onDispatchAction?.('⚡ Đã gửi lệnh PLC kích hoạt Cổng Gạt Thú Y: Chuyển bò #VN-8842 sang Ô Bệnh Xá T-02!');
    setLogs(prev => [
      { time: new Date().toTimeString().split(' ')[0], tag: 'OPERATOR_DISPATCH', msg: 'Lệnh cổng gạt PLC: Đã chuyển bò #VN-8842 vào T-02 thành công', type: 'info' },
      ...prev
    ]);
  };

  const handleTriggerFeeder = () => {
    setFeederDispatched(true);
    onDispatchAction?.('🌾 Đã phát lệnh điều xe bồn TMR #01 cấp 8.5 tấn cỏ tươi vào Máng Ăn Chuồng B142!');
    setLogs(prev => [
      { time: new Date().toTimeString().split(' ')[0], tag: 'TMR_DISPATCH', msg: 'Xe bồn TMR #01 đã nhận lệnh cấp 8.5 tấn tại B142', type: 'info' },
      ...prev
    ]);
  };

  const handleTriggerChiller = () => {
    setChillerBoosted(prev => !prev);
    const state = !chillerBoosted;
    onDispatchAction?.(state ? '❄️ Đã kích hoạt chế độ siêu tốc Chiller Bồn Sữa 15.000L: Hạ nhiệt xuống 3.2°C!' : '❄️ Chế độ Chiller bồn sữa trở về bình thường (3.4°C).');
  };

  const handleTriggerHorn = () => {
    setHornActive(true);
    onDispatchAction?.('📢 Đã phát tín hiệu loa thông báo trực ban triệu tập BS Thú Y phụ trách!');
    setTimeout(() => setHornActive(false), 3000);
  };

  const handleExportReport = () => {
    onDispatchAction?.('📊 Đang xuất báo cáo ca trực TH True Milk (Excel & PDF KPI)... Đã hoàn tất và tải về!');
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#080a0f] text-[#f1f5f9] overflow-hidden select-none">
      
      {/* 1. SCADA INDUSTRIAL TOP HUD STRIP (High-Density Real-Time Status) */}
      <div className="px-5 py-2.5 bg-[#0d1017] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
              IOC BÀN ĐIỀU KHIỂN TRUNG TÂM
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              TRỰC TIẾP · 124 TRẠM ONLINE
            </span>
          </div>

          <div className="h-4 w-[1px] bg-white/[0.1] hidden md:block" />

          {/* Quick Metrics */}
          <div className="hidden lg:flex items-center gap-5 text-xs font-mono">
            <div>
              <span className="text-neutral-400">Đàn bò: </span>
              <strong className="text-white">18,450</strong> con
            </div>
            <div>
              <span className="text-neutral-400">Sữa hôm nay: </span>
              <strong className="text-emerald-400">184,250L</strong> / 190,000L <span className="text-emerald-300 font-semibold">(96.9%)</span>
            </div>
            <div>
              <span className="text-neutral-400">Tỷ lệ khập khiễng: </span>
              <strong className="text-amber-400">3.2%</strong> <span className="text-neutral-500">(Mục tiêu &lt;5%)</span>
            </div>
            <div>
              <span className="text-neutral-400">Bồn sữa: </span>
              <strong className="text-cyan-400">3.4°C</strong> · 15.000L
            </div>
          </div>
        </div>

        {/* Top Right Quick Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportReport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-neutral-300 hover:text-white text-xs font-mono transition-all cursor-pointer shadow-sm"
            title="Xuất bảng số liệu ca trực (Excel/PDF)"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>Xuất Báo Cáo Ca Trực</span>
          </button>

          <button
            onClick={() => onNavigateToTab('cows')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-xs font-bold transition-all cursor-pointer shadow-sm active:scale-95"
          >
            <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping" />
            <span>2 Ca Cần Xử Lý</span>
          </button>
        </div>
      </div>

      {/* 2. MAIN 3-COLUMN COCKPIT (Left: AI Vision Inspector | Middle: Barn Heatmap | Right: Dispatch Panel) */}
      <div className="flex-1 grid grid-cols-12 gap-3 p-3 overflow-hidden min-h-0">
        
        {/* LEFT COLUMN: LIVE AI VISION INSPECTOR (5 COLS) */}
        <div className="col-span-12 xl:col-span-5 flex flex-col bg-[#0d1017] rounded-xl border border-white/[0.08] overflow-hidden shadow-sm">
          {/* Header of Video Box */}
          <div className="p-3 border-b border-white/[0.08] flex items-center justify-between bg-black/30">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              <div className="text-xs font-mono font-bold text-white truncate max-w-[240px]">
                {currentCam.title}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30">
                {currentCam.badge}
              </span>
              <button
                onClick={() => onNavigateToTab('videowall')}
                className="p-1 rounded hover:bg-white/[0.08] text-neutral-400 hover:text-white transition-colors"
                title="Mở toàn bộ 6 màn hình"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Main Video Screen with High-Tech AI HUD */}
          <div className="relative flex-1 bg-black overflow-hidden flex items-center justify-center min-h-[220px]">
            <video
              key={currentCam.streamUrl}
              src={currentCam.streamUrl}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />

            {/* Top-Left Telemetry HUD */}
            <div className="absolute top-2.5 left-2.5 px-2.5 py-1.5 rounded-lg bg-black/80 backdrop-blur border border-white/10 text-[10px] font-mono text-neutral-300 space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span className="text-white font-bold">{currentCam.id} · RTSP LIVE</span>
              </div>
              <div className="text-neutral-400 text-[9.5px]">
                IP: {currentCam.ip} · {currentCam.fps} FPS · {currentCam.bitrate}
              </div>
            </div>

            {/* Top-Right AI Detection Tag */}
            <div className="absolute top-2.5 right-2.5 px-2.5 py-1.5 rounded-lg bg-rose-950/80 backdrop-blur border border-rose-500/40 text-[10px] font-mono text-rose-200">
              <div className="flex items-center gap-1.5 font-bold">
                <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping" />
                <span>{currentCam.alertNote}</span>
              </div>
              <div className="text-[9px] text-neutral-400">
                AI Gait Confidence: 98.4%
              </div>
            </div>

            {/* Bottom Floating Mode Switcher */}
            <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-black/85 backdrop-blur border border-white/10 text-[10px] font-mono">
              <span className="text-neutral-400 truncate">
                Đang soi: Chuồng {currentCam.barnId}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setOverlayMode('all')}
                  className={`px-2 py-0.5 rounded transition-all ${
                    overlayMode === 'all' ? 'bg-amber-500 text-black font-bold' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  AI Đầy Đủ
                </button>
                <button
                  onClick={() => setOverlayMode('clean')}
                  className={`px-2 py-0.5 rounded transition-all ${
                    overlayMode === 'clean' ? 'bg-amber-500 text-black font-bold' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Gốc
                </button>
              </div>
            </div>
          </div>

          {/* 6 Camera Selector Strip (Under Video) */}
          <div className="p-2 bg-[#0c0e14] border-t border-white/[0.08] grid grid-cols-3 gap-1.5 shrink-0">
            {cameraFeeds.map((cam, idx) => {
              const isSelected = selectedCamIndex === idx;
              return (
                <button
                  key={cam.id}
                  onClick={() => setSelectedCamIndex(idx)}
                  className={`p-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                    isSelected 
                      ? 'bg-amber-500/15 border-amber-500/50 text-white shadow-sm' 
                      : 'bg-[#141721] border-white/[0.06] text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="font-bold text-neutral-200">{cam.id}</span>
                    <span className={`text-[8.5px] px-1 rounded ${
                      isSelected ? 'bg-amber-400 text-black font-bold' : 'text-neutral-500'
                    }`}>
                      {cam.badge}
                    </span>
                  </div>
                  <div className="text-[10px] truncate text-neutral-300 mt-0.5">
                    {cam.title.split('(')[0]}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Urgent Incident Fast Dispatch Bar */}
          <div className="p-2.5 bg-[#121620] border-t border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
            <div className="text-[11px] text-neutral-300 flex items-center gap-2">
              <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono text-[10px] font-bold border border-rose-500/30">
                LỆNH NHANH
              </span>
              <span className="truncate">Gạt bò <strong>#VN-8842</strong> sang Bệnh Xá T-02</span>
            </div>

            <button
              onClick={handleTriggerGate}
              disabled={gateDispatched}
              className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer shrink-0 ${
                gateDispatched
                  ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                  : 'bg-amber-500 hover:bg-amber-400 text-black active:scale-95 shadow-md'
              }`}
            >
              {gateDispatched ? '✓ ĐÃ KÍCH HOẠT PLC' : '⚡ KÍCH HOẠT CỔNG GẠT'}
            </button>
          </div>
        </div>

        {/* MIDDLE COLUMN: FARM ZONE TOPOLOGY & BARN HEATMAP (4 COLS) */}
        <div className="col-span-12 md:col-span-6 xl:col-span-4 flex flex-col bg-[#0d1017] rounded-xl border border-white/[0.08] overflow-hidden shadow-sm">
          {/* Header */}
          <div className="p-3 border-b border-white/[0.08] flex items-center justify-between bg-black/30">
            <div>
              <div className="text-xs font-mono font-bold text-white flex items-center gap-2">
                <span>MA TRẬN VẬN HÀNH CHUỒNG TRẠI</span>
                <span className="text-[10px] text-neutral-400">({barnZones.length} Khu Vực)</span>
              </div>
              <div className="text-[10.5px] text-neutral-400">
                Nhấp vào ô chuồng để soi thông số & vi khí hậu
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[10px] font-mono">
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Ổn định
              </span>
              <span className="flex items-center gap-1 text-amber-400">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                Chú ý
              </span>
              <span className="flex items-center gap-1 text-rose-400">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                Khẩn
              </span>
            </div>
          </div>

          {/* Barn Grid Cards */}
          <div className="flex-1 p-3 overflow-y-auto space-y-2">
            {barnZones.map(barn => {
              const isSelected = selectedBarnId === barn.id;
              const isCrit = barn.status === 'critical';
              const isWarn = barn.status === 'warning';

              return (
                <div
                  key={barn.id}
                  onClick={() => setSelectedBarnId(barn.id)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer relative ${
                    isSelected 
                      ? 'border-amber-400 bg-amber-500/10 shadow-sm' 
                      : (isCrit 
                          ? 'border-rose-500/40 bg-rose-950/15 hover:border-rose-400' 
                          : (isWarn 
                              ? 'border-amber-500/30 bg-amber-500/5 hover:border-amber-400' 
                              : 'border-white/[0.07] bg-[#121620] hover:border-white/[0.15]'))
                  }`}
                >
                  {/* Top line of barn card */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${
                        isCrit ? 'bg-rose-400 animate-ping' : (isWarn ? 'bg-amber-400' : 'bg-emerald-400')
                      }`} />
                      <span className="text-xs font-mono font-bold text-white">
                        {barn.id}
                      </span>
                      <span className="text-[11px] text-neutral-300">
                        {barn.name.split('·')[1] || barn.name}
                      </span>
                    </div>

                    <span className="text-[11px] font-mono text-neutral-300">
                      <strong>{barn.totalCows}</strong> con
                    </span>
                  </div>

                  {/* Microclimate telemetry row */}
                  <div className="mt-2 grid grid-cols-4 gap-1 text-[10px] font-mono bg-black/40 p-1.5 rounded-lg border border-white/[0.04]">
                    <div>
                      <span className="text-neutral-500 block">Nhiệt ẩm</span>
                      <span className="text-neutral-200">{barn.tempC}°C · {barn.humidityPct}%</span>
                    </div>
                    <div>
                      <span className="text-neutral-500 block">Stress THI</span>
                      <span className={barn.thi > 72 ? 'text-amber-400 font-bold' : 'text-emerald-400'}>
                        {barn.thi}
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-500 block">Máng cỏ</span>
                      <span className={barn.feedBunkFillPct < 40 ? 'text-rose-400 font-bold' : 'text-cyan-400'}>
                        {barn.feedBunkFillPct}%
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-500 block">Quạt</span>
                      <span className="text-neutral-200">{barn.fansActive}/{barn.totalFans} chạy</span>
                    </div>
                  </div>

                  {/* Active alert flag if critical */}
                  {barn.activeAlertCount > 0 && (
                    <div className="mt-2 text-[10.5px] text-rose-300 flex items-center justify-between">
                      <span className="flex items-center gap-1 font-semibold">
                        <AlertTriangle className="w-3 h-3 text-rose-400" />
                        Có {barn.activeAlertCount} bò khẩn cấp ({barn.cowsAlertIds.join(', ')})
                      </span>
                      <span className="underline font-mono text-[10px]">Xem</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Selected Barn Focus Inspector Panel */}
          <div className="p-3 bg-[#0c0e14] border-t border-white/[0.08] space-y-2 shrink-0">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-neutral-400">Đang chọn:</span>
              <span className="text-amber-400 font-bold">{currentBarn.name}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigateToTab('feeding')}
                className="flex-1 py-1.5 px-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-neutral-300 text-[11px] font-medium text-center transition-colors cursor-pointer"
              >
                🌾 Máng Cỏ 3D
              </button>
              <button
                onClick={() => onNavigateToTab('cows')}
                className="flex-1 py-1.5 px-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-neutral-300 text-[11px] font-medium text-center transition-colors cursor-pointer"
              >
                🐄 Soi Đàn Bò
              </button>
              <button
                onClick={() => onNavigateToTab('milking')}
                className="flex-1 py-1.5 px-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-neutral-300 text-[11px] font-medium text-center transition-colors cursor-pointer"
              >
                🥛 Dàn Vắt
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: SCADA TELEMETRY & OPERATOR DISPATCH CONSOLE (3 COLS) */}
        <div className="col-span-12 md:col-span-6 xl:col-span-3 flex flex-col bg-[#0d1017] rounded-xl border border-white/[0.08] overflow-hidden shadow-sm">
          {/* Header */}
          <div className="p-3 border-b border-white/[0.08] bg-black/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-mono font-bold text-white uppercase">
                BÀN ĐIỀU KHIỂN TRỰC BAN
              </span>
            </div>
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
          </div>

          {/* Quick Actuators - 4 Large Tactile Industrial Pushbuttons */}
          <div className="p-3 space-y-2 border-b border-white/[0.08] bg-[#0c0e14]">
            <div className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider">
              CÔNG TẮC ĐIỀU KHIỂN NGOẠI VI
            </div>

            {/* Actuator 1: PLC Drafting Gate */}
            <button
              onClick={handleTriggerGate}
              disabled={gateDispatched}
              className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                gateDispatched
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-[#151924] hover:bg-[#1c2232] border-white/[0.08] text-white active:scale-98'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className={`p-1.5 rounded-lg ${gateDispatched ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                  <GitBranch className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold leading-tight">Cổng Phân Đàn PLC</div>
                  <div className="text-[10px] text-neutral-400">
                    {gateDispatched ? 'Đã gạt bò #VN-8842' : 'Sẵn sàng gạt sang T-02'}
                  </div>
                </div>
              </div>
              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                gateDispatched ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/[0.08] text-neutral-400'
              }`}>
                {gateDispatched ? 'ACTIVE' : 'READY'}
              </span>
            </button>

            {/* Actuator 2: TMR Auto Feed Dispatch */}
            <button
              onClick={handleTriggerFeeder}
              disabled={feederDispatched}
              className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                feederDispatched
                  ? 'bg-purple-500/15 border-purple-500/40 text-purple-300'
                  : 'bg-[#151924] hover:bg-[#1c2232] border-white/[0.08] text-white active:scale-98'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-purple-500/20 text-purple-400">
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold leading-tight">Gọi Xe Bồn TMR 12T</div>
                  <div className="text-[10px] text-neutral-400">
                    {feederDispatched ? 'Xe #01 đang cấp B142' : 'Cấp cỏ bổ sung máng hụt'}
                  </div>
                </div>
              </div>
              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                feederDispatched ? 'bg-purple-500/20 text-purple-300' : 'bg-white/[0.08] text-neutral-400'
              }`}>
                {feederDispatched ? 'DISPATCHED' : 'READY'}
              </span>
            </button>

            {/* Actuator 3: Chiller Quick Boost */}
            <button
              onClick={handleTriggerChiller}
              className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                chillerBoosted
                  ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                  : 'bg-[#151924] hover:bg-[#1c2232] border-white/[0.08] text-white active:scale-98'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400">
                  <Thermometer className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold leading-tight">Chiller Bồn Sữa 15.000L</div>
                  <div className="text-[10px] text-neutral-400">
                    {chillerBoosted ? 'Tăng tốc Chiller: 3.2°C' : 'Chạy tiêu chuẩn: 3.4°C'}
                  </div>
                </div>
              </div>
              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                chillerBoosted ? 'bg-cyan-500/20 text-cyan-300 font-bold' : 'bg-white/[0.08] text-neutral-400'
              }`}>
                {chillerBoosted ? 'BOOST' : 'STD'}
              </span>
            </button>

            {/* Actuator 4: Alert Horn to On-Duty Vet */}
            <button
              onClick={handleTriggerHorn}
              className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                hornActive
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 animate-pulse'
                  : 'bg-[#151924] hover:bg-[#1c2232] border-white/[0.08] text-white active:scale-98'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400">
                  <Volume2 className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold leading-tight">Phát Loa Bác Sĩ Thú Y</div>
                  <div className="text-[10px] text-neutral-400">
                    {hornActive ? 'Đang phát tín hiệu...' : 'Triệu tập BS. Lê Minh Tuấn'}
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.08] text-neutral-400">
                CALL
              </span>
            </button>
          </div>

          {/* Attention Checklist (Active Critical Incidents) */}
          <div className="flex-1 p-3 overflow-y-auto space-y-2">
            <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400 uppercase tracking-wider">
              <span>SỰ KIỆN CẦN GIÁM SÁT</span>
              <span className="text-rose-400 font-bold">{alerts.length} ca</span>
            </div>

            {alerts.slice(0, 2).map(a => (
              <div
                key={a.id}
                onClick={() => onNavigateToTab('cows')}
                className="p-2.5 rounded-lg bg-[#141721] border border-white/[0.06] hover:border-amber-400/40 transition-all cursor-pointer space-y-1"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white font-mono flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-400" />
                    Bò #{a.cowId}
                  </span>
                  <span className="text-[10px] font-mono text-rose-300 font-bold bg-rose-500/15 px-1.5 py-0.5 rounded border border-rose-500/30">
                    {a.metrics?.milkDropPct}% SỮA
                  </span>
                </div>
                <div className="text-[11px] text-neutral-300 line-clamp-1">
                  {a.title}
                </div>
                <div className="text-[10px] text-neutral-500 font-mono flex items-center justify-between pt-1">
                  <span>Chuồng: {a.barnId}</span>
                  <span className="text-amber-400 underline">Xử lý ngay &gt;</span>
                </div>
              </div>
            ))}
          </div>

          {/* Operator Footer Status */}
          <div className="p-2.5 bg-black/40 border-t border-white/[0.08] text-[10.5px] font-mono text-neutral-400 flex items-center justify-between shrink-0">
            <span>Phiên trực: <strong>Ca 1 (06:00 - 14:00)</strong></span>
            <span className="text-emerald-400 font-bold">PLC S7-1200 OK</span>
          </div>
        </div>
      </div>

      {/* 3. BOTTOM SCADA INDUSTRIAL TERMINAL LOG CONSOLE (Telemetry Packet Stream) */}
      <div className="h-28 bg-[#06080b] border-t border-white/[0.08] px-4 py-2 flex flex-col shrink-0 font-mono select-text">
        <div className="flex items-center justify-between pb-1 mb-1 border-b border-white/[0.06] text-[10.5px] text-neutral-400">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span className="text-white font-bold">LUỒNG NHẬT KÝ TELEMETRY THỜI GIAN THỰC (EDGE AI & SCADA BUS)</span>
          </div>
          <span className="text-[10px] text-neutral-500">Tự động đồng bộ mỗi 3 giây · WebSocket: wss://ioc-stream.thmilk.vn</span>
        </div>

        {/* Scrollable monospace terminal logs */}
        <div className="flex-1 overflow-y-auto space-y-1 text-[11px]">
          {logs.map((log, idx) => (
            <div key={idx} className="flex items-start gap-2 leading-tight">
              <span className="text-neutral-500 shrink-0">[{log.time}]</span>
              <span className={`px-1.5 rounded text-[9.5px] shrink-0 font-bold ${
                log.type === 'crit' 
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' 
                  : (log.type === 'warn' 
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' 
                      : 'bg-white/[0.06] text-neutral-400 border border-white/[0.08]')
              }`}>
                {log.tag}
              </span>
              <span className={`truncate ${
                log.type === 'crit' ? 'text-rose-200' : (log.type === 'warn' ? 'text-amber-100' : 'text-neutral-300')
              }`}>
                {log.msg}
              </span>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
