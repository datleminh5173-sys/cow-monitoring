import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  Video, 
  Activity, 
  CheckCircle2, 
  Eye, 
  Grid, 
  Thermometer, 
  X, 
  ArrowUpRight, 
  ShieldCheck, 
  RotateCcw, 
  Radio,
  FileText,
  Clock
} from 'lucide-react';
import { CowAlert, Device } from '../types';

interface OverviewViewProps {
  alerts: CowAlert[];
  devices: Device[];
  onNavigateToTab: (tab: any) => void;
  onDispatchAction?: (msg: string) => void;
}

interface BarnMeta {
  id: string;
  name: string;
  category: 'housing' | 'milking' | 'special';
  shortCode: string;
  cowCount: number;
  cameraCount: number;
  status: 'normal' | 'alert';
}

const BARN_CATALOG: BarnMeta[] = [
  { id: 'B142', name: 'Chuồng Nuôi 01 (Bò Vắt Nhóm 1)', category: 'housing', shortCode: 'Chuồng 01', cowCount: 420, cameraCount: 24, status: 'alert' },
  { id: 'B089', name: 'Chuồng Nuôi 02 (Bò Vắt Nhóm 2)', category: 'housing', shortCode: 'Chuồng 02', cowCount: 415, cameraCount: 24, status: 'alert' },
  { id: 'B012', name: 'Chuồng Nuôi 03 (Cạn Sữa & Đẻ)', category: 'housing', shortCode: 'Chuồng 03', cowCount: 380, cameraCount: 24, status: 'alert' },
  { id: 'B058', name: 'Chuồng Nuôi 04 (Hậu Bị Sinh Sản)', category: 'housing', shortCode: 'Chuồng 04', cowCount: 395, cameraCount: 24, status: 'normal' },
  { id: 'B201', name: 'Chuồng Nuôi 05 (Bò Mới Đẻ)', category: 'housing', shortCode: 'Chuồng 05', cowCount: 212, cameraCount: 24, status: 'normal' },
  { id: 'ROTARY', name: 'Trung Tâm Vắt Sữa Mâm Xoay 72 Chỗ', category: 'milking', shortCode: 'Mâm xoay 72', cowCount: 450, cameraCount: 6, status: 'normal' },
  { id: 'T-02', name: 'Khu Cách Ly Thú Y & Gọt Móng T-02', category: 'special', shortCode: 'Cách ly T-02', cowCount: 18, cameraCount: 2, status: 'alert' },
];

interface HealthAlertItem {
  id: string;
  cowId: string;
  rfidTag: string;
  barnId: string;
  barnName: string;
  camId: string;
  camName: string;
  timestamp: string;
  type: 'lameness' | 'behavior' | 'feeding' | 'estrus';
  title: string;
  description: string;
  scoreLabel: string;
  streamUrl: string;
  posterUrl: string;
  status: 'pending' | 'resolved';
  resolvedAt?: string;
  details: {
    gaitScore?: number;
    spineArch?: string;
    inactivityHours?: number;
    ruminationMinutes?: number;
    affectedLimb?: string;
    bodyTemp?: number;
    ocrConfidence?: string;
    speedMps?: string;
    suggestedAction?: string;
    spatialCoords?: string;
  };
}

const INITIAL_HEALTH_ALERTS: HealthAlertItem[] = [
  {
    id: 'ALT-8842',
    cowId: 'VN-8842',
    rfidTag: '982-000412',
    barnId: 'B142',
    barnName: 'Chuồng 01 (Vắt sữa A)',
    camId: 'CAM 05',
    camName: 'Hành lang vắt sữa hướng Tây',
    timestamp: '08:42:15',
    type: 'lameness',
    title: 'Khập khiễng độ 4 · Nghi ngờ tổn thương móng chi sau phải',
    description: 'Sống lưng cong gù 152° khi di chuyển trên sàn bê tông. Chi sau bên phải nhấc giật né trọng tải.',
    scoreLabel: 'Sprecher 3.8 / 5.0',
    streamUrl: '/media/demo_pose.mp4',
    posterUrl: '/media/demo_pose_cow.jpg',
    status: 'pending',
    details: {
      gaitScore: 3.8,
      spineArch: 'Lưng cong 152° (Chuẩn: 175°)',
      affectedLimb: 'Chân Sau Phải (RR)',
      bodyTemp: 38.6,
      ruminationMinutes: 410,
      ocrConfidence: '99.4%',
      speedMps: '0.62 m/s (-48%)',
      suggestedAction: 'Cố định tại cũi ép KVK Box. Gọt tỉa móng cân bằng mặt tiếp xúc, dán guốc gỗ chân lành giảm tải.',
      spatialCoords: 'Tọa độ: X: 142.4m · Y: 16.8m'
    }
  },
  {
    id: 'ALT-7612',
    cowId: 'VN-7612',
    rfidTag: '982-000185',
    barnId: 'B089',
    barnName: 'Chuồng 02 (Vắt sữa B)',
    camId: 'CAM 02',
    camName: 'Cửa ra khu vắt sữa mâm xoay',
    timestamp: '07:15:30',
    type: 'lameness',
    title: 'Khập khiễng nhẹ · Bàn chân trước trái (FL)',
    description: 'Bước chân ngắn không đều, nhịp bước chậm hơn tốc độ đàn 35%.',
    scoreLabel: 'Sprecher 3.2 / 5.0',
    streamUrl: '/media/demo_pose.mp4',
    posterUrl: '/media/demo_pose_cow.jpg',
    status: 'pending',
    details: {
      gaitScore: 3.2,
      spineArch: 'Lưng hơi cong 164°',
      affectedLimb: 'Bàn chân trước trái (FL)',
      bodyTemp: 38.7,
      ruminationMinutes: 440,
      ocrConfidence: '98.8%',
      speedMps: '0.85 m/s (-25%)',
      suggestedAction: 'Đưa vào danh sách kiểm tra định kỳ ca chiều, vệ sinh hố ngâm chân.',
      spatialCoords: 'Tọa độ: X: 88.2m · Y: 14.1m'
    }
  },
  {
    id: 'ALT-2311',
    cowId: 'VN-2311',
    rfidTag: '982-000994',
    barnId: 'B012',
    barnName: 'Chuồng 03 (Hậu bị)',
    camId: 'CAM X-01',
    camName: 'Hành lang trung tâm chuồng 03',
    timestamp: '08:10:45',
    type: 'behavior',
    title: 'Thân nhiệt tăng cao đột ngột · Lượng ăn giảm 65%',
    description: 'Camera nhiệt ghi nhận nhiệt độ bề mặt vùng trán đạt 39.9°C (ngưỡng bình thường 38.5°C).',
    scoreLabel: 'Sốt 39.9°C',
    streamUrl: '/media/demo_pose.mp4',
    posterUrl: '/media/demo_pose_cow.jpg',
    status: 'pending',
    details: {
      bodyTemp: 39.9,
      inactivityHours: 5.2,
      ruminationMinutes: 180,
      ocrConfidence: '99.1%',
      suggestedAction: 'Cách ly ô riêng kiểm tra vú viêm cấp hoặc nhiễm trùng đường hô hấp.',
      spatialCoords: 'Tọa độ: X: 34.0m · Y: 12.5m'
    }
  },
  {
    id: 'ALT-5519',
    cowId: 'VN-5519',
    rfidTag: '982-001204',
    barnId: 'B142',
    barnName: 'Chuồng 01 (Vắt sữa A)',
    camId: 'CAM 07',
    camName: 'Hàng rào máng ăn TMR dãy Bắc',
    timestamp: '06:50:20',
    type: 'feeding',
    title: 'Bỏ ăn máng TMR · Thời gian tiếp cận < 45 phút/ngày',
    description: 'Thị giác phân tích máng cỏ ghi nhận chỉ số tiếp cận máng giảm 70% so với trung bình 3 ngày trước.',
    scoreLabel: 'Tiếp cận máng 42 phút',
    streamUrl: '/media/demo_pose.mp4',
    posterUrl: '/media/demo_pose_cow.jpg',
    status: 'pending',
    details: {
      bodyTemp: 38.8,
      inactivityHours: 6.8,
      ruminationMinutes: 210,
      ocrConfidence: '97.9%',
      suggestedAction: 'Bác sĩ thú y trực ban kiểm tra dịch dạ cỏ và kiểm tra hàm răng.',
      spatialCoords: 'Tọa độ: X: 110.5m · Y: 5.2m'
    }
  },
  {
    id: 'ALT-1240',
    cowId: 'VN-1240',
    rfidTag: '982-000774',
    barnId: 'B142',
    barnName: 'Chuồng 01 (Vắt sữa A)',
    camId: 'CAM 09',
    camName: 'Khu vực chổi cọ massage tự động',
    timestamp: '08:35:10',
    type: 'estrus',
    title: 'Động dục cao điểm · Hành vi nhảy đè chu kỳ 8 lần/2h',
    description: 'Tăng mức độ vận động +180% so với ngày thường, phản xạ đứng yên khi cá thể khác nhảy đè.',
    scoreLabel: 'Cửa sổ phối tối ưu',
    streamUrl: '/media/demo_pose.mp4',
    posterUrl: '/media/demo_pose_cow.jpg',
    status: 'pending',
    details: {
      bodyTemp: 39.1,
      inactivityHours: 1.1,
      ruminationMinutes: 320,
      ocrConfidence: '99.5%',
      suggestedAction: 'Báo Kỹ thuật viên phối giống nhân tạo tiến hành gieo tinh trong khung giờ 14:00 - 18:00.',
      spatialCoords: 'Tọa độ: X: 64.2m · Y: 22.0m'
    }
  }
];

interface CameraFeedMeta {
  id: string;
  title: string;
  streamUrl: string;
  posterUrl: string;
  resolution: string;
  fps: string;
  latency: string;
  aiBadge: string;
}

const CAMERA_FEEDS: CameraFeedMeta[] = [
  { id: 'CAM 05', title: 'Hành lang di chuyển Chuồng 01 (Cụm A)', streamUrl: '/media/demo_pose.mp4', posterUrl: '/media/demo_pose_cow.jpg', resolution: '2688×1520', fps: '30.0 FPS', latency: '24ms', aiBadge: 'YOLOv8-Pose' },
  { id: 'CAM X-01', title: 'Hành lang trung tâm Chuồng 03', streamUrl: '/media/demo_pose.mp4', posterUrl: '/media/demo_pose_cow.jpg', resolution: '2688×1520', fps: '30.0 FPS', latency: '28ms', aiBadge: 'Thermal Vision' },
  { id: 'CAM 07', title: 'Máng ăn TMR Dãy Bắc Chuồng 01', streamUrl: '/media/demo_pose.mp4', posterUrl: '/media/demo_pose_cow.jpg', resolution: '1920×1080', fps: '30.0 FPS', latency: '21ms', aiBadge: 'Bunk Monitor' },
  { id: 'CAM 02', title: 'Cửa ra khu vắt sữa Mâm xoay', streamUrl: '/media/demo_pose.mp4', posterUrl: '/media/demo_pose_cow.jpg', resolution: '2688×1520', fps: '30.0 FPS', latency: '26ms', aiBadge: 'Gait Analyzer' },
  { id: 'CAM 09', title: 'Khu vực chổi cọ massage tự động', streamUrl: '/media/demo_pose.mp4', posterUrl: '/media/demo_pose_cow.jpg', resolution: '1920×1080', fps: '30.0 FPS', latency: '19ms', aiBadge: 'Estrus Tracker' },
  { id: 'CAM V-06', title: 'Khu vực cách ly y tế T-02', streamUrl: '/media/demo_pose.mp4', posterUrl: '/media/demo_pose_cow.jpg', resolution: '1920×1080', fps: '30.0 FPS', latency: '22ms', aiBadge: 'Treatment Area' }
];

export default function OverviewView({ alerts: _alerts, devices: _devices, onNavigateToTab, onDispatchAction }: OverviewViewProps) {
  const [healthAlerts, setHealthAlerts] = useState<HealthAlertItem[]>(INITIAL_HEALTH_ALERTS);
  const [selectedBarnId, setSelectedBarnId] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'lameness' | 'behavior' | 'feeding' | 'estrus'>('all');
  const [selectedAlertId, setSelectedAlertId] = useState<string>('ALT-8842');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCamId, setSelectedCamId] = useState<string>('CAM 05');
  const [showSkeleton, setShowSkeleton] = useState<boolean>(true);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [showThermal, setShowThermal] = useState<boolean>(false);
  const [activeConsoleTab, setActiveConsoleTab] = useState<'dossier' | 'event_bus'>('dossier');

  const [eventLogs, setEventLogs] = useState<Array<{ id: string; time: string; camId: string; model: string; cowId: string; text: string; level: 'info' | 'warn' | 'crit' }>>([
    { id: 'EV-101', time: '08:42:15', camId: 'CAM 05', model: 'YOLOv8-Pose', cowId: '#VN-8842', text: 'Phát hiện sống lưng cong gù 152° (Sprecher 3.8/5.0). Chi sau phải (RR) chịu tải bất đối xứng.', level: 'crit' },
    { id: 'EV-102', time: '08:35:10', camId: 'CAM 09', model: 'Vision-Behavior', cowId: '#VN-1240', text: 'Nhận diện chu kỳ nhảy đè lần 8 trong 2h. Kích hoạt thông báo cửa sổ phối giống.', level: 'warn' },
    { id: 'EV-103', time: '08:10:45', camId: 'CAM X-01', model: 'Thermal-IR', cowId: '#VN-2311', text: 'Nhiệt độ vùng trán vượt ngưỡng 39.9°C. Cảnh báo sốt cấp tính.', level: 'crit' },
    { id: 'EV-104', time: '07:15:30', camId: 'CAM 02', model: 'YOLOv8-Pose', cowId: '#VN-7612', text: 'Khập khiễng nhẹ bàn chân trước trái (FL), Sprecher 3.2.', level: 'warn' },
    { id: 'EV-105', time: '06:50:20', camId: 'CAM 07', model: 'Bunk-Volume', cowId: '#VN-5519', text: 'Lượng thức ăn TMR tiêu thụ giảm 70%, thời gian tiếp cận máng < 45 phút.', level: 'warn' }
  ]);

  // External sync
  useEffect(() => {
    const handleSelectCameraEvent = (e: any) => {
      if (e.detail?.cowId) {
        const found = healthAlerts.find(a => a.cowId.includes(e.detail.cowId) || e.detail.cowId.includes(a.cowId));
        if (found) {
          setSelectedAlertId(found.id);
          setSelectedCamId(found.camId);
        }
      }
    };
    window.addEventListener('cow_select_camera', handleSelectCameraEvent);
    return () => window.removeEventListener('cow_select_camera', handleSelectCameraEvent);
  }, [healthAlerts]);

  // Quick KPI metrics calculation
  const pendingCount = useMemo(() => healthAlerts.filter(a => a.status === 'pending').length, [healthAlerts]);
  const lamenessCount = useMemo(() => healthAlerts.filter(a => a.type === 'lameness' && a.status === 'pending').length, [healthAlerts]);
  const estrusCount = useMemo(() => healthAlerts.filter(a => a.type === 'estrus' && a.status === 'pending').length, [healthAlerts]);
  const behaviorCount = useMemo(() => healthAlerts.filter(a => (a.type === 'behavior' || a.type === 'feeding') && a.status === 'pending').length, [healthAlerts]);

  // Per-barn pending alert counter map
  const barnAlertCounts = useMemo(() => {
    const map: Record<string, number> = {};
    healthAlerts.forEach(a => {
      if (a.status === 'pending') {
        map[a.barnId] = (map[a.barnId] || 0) + 1;
      }
    });
    return map;
  }, [healthAlerts]);

  // Filtered alerts for Clinical Queue
  const filteredAlerts = useMemo(() => {
    return healthAlerts.filter(item => {
      if (selectedBarnId !== 'ALL' && item.barnId !== selectedBarnId) return false;
      if (selectedCategory !== 'all') {
        if (selectedCategory === 'behavior') {
          if (item.type !== 'behavior' && item.type !== 'feeding') return false;
        } else if (item.type !== selectedCategory) {
          return false;
        }
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesCow = item.cowId.toLowerCase().includes(q) || item.rfidTag.toLowerCase().includes(q);
        const matchesBarn = item.barnId.toLowerCase().includes(q) || item.barnName.toLowerCase().includes(q);
        const matchesTitle = item.title.toLowerCase().includes(q);
        if (!matchesCow && !matchesBarn && !matchesTitle) return false;
      }
      return true;
    });
  }, [healthAlerts, selectedBarnId, selectedCategory, searchQuery]);

  const currentAlert = useMemo(() => {
    return healthAlerts.find(a => a.id === selectedAlertId) || healthAlerts[0];
  }, [healthAlerts, selectedAlertId]);

  const currentCamera = useMemo(() => {
    return CAMERA_FEEDS.find(c => c.id === selectedCamId) || CAMERA_FEEDS[0];
  }, [selectedCamId]);

  // Actions
  const handleResolveAlert = (alertId: string, cowId: string) => {
    const now = new Date().toTimeString().split(' ')[0];
    setHealthAlerts(prev => prev.map(a => {
      if (a.id === alertId) {
        return {
          ...a,
          status: 'resolved',
          resolvedAt: now
        };
      }
      return a;
    }));
    setEventLogs(prev => [
      {
        id: `EV-${Date.now()}`,
        time: now,
        camId: currentCamera.id,
        model: 'Khám Lâm Sàng',
        cowId: `#${cowId}`,
        text: `Bác sĩ thú y trực ban đã xác nhận can thiệp tại chuồng lúc ${now}.`,
        level: 'info'
      },
      ...prev
    ]);
    onDispatchAction?.(`Đã xác nhận kiểm tra Bò #${cowId} tại chuồng lúc ${now}`);
  };

  const handleReopenAlert = (alertId: string, cowId: string) => {
    setHealthAlerts(prev => prev.map(a => {
      if (a.id === alertId) {
        return {
          ...a,
          status: 'pending',
          resolvedAt: undefined
        };
      }
      return a;
    }));
    onDispatchAction?.(`Đã mở lại theo dõi Bò #${cowId}`);
  };

  const handleSelectAlert = (item: HealthAlertItem) => {
    setSelectedAlertId(item.id);
    setSelectedCamId(item.camId);
  };

  const handleSelectCamera = (camId: string) => {
    setSelectedCamId(camId);
    const related = healthAlerts.find(a => a.camId === camId);
    if (related) {
      setSelectedAlertId(related.id);
    }
  };

  const handleSelectCategory = (cat: 'all' | 'lameness' | 'behavior' | 'feeding' | 'estrus') => {
    setSelectedCategory(cat);
    if (cat !== 'all') {
      const matching = healthAlerts.find(a => {
        if (cat === 'behavior') return a.type === 'behavior' || a.type === 'feeding';
        return a.type === cat;
      });
      if (matching) {
        setSelectedAlertId(matching.id);
        setSelectedCamId(matching.camId);
      }
    }
  };

  const handleSelectBarn = (barnId: string) => {
    setSelectedBarnId(barnId);
    if (barnId !== 'ALL') {
      const matching = healthAlerts.find(a => a.barnId === barnId);
      if (matching) {
        setSelectedAlertId(matching.id);
        setSelectedCamId(matching.camId);
      }
    }
  };

  const handleJumpToHousingBarn = () => {
    onNavigateToTab('housing_barn');
    window.dispatchEvent(new CustomEvent('cow_select_camera', {
      detail: {
        camId: currentAlert.camId,
        cowId: currentAlert.cowId,
        barnType: currentAlert.barnId === 'ROTARY' ? 'milking' : 'housing'
      }
    }));
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0a0a] text-neutral-200 overflow-y-auto select-none font-sans px-4 py-3 lg:px-5 lg:py-3.5 gap-2.5 selection:bg-neutral-800 selection:text-white relative">
      
      {/* ========================================================================= */}
      {/* EXECUTIVE HEADER: MONOCHROME WITH SEMANTIC STATUS                         */}
      {/* ========================================================================= */}
      <div className="flex items-center justify-between pb-1 shrink-0">
        <div className="flex items-baseline gap-3">
          <h1 className="text-xl font-bold tracking-tight text-white font-sans flex items-center gap-2">
            <Activity className="w-5 h-5 text-white" />
            <span>Tổng Quan Điều Hành Giám Sát Đàn Bò</span>
          </h1>
          <span className="hidden md:inline-block text-xs text-neutral-400 font-mono">
            Hệ Thống Giám Sát Thị Giác AI · Trang Trại Bò Sữa
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono text-neutral-300">
          <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#161616] border border-[#2c2c2c] text-neutral-200">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-400 font-semibold">TRỰC TIẾP 30 FPS</span>
          </span>
          <span className="hidden sm:inline-block text-neutral-400">24 Kênh Camera</span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5.A. EXECUTIVE KPI BAR (MONOCHROME WITH SEMANTIC DATA COLORING)            */}
      {/* ========================================================================= */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-2.5 shrink-0">
        
        {/* Card 1: Total Herd */}
        <div 
          onClick={() => handleSelectCategory('all')}
          className={`p-2.5 rounded-xl bg-[#141414] border transition cursor-pointer flex flex-col justify-between ${
            selectedCategory === 'all' 
              ? 'bg-[#1c1c1c] border-white/50 shadow-sm' 
              : 'border-[#242424] hover:border-[#383838]'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span className="font-semibold text-neutral-200">Tổng Đàn Quản Lý</span>
            <span className="px-2 py-0.5 rounded-md bg-[#142318] border border-emerald-500/30 text-emerald-400 font-semibold font-mono text-xs tabular-nums">
              99.2% Chuẩn
            </span>
          </div>
          <div className="my-1 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-white tabular-nums">
              1,840 <span className="text-xs font-normal text-neutral-400 font-mono">cá thể</span>
            </div>
            <span className="text-xs text-rose-400 font-mono font-semibold tabular-nums">
              {pendingCount} ca cần xử lý
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-neutral-400 font-mono pt-1 border-t border-[#242424]">
            <span>24 Camera AI</span>
            <span>7 Phân vùng chuồng</span>
          </div>
        </div>

        {/* Card 2: Gait Diagnosis (Sprecher - High Danger / Red) */}
        <div 
          onClick={() => handleSelectCategory('lameness')}
          className={`p-2.5 rounded-xl bg-[#141414] border transition cursor-pointer flex flex-col justify-between ${
            selectedCategory === 'lameness' 
              ? 'bg-[#1c1c1c] border-rose-500/40 shadow-sm' 
              : 'border-[#242424] hover:border-[#383838]'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span className="font-semibold text-neutral-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>Khảo Sát Dáng Đi</span>
            </span>
            <span className="text-rose-400 font-mono font-semibold text-xs">Sprecher ≥ 3.0</span>
          </div>
          <div className="my-1 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-rose-400 tabular-nums">
              {lamenessCount} <span className="text-xs font-normal text-neutral-400 font-mono">ca đau móng</span>
            </div>
            <span className="text-xs text-neutral-300 font-medium">Cũi ép KVK Box</span>
          </div>
          <div className="flex items-center justify-between text-xs text-neutral-400 font-mono pt-1 border-t border-[#242424]">
            <span>Theo dõi sàn bê tông</span>
            <span>Ưu tiên gọt móng</span>
          </div>
        </div>

        {/* Card 3: TMR Feed Bunk & Temp (Warning / Amber) */}
        <div 
          onClick={() => handleSelectCategory('behavior')}
          className={`p-2.5 rounded-xl bg-[#141414] border transition cursor-pointer flex flex-col justify-between ${
            selectedCategory === 'behavior' 
              ? 'bg-[#1c1c1c] border-amber-500/40 shadow-sm' 
              : 'border-[#242424] hover:border-[#383838]'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span className="font-semibold text-neutral-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>Dinh Dưỡng & Thân Nhiệt</span>
            </span>
            <span className="text-amber-400 font-mono font-semibold text-xs">Giám sát máng</span>
          </div>
          <div className="my-1 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-amber-400 tabular-nums">
              {behaviorCount} <span className="text-xs font-normal text-neutral-400 font-mono">ca bất thường</span>
            </div>
            <span className="text-xs text-amber-300 font-medium">1 sốt · 1 giảm ăn</span>
          </div>
          <div className="flex items-center justify-between text-xs text-neutral-400 font-mono pt-1 border-t border-[#242424]">
            <span>Camera thân nhiệt</span>
            <span>Cảnh báo sớm máng cỏ</span>
          </div>
        </div>

        {/* Card 4: Estrus Crossover (Breeding Window / Amber-Gold) */}
        <div 
          onClick={() => handleSelectCategory('estrus')}
          className={`p-2.5 rounded-xl bg-[#141414] border transition cursor-pointer flex flex-col justify-between ${
            selectedCategory === 'estrus' 
              ? 'bg-[#1c1c1c] border-amber-400/40 shadow-sm' 
              : 'border-[#242424] hover:border-[#383838]'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span className="font-semibold text-neutral-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-300" />
              <span>Chu Kỳ Động Dục</span>
            </span>
            <span className="px-1.5 py-0.2 rounded bg-[#261f10] text-amber-300 font-mono text-xs border border-amber-500/30">
              Khung giờ vàng
            </span>
          </div>
          <div className="my-1 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-amber-300 tabular-nums">
              {estrusCount} <span className="text-xs font-normal text-neutral-400 font-mono">ca nhảy đè</span>
            </div>
            <span className="text-xs text-amber-300 font-medium">+180% Vận động</span>
          </div>
          <div className="flex items-center justify-between text-xs text-neutral-400 font-mono pt-1 border-t border-[#242424]">
            <span>Chổi cọ massage</span>
            <span>Thông báo phối giống</span>
          </div>
        </div>

      </section>

      {/* ========================================================================= */}
      {/* 5.B. BARN SELECTOR MATRIX (MONOCHROME PILLS)                              */}
      {/* ========================================================================= */}
      <section className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#141414] border border-[#242424] shrink-0">
        
        {/* Left: Barn Segmented Filter Pills */}
        <div className="flex items-center gap-1 overflow-x-auto text-xs font-medium py-0.5 scrollbar-none flex-nowrap">
          <button
            onClick={() => handleSelectBarn('ALL')}
            className={`px-3 py-1 rounded-md transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border ${
              selectedBarnId === 'ALL'
                ? 'bg-white text-black border-white font-semibold shadow-sm'
                : 'text-neutral-300 hover:text-white bg-[#1c1c1c] border-[#2b2b2b] hover:bg-[#252525]'
            }`}
          >
            <span>Tất cả phân vùng (1,840)</span>
            {pendingCount > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-xs font-semibold font-mono tabular-nums ${
                selectedBarnId === 'ALL' ? 'bg-[#261214] text-rose-400 border border-rose-500/40' : 'bg-[#261214] text-rose-400 border border-rose-500/40'
              }`}>
                {pendingCount}
              </span>
            )}
          </button>

          {BARN_CATALOG.map((barn) => {
            const isSelected = selectedBarnId === barn.id;
            const count = barnAlertCounts[barn.id] || 0;
            return (
              <button
                key={barn.id}
                onClick={() => handleSelectBarn(barn.id)}
                className={`px-3 py-1 rounded-md transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border ${
                  isSelected
                    ? 'bg-white text-black border-white font-semibold shadow-sm'
                    : 'text-neutral-300 hover:text-white bg-[#1c1c1c] border-[#2b2b2b] hover:bg-[#252525]'
                }`}
              >
                <span>{barn.shortCode}</span>
                {count > 0 ? (
                  <span className="px-1.5 py-0.2 rounded-full text-xs font-semibold font-mono tabular-nums bg-[#261214] text-rose-400 border border-rose-500/40">
                    {count}
                  </span>
                ) : (
                  <span className={`text-xs font-mono ${isSelected ? 'text-neutral-700' : 'text-neutral-400'}`}>
                    ({barn.cowCount})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Right: Quick Action: Open 2D Barn Layout */}
        <button
          onClick={handleJumpToHousingBarn}
          className="px-3 py-1 rounded-md bg-[#1c1c1c] hover:bg-[#262626] border border-[#303030] text-white text-xs font-medium transition flex items-center gap-1.5 cursor-pointer shadow-sm ml-auto"
          title="Chuyển đến sơ đồ camera chuồng nuôi"
        >
          <Video className="w-3.5 h-3.5 text-white" />
          <span>Sơ Đồ Chuồng Nuôi (166m)</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400" />
        </button>

      </section>

      {/* ========================================================================= */}
      {/* 5.C & 5.D. MAIN WORKSPACE: CLINICAL QUEUE (40%) + RTSP & DOSSIER (60%)    */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch flex-1 min-h-0">
        
        {/* ======================================================================= */}
        {/* 5.C. CLINICAL QUEUE (LEFT COLUMN - 40% / 5 COLS)                        */}
        {/* ======================================================================= */}
        <section className="lg:col-span-5 flex flex-col rounded-xl bg-[#141414] border border-[#242424] p-3 gap-2 overflow-hidden">
          
          {/* Header & Sub-category Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between pb-1.5 border-b border-[#242424] gap-1.5">
            <div className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-white" />
              <span className="font-semibold text-white text-xs">Hàng Đợi Ca Bệnh ({filteredAlerts.length})</span>
            </div>

            {/* Category Filter Pills (Monochrome) */}
            <div className="flex items-center gap-1 text-xs font-medium">
              {[
                { id: 'all', label: 'Tất cả' },
                { id: 'lameness', label: 'Đau móng' },
                { id: 'behavior', label: 'Ăn & Sốt' },
                { id: 'estrus', label: 'Động dục' }
              ].map(cat => (
                <button
                  key={cat.id}
                  onClick={() => handleSelectCategory(cat.id as any)}
                  className={`px-2.5 py-0.5 rounded-md transition cursor-pointer text-xs border ${
                    selectedCategory === cat.id
                      ? 'bg-white text-black border-white font-semibold'
                      : 'bg-[#1c1c1c] text-neutral-400 border-transparent hover:text-white hover:bg-[#252525]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Search Ear Tag Input */}
          <div className="relative w-full">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-neutral-400" />
            <input
              type="text"
              placeholder="Tra cứu thẻ tai hoặc vị trí (VD: 8842, 7612)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#0e0e0e] border border-[#2a2a2a] rounded-md pl-8 pr-7 py-1 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-neutral-400 transition"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-2 top-2 text-neutral-400 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Alert Cards with Monochrome Accents */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 scrollbar-thin min-h-[220px]">
            {filteredAlerts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-3 text-center rounded-lg bg-[#0e0e0e] border border-[#222222] gap-1">
                <ShieldCheck className="w-5 h-5 text-white" />
                <div className="text-xs font-semibold text-white">Không có ca cảnh báo trong phân vùng này</div>
                <div className="text-xs text-neutral-400 font-mono">100% cá thể an toàn · Đạt tiêu chuẩn</div>
                <button
                  onClick={() => { setSelectedBarnId('ALL'); setSelectedCategory('all'); setSearchQuery(''); }}
                  className="mt-1 text-xs text-white hover:underline font-mono cursor-pointer"
                >
                  Xem tất cả phân vùng &gt;
                </button>
              </div>
            ) : (
              filteredAlerts.map(item => {
                const isSelected = selectedAlertId === item.id;
                const isResolved = item.status === 'resolved';

                const isSevere = item.type === 'lameness' || (item.details.bodyTemp !== undefined && item.details.bodyTemp >= 39.5);
                const stripeBorder = isSevere
                  ? 'border-l-[3px] border-l-rose-500'
                  : item.type === 'estrus'
                    ? 'border-l-[3px] border-l-amber-300'
                    : 'border-l-[3px] border-l-amber-400';

                const scoreColor = isSevere
                  ? 'text-rose-400'
                  : item.type === 'estrus'
                    ? 'text-amber-300'
                    : 'text-amber-400';

                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelectAlert(item)}
                    className={`p-2.5 rounded-lg border text-left transition cursor-pointer flex flex-col gap-1.5 ${stripeBorder} ${
                      isSelected
                        ? 'bg-[#222222] border-[#444444] shadow-sm text-white'
                        : (isResolved
                            ? 'bg-[#101010] border-[#1f1f1f] text-neutral-500 opacity-60'
                            : 'bg-[#181818] hover:bg-[#1f1f1f] border-[#292929] text-neutral-200')
                    }`}
                  >
                    {/* Top Row: Cow ID, RFID, Barn, Time */}
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold font-mono text-white text-sm tabular-nums">#{item.cowId}</span>
                        <span className="text-neutral-400 font-mono text-xs tabular-nums">RFID: {item.rfidTag}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs font-mono text-neutral-400 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-neutral-500" />
                        <span>{item.timestamp}</span>
                      </div>
                    </div>

                    {/* Middle Row: Pathology Title */}
                    <div className="text-xs font-medium text-neutral-200 line-clamp-2 leading-snug">
                      {item.title}
                    </div>

                    {/* Bottom Row: Score Label, Barn location, Resolution Pill */}
                    <div className="flex items-center justify-between pt-1 border-t border-[#242424] text-xs">
                      <span className="text-xs text-neutral-400 truncate max-w-[170px]">
                        {item.barnName}
                      </span>

                      <div className="flex items-center gap-2">
                        <span className={`font-mono font-semibold text-xs tabular-nums ${scoreColor}`}>
                          {item.scoreLabel}
                        </span>

                        <span className={`px-2 py-0.5 rounded text-xs font-mono border ${
                          isResolved
                            ? 'bg-[#142318] text-emerald-400 border-emerald-500/30'
                            : 'bg-[#241314] text-rose-400 border-rose-500/30 font-medium'
                        }`}>
                          {isResolved ? 'Đã khám' : 'Cần xử lý'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

        </section>

        {/* ======================================================================= */}
        {/* 5.D. RTSP VIDEO & CLINICAL DOSSIER (RIGHT COLUMN - 60% / 7 COLS)        */}
        {/* ======================================================================= */}
        <section className="lg:col-span-7 flex flex-col gap-2.5">
          
          {/* ===================================================================== */}
          {/* 16:9 RTSP LIVE VIDEO PLAYER WITH MATTE OSD OVERLAY                    */}
          {/* ===================================================================== */}
          <div className="flex flex-col rounded-xl bg-[#141414] border border-[#242424] overflow-hidden shrink-0">
            
            {/* Camera Header Bar */}
            <div className="px-3.5 py-2 border-b border-[#242424] flex items-center justify-between gap-2.5 bg-[#101010]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-semibold text-white font-mono text-xs">{currentCamera.id}</span>
                <span className="text-neutral-600">·</span>
                <span className="text-neutral-300 text-xs truncate max-w-[280px]">{currentCamera.title}</span>
              </div>

              {/* RTSP Live Telemetry Pill */}
              <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                <span className="px-2 py-0.5 rounded-md bg-[#162118] text-emerald-400 border border-emerald-500/30 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>RTSP TRỰC TIẾP</span>
                </span>
                <span className="text-neutral-400 hidden sm:inline">{currentCamera.resolution}</span>
              </div>
            </div>

            {/* 16:9 RTSP Stream Canvas */}
            <div className="relative w-full h-[220px] lg:h-[240px] bg-black overflow-hidden flex items-center justify-center select-none">
              
              <video
                key={currentCamera.streamUrl}
                src={currentCamera.streamUrl}
                poster={currentCamera.posterUrl}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
              />

              {/* Floating Stream Badge */}
              <div className="absolute top-2.5 left-2.5 bg-black/85 px-2.5 py-1 rounded-md border border-[#333333] text-xs text-white flex items-center gap-1.5 shadow-md">
                <span className="font-mono font-semibold text-white">{currentCamera.aiBadge}</span>
                <span className="text-neutral-600">·</span>
                <span className="font-mono text-neutral-300 tabular-nums">{currentCamera.latency}</span>
                <span className="text-neutral-600">·</span>
                <span className="font-mono text-emerald-400 tabular-nums">{currentCamera.fps}</span>
              </div>

              {/* AI Skeleton Keypoint Overlays */}
              {showSkeleton && (
                <div className="absolute inset-0 pointer-events-none">
                  {currentCamera.id === 'CAM 05' || currentAlert.type === 'lameness' ? (
                    /* YOLOv8-Pose Gait Analysis */
                    <div className="absolute top-[8%] left-4 right-4 sm:right-auto sm:left-[22%] sm:w-[275px] h-[175px] pointer-events-none">
                      <div className="absolute -top-6 left-0 bg-black/90 border border-white/30 text-white text-xs font-medium px-2.5 py-0.5 rounded-md flex items-center gap-2 whitespace-nowrap shadow-md">
                        <span className="font-semibold font-mono text-white">#{currentAlert.cowId}</span>
                        <span className="text-neutral-400 font-mono tabular-nums">{currentAlert.details.ocrConfidence || '99.4%'}</span>
                        <span className="text-rose-400 font-semibold pl-1.5 border-l border-neutral-700 font-mono tabular-nums">
                          {currentAlert.scoreLabel}
                        </span>
                      </div>

                      <svg className="w-full h-full overflow-visible" viewBox="0 0 320 210">
                        <rect x="0" y="0" width="320" height="210" rx="12" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="5 3" fill="rgba(255,255,255,0.05)" />
                        <path d="M 45 75 Q 155 38 265 70" fill="none" stroke="#ffffff" strokeDasharray="4,3" strokeWidth="2.2" />
                        <circle cx="45" cy="75" fill="#ffffff" r="4" />
                        <circle cx="100" cy="58" fill="#ffffff" r="4" />
                        <circle cx="155" cy="48" fill="#ffffff" r="5" />
                        <circle cx="210" cy="58" fill="#ffffff" r="4" />
                        <circle cx="265" cy="70" fill="#ffffff" r="4" />

                        <line stroke="#aaaaaa" strokeWidth="2" x1="68" x2="62" y1="75" y2="165" />
                        <circle cx="62" cy="165" fill="#ffffff" r="3.5" />
                        <line stroke="#aaaaaa" strokeWidth="2" x1="90" x2="95" y1="75" y2="168" />
                        <circle cx="95" cy="168" fill="#ffffff" r="3.5" />
                        <line stroke="#aaaaaa" strokeWidth="2" x1="230" x2="225" y1="70" y2="170" />
                        <circle cx="225" cy="170" fill="#ffffff" r="3.5" />

                        {/* Affected Right Rear Limb - Red Indicator */}
                        <line stroke="#ef4444" strokeWidth="2.5" x1="250" x2="258" y1="70" y2="168" />
                        <circle cx="258" cy="168" fill="#ef4444" r="5.5" stroke="#ffffff" strokeWidth="1.5" />
                      </svg>

                      {/* Spine curvature annotation pill */}
                      <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 bg-black/90 text-white text-xs px-2.5 py-0.5 rounded-md border border-[#383838] font-mono tabular-nums whitespace-nowrap shadow-sm">
                        Lưng cong 152° (Chuẩn: 175°)
                      </div>
                    </div>
                  ) : currentAlert.type === 'estrus' ? (
                    /* Estrus Crossover Bounding Box */
                    <div className="absolute top-[10%] left-6 right-6 sm:left-[20%] sm:w-[280px] h-[170px] pointer-events-none">
                      <div className="absolute -top-6 left-0 bg-black/90 border border-amber-500/40 text-white text-xs font-medium px-2.5 py-0.5 rounded-md flex items-center gap-2 whitespace-nowrap shadow-md">
                        <span className="font-semibold font-mono text-white">#{currentAlert.cowId}</span>
                        <span className="text-amber-300 font-semibold pl-1.5 border-l border-neutral-700">
                          Động dục chu kỳ 8 lần/2h
                        </span>
                      </div>
                      <div className="w-full h-full border-2 border-dashed border-amber-300/60 rounded-xl bg-amber-400/5" />
                      <div className="absolute bottom-1.5 right-1.5 bg-black/90 text-amber-300 text-xs px-2 py-0.5 rounded-md border border-amber-500/40 font-mono tabular-nums">
                        Vận động: +180%
                      </div>
                    </div>
                  ) : (
                    /* Fever / Feeding Anomaly Bounding Box */
                    <div className="absolute top-[10%] left-6 right-6 sm:left-[20%] sm:w-[280px] h-[170px] pointer-events-none">
                      <div className="absolute -top-6 left-0 bg-black/90 border border-rose-500/40 text-white text-xs font-medium px-2.5 py-0.5 rounded-md flex items-center gap-2 whitespace-nowrap shadow-md">
                        <span className="font-semibold font-mono text-white">#{currentAlert.cowId}</span>
                        <span className="text-rose-400 font-semibold pl-1.5 border-l border-neutral-700">
                          {currentAlert.details.bodyTemp ? `Thân nhiệt: ${currentAlert.details.bodyTemp}°C` : 'Bỏ ăn máng TMR'}
                        </span>
                      </div>
                      <div className="w-full h-full border-2 border-dashed border-rose-500/40 rounded-xl bg-rose-500/5" />
                    </div>
                  )}
                </div>
              )}

              {/* Optional Thermal Vision Overlay (Grayscale contrast) */}
              {showThermal && (
                <div className="absolute inset-0 bg-white/10 pointer-events-none mix-blend-screen flex items-end p-2.5">
                  <div className="bg-black/90 px-2.5 py-1 rounded-md border border-[#383838] text-white text-xs font-mono">
                    Thân nhiệt bề mặt: {currentAlert.details.bodyTemp || 38.6}°C
                  </div>
                </div>
              )}

              {/* Optional Photogrammetry Grid Overlay */}
              {showGrid && (
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
              )}

              {/* Bottom Right Zoom OSD */}
              <div className="absolute bottom-2.5 right-2.5 bg-black/85 backdrop-blur-sm px-2.5 py-1 rounded-md border border-[#383838] text-xs text-white flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                <span>Zoom 1.0x</span>
                <span className="text-neutral-500">·</span>
                <span>Cân chỉnh quang học</span>
              </div>
            </div>

            {/* Controls Bar & Camera Selectors (Monochrome Buttons) */}
            <div className="px-3 py-1.5 bg-[#101010] border-t border-[#242424] flex flex-wrap items-center justify-between gap-2 text-xs">
              
              {/* Feature Toggles */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setShowSkeleton(prev => !prev)}
                  className={`px-3 py-1 rounded-md border font-medium flex items-center gap-1.5 cursor-pointer transition ${
                    showSkeleton
                      ? 'bg-white text-black border-white shadow-sm font-semibold'
                      : 'bg-[#1c1c1c] border-[#2b2b2b] text-neutral-300 hover:text-white hover:bg-[#252525]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Khung xương AI</span>
                </button>

                <button
                  onClick={() => setShowGrid(prev => !prev)}
                  className={`px-3 py-1 rounded-md border font-medium flex items-center gap-1.5 cursor-pointer transition ${
                    showGrid
                      ? 'bg-white text-black border-white shadow-sm font-semibold'
                      : 'bg-[#1c1c1c] border-[#2b2b2b] text-neutral-300 hover:text-white hover:bg-[#252525]'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  <span>Lưới trắc lượng</span>
                </button>

                <button
                  onClick={() => setShowThermal(prev => !prev)}
                  className={`px-3 py-1 rounded-md border font-medium flex items-center gap-1.5 cursor-pointer transition ${
                    showThermal
                      ? 'bg-white text-black border-white shadow-sm font-semibold'
                      : 'bg-[#1c1c1c] border-[#2b2b2b] text-neutral-300 hover:text-white hover:bg-[#252525]'
                  }`}
                >
                  <Thermometer className="w-3.5 h-3.5" />
                  <span>Nhiệt hồng ngoại</span>
                </button>
              </div>

              {/* Camera Angle Selector Pills (Monochrome) */}
              <div className="flex items-center gap-1 bg-[#161616] p-0.5 rounded-md border border-[#262626] text-xs font-mono overflow-x-auto max-w-full">
                {CAMERA_FEEDS.map((cam) => (
                  <button
                    key={cam.id}
                    onClick={() => handleSelectCamera(cam.id)}
                    className={`px-2.5 py-0.5 rounded transition cursor-pointer whitespace-nowrap ${
                      selectedCamId === cam.id
                        ? 'bg-white text-black font-semibold shadow-sm'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {cam.id}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* ===================================================================== */}
          {/* CLINICAL EXAMINATION CONSOLE WITH 2 TABS                              */}
          {/* ===================================================================== */}
          <div className="flex flex-col rounded-xl bg-[#141414] border border-[#242424] p-3 gap-2.5 flex-1 min-h-[220px]">
            
            {/* 2 Tabs Header: Individual Clinical Dossier vs AI Event Bus */}
            <div className="flex items-center justify-between pb-1.5 border-b border-[#242424]">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveConsoleTab('dossier')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer border ${
                    activeConsoleTab === 'dossier'
                      ? 'bg-white text-black border-white font-bold'
                      : 'bg-[#1c1c1c] text-neutral-400 border-[#2b2b2b] hover:text-white hover:bg-[#252525]'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Hồ Sơ Chuyên Khoa Lâm Sàng</span>
                </button>

                <button
                  onClick={() => setActiveConsoleTab('event_bus')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer border ${
                    activeConsoleTab === 'event_bus'
                      ? 'bg-white text-black border-white font-bold'
                      : 'bg-[#1c1c1c] text-neutral-400 border-[#2b2b2b] hover:text-white hover:bg-[#252525]'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>Nhật Ký Sự Kiện AI (Live)</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-pulse ml-0.5" />
                </button>
              </div>

              <div className="text-xs text-neutral-400 font-mono hidden sm:inline">
                {currentAlert.details.spatialCoords}
              </div>
            </div>

            {/* TAB 1: INDIVIDUAL CLINICAL DOSSIER */}
            {activeConsoleTab === 'dossier' && (
              <div className="flex flex-col justify-between gap-2.5 flex-1">
                
                {/* Cow Title & Tag Spotlight */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl font-bold font-mono tracking-tight text-white tabular-nums">
                      #{currentAlert.cowId}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#222222] border border-[#333333] text-neutral-200 text-xs font-medium">
                      HF Thuần chủng
                    </span>
                    <span className="text-xs text-neutral-400 font-mono tabular-nums">
                      RFID: {currentAlert.rfidTag}
                    </span>
                    <span className="text-neutral-600">·</span>
                    <span className="text-xs text-neutral-400 truncate">
                      {currentAlert.barnName}
                    </span>
                  </div>

                  <span className={`px-2.5 py-0.5 rounded text-xs font-semibold font-mono border ${
                    currentAlert.status === 'resolved'
                      ? 'bg-[#142318] text-emerald-400 border-emerald-500/30'
                      : 'bg-[#241314] text-rose-400 border-rose-500/30 font-bold'
                  }`}>
                    {currentAlert.status === 'resolved' ? 'Đã xử lý tại chuồng' : 'Cần can thiệp y tế'}
                  </span>
                </div>

                {/* 4 Diagnostic Metric Tiles (Monochrome with Selective Semantic Text) */}
                <div className="grid grid-cols-4 gap-1.5">
                  
                  {/* Tile 1: Gait Sprecher Score (Critical / Red) */}
                  <div className="p-2.5 rounded-lg bg-[#181818] border border-[#242424] flex flex-col justify-between">
                    <span className="text-xs text-neutral-400 font-medium">Điểm Sprecher</span>
                    <div className="my-0.5 flex items-baseline gap-1">
                      <span className="text-xl font-bold font-mono text-rose-400 tabular-nums">
                        {currentAlert.details.gaitScore || 3.8}
                      </span>
                      <span className="text-xs text-neutral-400 font-mono">/5.0</span>
                    </div>
                    <span className="text-xs text-rose-300 font-medium truncate">Cấp độ 4: Khập khiễng</span>
                  </div>

                  {/* Tile 2: Affected Limb (Critical / Red) */}
                  <div className="p-2.5 rounded-lg bg-[#181818] border border-[#242424] flex flex-col justify-between">
                    <span className="text-xs text-neutral-400 font-medium">Chi tổn thương</span>
                    <div className="my-0.5">
                      <span className="text-xs font-semibold text-white leading-tight block truncate">
                        {currentAlert.details.affectedLimb?.split('·')[0] || 'Chân Sau Phải (RR)'}
                      </span>
                    </div>
                    <span className="text-xs text-rose-400 font-mono font-bold tabular-nums">Chịu lực: -58%</span>
                  </div>

                  {/* Tile 3: Thermal & Rumination (Safe / Normal / Green) */}
                  <div className="p-2.5 rounded-lg bg-[#181818] border border-[#242424] flex flex-col justify-between">
                    <span className="text-xs text-neutral-400 font-medium">Thân nhiệt & Nhai lại</span>
                    <div className="my-0.5 flex items-baseline gap-1">
                      <span className="text-base font-bold font-mono text-white tabular-nums">
                        {currentAlert.details.bodyTemp ? `${currentAlert.details.bodyTemp}°C` : '38.6°C'}
                      </span>
                      <span className="text-xs text-emerald-400 font-medium">Bình thường</span>
                    </div>
                    <span className="text-xs text-neutral-400 font-mono tabular-nums truncate">
                      Nhai lại: {currentAlert.details.ruminationMinutes || 410}p
                    </span>
                  </div>

                  {/* Tile 4: OCR Confidence & Velocity */}
                  <div className="p-2.5 rounded-lg bg-[#181818] border border-[#242424] flex flex-col justify-between">
                    <span className="text-xs text-neutral-400 font-medium">Độ tin cậy OCR</span>
                    <div className="my-0.5">
                      <span className="text-base font-bold font-mono text-emerald-400 tabular-nums">
                        {currentAlert.details.ocrConfidence || '99.4%'}
                      </span>
                    </div>
                    <span className="text-xs text-neutral-400 font-mono tabular-nums truncate">
                      Tốc độ: {currentAlert.details.speedMps || '0.62 m/s'}
                    </span>
                  </div>

                </div>

                {/* Veterinary Recommendation Box */}
                <div className="p-2.5 rounded-lg bg-[#181818] border border-[#242424] text-xs text-neutral-200 leading-relaxed space-y-0.5">
                  <div className="font-semibold text-emerald-400 flex items-center gap-1.5 text-xs">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Khuyến nghị phác đồ thú y:</span>
                  </div>
                  <p className="line-clamp-2 text-neutral-300 text-xs">
                    {currentAlert.details.suggestedAction}
                  </p>
                </div>

                {/* Direct Action Buttons (Monochrome: White Primary, Dark Gray Secondary) */}
                <div className="flex items-center justify-between pt-0.5 gap-2">
                  <button
                    onClick={() => onDispatchAction?.(`Đã tạo phiếu điều chuyển cá thể #${currentAlert.cowId} đến cũi ép KVK Box!`)}
                    className="px-3.5 py-1.5 rounded-md bg-[#1c1c1c] hover:bg-[#252525] border border-[#333333] text-white text-xs font-medium transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <span>Chỉ định cũi KVK Box</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400" />
                  </button>

                  {currentAlert.status === 'pending' ? (
                    <button
                      onClick={() => handleResolveAlert(currentAlert.id, currentAlert.cowId)}
                      className="px-4 py-1.5 rounded-md bg-white hover:bg-neutral-200 text-black text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-md active:scale-95 border border-white"
                    >
                      <CheckCircle2 className="w-4 h-4 text-black" />
                      <span>Xác nhận đã xử lý tại chuồng</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleReopenAlert(currentAlert.id, currentAlert.cowId)}
                      className="px-4 py-1.5 rounded-md bg-[#1c1c1c] hover:bg-[#252525] border border-[#333333] text-white text-xs font-medium flex items-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4 text-neutral-400" />
                      <span>Mở lại ca theo dõi</span>
                    </button>
                  )}
                </div>

              </div>
            )}

            {/* TAB 2: AI REAL-TIME EVENT BUS (Monochrome with Semantic Levels) */}
            {activeConsoleTab === 'event_bus' && (
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5 scrollbar-thin text-xs font-mono">
                {eventLogs.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-2 rounded-lg bg-[#181818] border border-[#242424] flex items-center justify-between gap-3 text-xs leading-relaxed"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span className="text-neutral-400 tabular-nums shrink-0">{evt.time}</span>
                      <span className="px-1.5 py-0.2 rounded bg-[#242424] border border-[#333333] text-white font-semibold text-xs shrink-0">
                        {evt.camId}
                      </span>
                      <span className="px-1.5 py-0.2 rounded bg-[#1e1e1e] text-neutral-300 font-semibold text-xs shrink-0">
                        {evt.model}
                      </span>
                      <span className="font-semibold text-white shrink-0">{evt.cowId}</span>
                      <span className="text-neutral-300 truncate">{evt.text}</span>
                    </div>

                    <span className={`px-2 py-0.2 rounded text-xs font-semibold uppercase shrink-0 border ${
                      evt.level === 'crit'
                        ? 'bg-[#241314] text-rose-400 border-rose-500/30 font-bold'
                        : evt.level === 'warn'
                          ? 'bg-[#261f10] text-amber-400 border-amber-500/30 font-semibold'
                          : 'bg-[#142318] text-emerald-400 border-emerald-500/30'
                    }`}>
                      {evt.level}
                    </span>
                  </div>
                ))}
              </div>
            )}

          </div>

        </section>

      </div>

    </div>
  );
}
