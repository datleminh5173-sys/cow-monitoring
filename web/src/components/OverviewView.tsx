import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  Video, 
  Activity, 
  CheckCircle2, 
  Eye, 
  Grid, 
  Thermometer, 
  Zap, 
  X, 
  ArrowUpRight, 
  ShieldCheck, 
  RotateCcw, 
  Radio,
  FileText,
  Clock,
  Layers,
  HeartPulse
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
    title: 'Khập khiễng độ 4 - Nghi ngờ viêm móng chân sau phải (RR)',
    description: 'Sống lưng cong gù 152° (chuẩn: 175°) khi di chuyển trên sàn bê tông. Chi sau bên phải nhấc giật né trọng tải.',
    scoreLabel: 'Sprecher 3.8 / 5.0',
    streamUrl: '/media/demo_pose.mp4',
    posterUrl: '/media/demo_pose_cow.jpg',
    status: 'pending',
    details: {
      gaitScore: 3.8,
      spineArch: 'Lưng cong 152° (Chuẩn: 175°)',
      affectedLimb: 'Chân Sau Phải (RR) · Viêm kẽ móng hoặc đế móng',
      bodyTemp: 38.6,
      ruminationMinutes: 410,
      ocrConfidence: '99.4%',
      speedMps: '0.62 m/s (-48%)',
      spatialCoords: 'Tọa độ X: 142.4m · Y: 16.8m',
      suggestedAction: 'Cố định cá thể tại cũi ép móng KVK Box · Gọt tỉa móng cân bằng mặt tiếp xúc áp lực · Dán guốc gỗ nâng gót (Wooden Block Elevation) trên móng lành để giảm triệt để tải trọng chi sau phải · Xịt sát trùng diện rộng hỗn dịch Chlortetracycline · Thiết lập tái kiểm tra tự động qua hệ thống camera CAM 05 sau 48 giờ.'
    }
  },
  {
    id: 'ALT-7612',
    cowId: 'VN-7612',
    rfidTag: '982-000185',
    barnId: 'B089',
    barnName: 'Chuồng 02 (Vắt sữa B)',
    camId: 'CAM 07',
    camName: 'Lối vào cũi vắt Bắc Khoang B',
    timestamp: '07:15:30',
    type: 'lameness',
    title: 'Khập khiễng nhẹ - Bàn chân trước trái (FL)',
    description: 'Bò gật đầu khi bàn chân trước tiếp xúc sàn, dáng đi cứng, tốc độ sải bước giảm 35% so với chuẩn.',
    scoreLabel: 'Sprecher 3.2 / 5.0',
    streamUrl: '/media/demo_tracking.mp4',
    posterUrl: '/media/media2_preview.jpg',
    status: 'pending',
    details: {
      gaitScore: 3.2,
      spineArch: 'Lưng hơi gù 164° khi sải bước',
      affectedLimb: 'Chân Trước Trái (FL)',
      bodyTemp: 38.7,
      ruminationMinutes: 425,
      ocrConfidence: '98.8%',
      speedMps: '0.78 m/s (-35%)',
      spatialCoords: 'Tọa độ X: 98.2m · Y: 12.4m',
      suggestedAction: 'Kiểm tra dị vật hoặc sỏi dăm kẽ móng bàn chân trước trái, xịt rửa sát trùng dung dịch Đồng sunfat 5%.'
    }
  },
  {
    id: 'ALT-2311',
    cowId: 'VN-2311',
    rfidTag: '982-000994',
    barnId: 'B012',
    barnName: 'Chuồng 03 (Hậu bị)',
    camId: 'CAM 09',
    camName: 'Máng TMR Chuồng 02',
    timestamp: '08:10:45',
    type: 'behavior',
    title: 'Thân nhiệt tăng cao đột ngột · Lượng ăn giảm 65%',
    description: 'Nghi ngờ sốt cấp tính 39.9°C. Đứng bần thần ở lối cào phân, không vào máng ăn TMR trong cữ sáng.',
    scoreLabel: 'Sốt 39.9°C',
    streamUrl: '/media/demo_depth.mp4',
    posterUrl: '/media/media3_preview.jpg',
    status: 'pending',
    details: {
      inactivityHours: 3.8,
      ruminationMinutes: 280,
      affectedLimb: 'Vùng trán & sống lưng tỏa nhiệt cao',
      bodyTemp: 39.9,
      ocrConfidence: '99.1%',
      speedMps: '0.45 m/s',
      spatialCoords: 'Tọa độ X: 45.6m · Y: 8.2m',
      suggestedAction: 'Bác sĩ thú y trực ban đo nhiệt độ trực tràng đối chiếu và tiêm hạ sốt Ketoprofen 10% theo phác đồ.'
    }
  },
  {
    id: 'ALT-5519',
    cowId: 'VN-5519',
    rfidTag: '982-001204',
    barnId: 'B142',
    barnName: 'Chuồng 01 (Vắt sữa A)',
    camId: 'CAM 02',
    camName: 'Khu nghỉ ngơi C - Rào Headlock',
    timestamp: '06:50:20',
    type: 'feeding',
    title: 'Bỏ ăn máng TMR · Thời gian tiếp cận < 45 phút/ngày',
    description: 'Camera nhận diện bò chỉ tiếp cận máng ăn 42 phút trong cả buổi sáng (tiêu chuẩn 140 phút).',
    scoreLabel: 'Tiếp cận máng 42 phút',
    streamUrl: '/media/demo_depth.mp4',
    posterUrl: '/media/media3_preview.jpg',
    status: 'pending',
    details: {
      inactivityHours: 2.1,
      ruminationMinutes: 195,
      affectedLimb: 'Dạ cỏ & Hệ tiêu hóa',
      bodyTemp: 38.6,
      ocrConfidence: '97.5%',
      speedMps: '0.80 m/s',
      spatialCoords: 'Tọa độ X: 112.0m · Y: 24.1m',
      suggestedAction: 'Kiểm tra độ co bóp dạ cỏ bằng ống nghe thú y và bổ sung men vi sinh sống Rumen Yeast vào khẩu phần.'
    }
  },
  {
    id: 'ALT-1240',
    cowId: 'VN-1240',
    rfidTag: '982-000774',
    barnId: 'B142',
    barnName: 'Chuồng 01 (Vắt sữa A)',
    camId: 'CAM X-01',
    camName: 'Chổi cọ massage #02 (Crossover 1)',
    timestamp: '08:35:10',
    type: 'estrus',
    title: 'Động dục cao điểm · Hành vi nhảy đè chu kỳ 8 lần/2h',
    description: 'AI phát hiện hành vi đứng yên cho con khác nhảy đè tại trạm chổi cọ massage. Tần suất vận động tăng +180%.',
    scoreLabel: 'Động dục cao điểm',
    streamUrl: '/media/demo_behavior.mp4',
    posterUrl: '/media/media1_preview.jpg',
    status: 'pending',
    details: {
      inactivityHours: 0.5,
      ruminationMinutes: 340,
      affectedLimb: 'Khung chậu & Âm hộ sưng hồng',
      bodyTemp: 39.2,
      ocrConfidence: '98.5%',
      speedMps: '1.25 m/s (+180%)',
      spatialCoords: 'Tọa độ X: 40.2m · Y: 18.5m',
      suggestedAction: 'Báo kỹ thuật viên phối giống nhân tạo (AI Tech) đưa vào danh sách phối tinh tuyển chọn trong cửa sổ 4-8 giờ tới.'
    }
  }
];

const CAMERA_FEEDS = [
  {
    id: 'CAM 05',
    title: 'Hành lang vắt sữa Tây (Phân tích dáng đi Sprecher)',
    barnId: 'B142',
    streamUrl: '/media/demo_pose.mp4#t=2.5',
    posterUrl: '/media/demo_pose_cow.jpg',
    aiBadge: 'YOLOv8-Pose',
    fps: '30.0 FPS',
    latency: '24ms',
    resolution: '2688×1520',
    activeDetection: 'Bò #VN-8842 · Sprecher 3.8'
  },
  {
    id: 'CAM X-01',
    title: 'Chổi cọ massage #02 · Giám sát hành vi động dục',
    barnId: 'B142',
    streamUrl: '/media/demo_behavior.mp4',
    posterUrl: '/media/media1_preview.jpg',
    aiBadge: 'Estrus AI',
    fps: '30.0 FPS',
    latency: '21ms',
    resolution: '2688×1520',
    activeDetection: 'Bò #VN-1240 · Nhảy đè'
  },
  {
    id: 'CAM 07',
    title: 'Lối vào cũi vắt Bắc Khoang B · Nhận diện thẻ tai OCR',
    barnId: 'B089',
    streamUrl: '/media/demo_tracking.mp4',
    posterUrl: '/media/media2_preview.jpg',
    aiBadge: 'OCR & Tracking',
    fps: '30.0 FPS',
    latency: '26ms',
    resolution: '3840×2160',
    activeDetection: 'Bò #VN-7612 · Sprecher 3.2'
  },
  {
    id: 'CAM 02',
    title: 'Máng ăn TMR Chuồng 01 (Thị giác độ sâu RGB-D)',
    barnId: 'B142',
    streamUrl: '/media/demo_depth.mp4',
    posterUrl: '/media/media3_preview.jpg',
    aiBadge: 'RGB-D Bunk',
    fps: '28.0 FPS',
    latency: '28ms',
    resolution: '1920×1080',
    activeDetection: 'Bò #VN-5519 · Bỏ ăn'
  },
  {
    id: 'CAM 09',
    title: 'Máng TMR Chuồng 02 · Thân nhiệt động học',
    barnId: 'B012',
    streamUrl: '/media/demo_behavior.mp4',
    posterUrl: '/media/media1_preview.jpg',
    aiBadge: 'Thermal Vision',
    fps: '30.0 FPS',
    latency: '22ms',
    resolution: '2688×1520',
    activeDetection: 'Bò #VN-2311 · Sốt 39.9°C'
  },
  {
    id: 'CAM V-06',
    title: 'Khu cách ly thú y T-02 · Cũi ép móng KVK Box',
    barnId: 'T-02',
    streamUrl: '/media/demo_seg.mp4',
    posterUrl: '/media/media2_preview.jpg',
    aiBadge: 'Recovery Track',
    fps: '30.0 FPS',
    latency: '19ms',
    resolution: '1920×1080',
    activeDetection: 'Bò #VN-8842 · Chờ gọt móng'
  }
];

interface EventBusItem {
  id: string;
  time: string;
  camId: string;
  model: string;
  cowId: string;
  text: string;
  level: 'info' | 'warn' | 'crit';
}

const INITIAL_EVENT_BUS: EventBusItem[] = [
  { id: 'EV-1', time: '08:42:15', camId: 'CAM 05', model: 'YOLO-Pose v11x', cowId: '#VN-8842', text: 'Phát hiện sống lưng cong 152°, nhịp bước chân lệch -48%. Cảnh báo Sprecher 3.8 / 5.0.', level: 'crit' },
  { id: 'EV-2', time: '08:35:10', camId: 'CAM X-01', model: 'Estrus AI', cowId: '#VN-1240', text: 'Phát hiện hành vi nhảy đè 8 lần/2h tại Trạm chổi cọ Mốc 40m. Cửa sổ phối tinh vàng 4-8h.', level: 'warn' },
  { id: 'EV-3', time: '08:10:45', camId: 'CAM 09', model: 'Thermal Vision', cowId: '#VN-2311', text: 'Thân nhiệt trán & sống lưng đạt 39.9°C (ngưỡng sốt cấp tính). Đề xuất kiểm tra trực tràng.', level: 'crit' },
  { id: 'EV-4', time: '07:15:30', camId: 'CAM 07', model: 'OCR & Tracking', cowId: '#VN-7612', text: 'Nhận diện thẻ tai 982-000185. Tốc độ sải bước giảm 35%, Sprecher 3.2 chi trước trái.', level: 'warn' },
  { id: 'EV-5', time: '06:50:20', camId: 'CAM 02', model: 'RGB-D Bunk', cowId: '#VN-5519', text: 'Thời gian tiếp cận máng ăn chỉ 42 phút (tiêu chuẩn 140 phút). Đề xuất bổ sung Rumen Yeast.', level: 'warn' },
  { id: 'EV-6', time: '06:30:00', camId: 'CAM V-06', model: 'BioSafe Guard', cowId: '#VN-8842', text: 'Khởi tạo buồng ép móng KVK Box sẵn sàng cho ca điều trị chuyên khoa.', level: 'info' }
];

export default function OverviewView({
  onNavigateToTab,
  onDispatchAction
}: OverviewViewProps) {
  // Navigation & Filter State
  const [selectedBarnId, setSelectedBarnId] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'lameness' | 'behavior' | 'feeding' | 'estrus'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Console active tab: 'dossier' (Hồ sơ lâm sàng) | 'event_bus' (Luồng sự kiện AI)
  const [activeConsoleTab, setActiveConsoleTab] = useState<'dossier' | 'event_bus'>('dossier');

  // Health Alerts State
  const [healthAlerts, setHealthAlerts] = useState<HealthAlertItem[]>(INITIAL_HEALTH_ALERTS);
  const [selectedAlertId, setSelectedAlertId] = useState<string>('ALT-8842');
  const [selectedCamId, setSelectedCamId] = useState<string>('CAM 05');
  
  // Video overlay feature toggles
  const [showSkeleton, setShowSkeleton] = useState<boolean>(true);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [showThermal, setShowThermal] = useState<boolean>(false);

  // Live Event Bus state
  const [eventLogs, setEventLogs] = useState<EventBusItem[]>(INITIAL_EVENT_BUS);

  // Quick KPI metrics calculation (Spec A)
  const pendingCount = useMemo(() => healthAlerts.filter(a => a.status === 'pending').length, [healthAlerts]);
  const lamenessCount = useMemo(() => healthAlerts.filter(a => a.type === 'lameness' && a.status === 'pending').length, [healthAlerts]);
  const estrusCount = useMemo(() => healthAlerts.filter(a => a.type === 'estrus' && a.status === 'pending').length, [healthAlerts]);
  const behaviorCount = useMemo(() => healthAlerts.filter(a => (a.type === 'behavior' || a.type === 'feeding') && a.status === 'pending').length, [healthAlerts]);

  // Per-barn pending alert counter map (Spec B)
  const barnAlertCounts = useMemo(() => {
    const map: Record<string, number> = {};
    healthAlerts.forEach(a => {
      if (a.status === 'pending') {
        map[a.barnId] = (map[a.barnId] || 0) + 1;
      }
    });
    return map;
  }, [healthAlerts]);

  // Filtered alerts for Clinical Queue (Spec C)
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
        model: 'Clinical Console',
        cowId: `#${cowId}`,
        text: `Bác sĩ trực ban đã xác nhận kiểm tra và hoàn tất can thiệp tại chuồng lúc ${now}.`,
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
    onDispatchAction?.(`Đã mở lại ca theo dõi Bò #${cowId}`);
  };

  const handleSelectAlert = (alert: HealthAlertItem) => {
    setSelectedAlertId(alert.id);
    setSelectedCamId(alert.camId);
  };

  const handleSelectCamera = (camId: string) => {
    setSelectedCamId(camId);
    const matchingAlert = healthAlerts.find(a => a.camId === camId);
    if (matchingAlert) {
      setSelectedAlertId(matchingAlert.id);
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
    <div className="flex-1 flex flex-col h-full bg-[#080a0f] text-slate-100 overflow-y-auto select-none font-sans px-4 py-3 lg:px-5 lg:py-3.5 gap-2.5 selection:bg-cyan-500/20 selection:text-cyan-300 relative">
      
      {/* ========================================================================= */}
      {/* EXECUTIVE HEADER: SCREEN TITLE & REAL-TIME SYSTEM STATUS                  */}
      {/* ========================================================================= */}
      <div className="flex items-center justify-between pb-1 shrink-0">
        <div className="flex items-baseline gap-3">
          <h1 className="text-xl font-bold tracking-tight text-slate-100 font-sans flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-400" />
            <span>Tổng Quan Điều Hành Giám Sát Đàn Bò</span>
          </h1>
          <span className="hidden md:inline-block text-xs text-slate-400 font-mono">
            Google Stitch Standard · AI Computer Vision IOC 2026
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono text-slate-300">
          <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950/50 border border-emerald-500/30 text-emerald-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            LIVE 30 FPS
          </span>
          <span className="hidden sm:inline-block text-slate-300">24 Kênh RTSP AI</span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5.A. EXECUTIVE KPI BAR (TOP 4 CARDS - SPEC SPECIFICATION)                 */}
      {/* ========================================================================= */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-2.5 shrink-0">
        
        {/* Card 1: Total Herd */}
        <div 
          onClick={() => handleSelectCategory('all')}
          className={`p-2.5 rounded-xl bg-[#0b0e16]/85 backdrop-blur-xl border transition cursor-pointer flex flex-col justify-between ${
            selectedCategory === 'all' ? 'border-[#38bdf8]/40 bg-[#111624]' : 'border-[#1E2638] hover:border-[#2A374F]'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="font-semibold text-slate-200">Tổng Đàn Quản Lý</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 font-semibold font-mono text-xs tabular-nums">
              99.2% Chuẩn BioSafe
            </span>
          </div>
          <div className="my-1 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-white tabular-nums">
              1,840 <span className="text-xs font-normal text-slate-300 font-mono">cá thể</span>
            </div>
            <span className="text-xs text-rose-400 font-mono font-semibold tabular-nums">
              {pendingCount} ca cần xử lý
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono pt-1 border-t border-[#1E2638]">
            <span>24 Camera AI</span>
            <span>7 Phân vùng chuồng</span>
          </div>
        </div>

        {/* Card 2: Gait Diagnosis (Sprecher) */}
        <div 
          onClick={() => handleSelectCategory('lameness')}
          className={`p-2.5 rounded-xl bg-[#0b0e16]/85 backdrop-blur-xl border transition cursor-pointer flex flex-col justify-between ${
            selectedCategory === 'lameness' ? 'border-rose-500/40 bg-rose-950/30' : 'border-[#1E2638] hover:border-[#2A374F]'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>Chẩn Đoán Dáng Đi</span>
            </span>
            <span className="text-rose-400 font-mono font-semibold text-xs">Sprecher ≥ 3.0</span>
          </div>
          <div className="my-1 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-rose-400 tabular-nums">
              {lamenessCount} <span className="text-xs font-normal text-slate-300 font-mono">ca đau móng</span>
            </div>
            <span className="text-xs text-rose-300 font-medium">Cũi ép KVK Box</span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono pt-1 border-t border-[#1E2638]">
            <span>YOLOv8-Pose 16 khớp</span>
            <span>Khớp sau phải (RR)</span>
          </div>
        </div>

        {/* Card 3: TMR Feed Bunk & Temp */}
        <div 
          onClick={() => handleSelectCategory('behavior')}
          className={`p-2.5 rounded-xl bg-[#0b0e16]/85 backdrop-blur-xl border transition cursor-pointer flex flex-col justify-between ${
            selectedCategory === 'behavior' ? 'border-amber-500/40 bg-amber-950/30' : 'border-[#1E2638] hover:border-[#2A374F]'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>Máng Ăn TMR & Thân Nhiệt</span>
            </span>
            <span className="text-amber-400 font-mono font-semibold text-xs">RGB-D + Thermal</span>
          </div>
          <div className="my-1 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-amber-400 tabular-nums">
              {behaviorCount} <span className="text-xs font-normal text-slate-300 font-mono">ca bất thường</span>
            </div>
            <span className="text-xs text-amber-300 font-medium">1 sốt · 1 bỏ ăn</span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono pt-1 border-t border-[#1E2638]">
            <span>Sốt 39.9°C trán</span>
            <span>Máng cỏ tồn &lt; 45p</span>
          </div>
        </div>

        {/* Card 4: Estrus Crossover */}
        <div 
          onClick={() => handleSelectCategory('estrus')}
          className={`p-2.5 rounded-xl bg-[#0b0e16]/85 backdrop-blur-xl border transition cursor-pointer flex flex-col justify-between ${
            selectedCategory === 'estrus' ? 'border-sky-400/40 bg-sky-950/30' : 'border-[#1E2638] hover:border-[#2A374F]'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-400" />
              <span>Cửa Sổ Động Dục</span>
            </span>
            <span className="px-1.5 py-0.2 rounded bg-sky-950 text-sky-300 font-mono text-xs border border-sky-500/30">
              Vàng 4-8h
            </span>
          </div>
          <div className="my-1 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-sky-300 tabular-nums">
              {estrusCount} <span className="text-xs font-normal text-slate-300 font-mono">ca nhảy đè</span>
            </div>
            <span className="text-xs text-sky-300 font-medium">+180% Vận động</span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono pt-1 border-t border-[#1E2638]">
            <span>Chổi cọ Mốc 40m</span>
            <span>Thông báo AI Tech</span>
          </div>
        </div>

      </section>

      {/* ========================================================================= */}
      {/* 5.B. BARN SELECTOR MATRIX (SPEC SPECIFICATION)                            */}
      {/* ========================================================================= */}
      <section className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#0b0e16]/85 backdrop-blur-xl border border-[#1E2638] shrink-0">
        
        {/* Left: Barn Segmented Filter Pills */}
        <div className="flex items-center gap-1 overflow-x-auto text-xs font-medium py-0.5 scrollbar-none flex-nowrap">
          <button
            onClick={() => handleSelectBarn('ALL')}
            className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border ${
              selectedBarnId === 'ALL'
                ? 'bg-white/[0.12] text-white border-[#2B354D] font-semibold'
                : 'text-slate-300 hover:text-white bg-transparent border-transparent hover:bg-white/[0.04]'
            }`}
          >
            <span>Tất cả phân vùng (1,840)</span>
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold font-mono tabular-nums">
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
                className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border ${
                  isSelected
                    ? 'bg-white/[0.12] text-white border-[#2B354D] font-semibold'
                    : 'text-slate-300 hover:text-white bg-transparent border-transparent hover:bg-white/[0.04]'
                }`}
              >
                <span>{barn.shortCode}</span>
                {count > 0 ? (
                  <span className="px-1.5 py-0.2 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold font-mono tabular-nums">
                    {count}
                  </span>
                ) : (
                  <span className="text-xs text-slate-300 font-mono">({barn.cowCount})</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Right: Quick Action: Open 2D Barn CAD Layout (166m) */}
        <button
          onClick={handleJumpToHousingBarn}
          className="px-3 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-[#1E2638] text-slate-200 text-xs font-medium transition flex items-center gap-1.5 cursor-pointer shadow-sm ml-auto"
          title="Chuyển đến sơ đồ camera chuồng nuôi"
        >
          <Video className="w-3.5 h-3.5 text-cyan-400" />
          <span>Sơ Đồ Camera Chuồng (166m) ↗</span>
        </button>

      </section>

      {/* ========================================================================= */}
      {/* 5.C & 5.D. MAIN WORKSPACE: CLINICAL QUEUE (40%) + RTSP & DOSSIER (60%)    */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch flex-1 min-h-0">
        
        {/* ======================================================================= */}
        {/* 5.C. CLINICAL QUEUE (LEFT COLUMN - 40% / 5 COLS)                        */}
        {/* ======================================================================= */}
        <section className="lg:col-span-5 flex flex-col rounded-xl bg-[#0b0e16]/85 backdrop-blur-xl border border-[#1E2638] p-3 gap-2 overflow-hidden">
          
          {/* Header & Sub-category Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between pb-1.5 border-b border-[#1E2638] gap-1.5">
            <div className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-rose-400" />
              <span className="font-semibold text-white text-xs">Hàng Đợi Ca Bệnh ({filteredAlerts.length})</span>
            </div>

            {/* Category Filter Pills */}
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
                  className={`px-2 py-0.5 rounded-md transition cursor-pointer text-xs ${
                    selectedCategory === cat.id
                      ? 'bg-white/[0.15] text-white font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Search Ear Tag Input */}
          <div className="relative w-full">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400" />
            <input
              type="text"
              placeholder="Tra cứu thẻ tai hoặc vị trí (VD: 8842, 7612)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-black/40 border border-[#1E2638] rounded-lg pl-8 pr-7 py-1 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-400 transition"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-2 top-2 text-slate-400 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Alert Cards with 4px Solid Left-Accent Stripe (Spec 5.C) */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 scrollbar-thin min-h-[220px]">
            {filteredAlerts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-3 text-center rounded-lg bg-black/30 border border-[#1E2638] gap-1">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <div className="text-xs font-semibold text-slate-200">Không có ca cảnh báo trong phân vùng này</div>
                <div className="text-[11px] text-slate-400 font-mono">100% cá thể an toàn · BioSafe đạt chuẩn</div>
                <button
                  onClick={() => { setSelectedBarnId('ALL'); setSelectedCategory('all'); setSearchQuery(''); }}
                  className="mt-1 text-[11px] text-cyan-400 hover:text-cyan-300 underline font-mono cursor-pointer"
                >
                  Xem tất cả phân vùng &gt;
                </button>
              </div>
            ) : (
              filteredAlerts.map(item => {
                const isSelected = selectedAlertId === item.id;
                const isResolved = item.status === 'resolved';

                // 4px solid left stripe per medical pathology
                const stripeBorder = item.type === 'lameness'
                  ? 'border-l-4 border-l-rose-500'
                  : item.type === 'estrus'
                    ? 'border-l-4 border-l-sky-400'
                    : 'border-l-4 border-l-amber-500';

                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelectAlert(item)}
                    className={`p-2.5 rounded-lg border text-left transition cursor-pointer flex flex-col gap-1.5 ${stripeBorder} ${
                      isSelected
                        ? 'bg-[#111624] border-[#2B3B59] shadow-md text-white'
                        : (isResolved
                            ? 'bg-black/20 border-[#1E2638]/50 text-slate-500 opacity-60'
                            : 'bg-[#0b0e16]/80 hover:bg-[#111624] border-[#1E2638] text-slate-300')
                    }`}
                  >
                    {/* Top Row: Cow ID, RFID, Barn, Time */}
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold font-mono text-white text-sm tabular-nums">#{item.cowId}</span>
                        <span className="text-slate-400 font-mono text-xs tabular-nums">RFID: {item.rfidTag}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs font-mono text-slate-400 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{item.timestamp}</span>
                      </div>
                    </div>

                    {/* Middle Row: Pathology Title */}
                    <div className="text-xs font-medium text-slate-200 line-clamp-2 leading-snug">
                      {item.title}
                    </div>

                    {/* Bottom Row: Score Label, Barn location, Resolution Pill */}
                    <div className="flex items-center justify-between pt-1 border-t border-[#1E2638]/60 text-xs">
                      <span className="text-xs text-slate-400 truncate max-w-[170px]">
                        {item.barnName}
                      </span>

                      <div className="flex items-center gap-2">
                        <span className={`font-mono font-semibold text-xs tabular-nums ${
                          item.type === 'lameness' ? 'text-rose-400' : (item.type === 'estrus' ? 'text-sky-300' : 'text-amber-400')
                        }`}>
                          {item.scoreLabel}
                        </span>

                        <span className={`px-2 py-0.5 rounded text-xs font-mono border ${
                          isResolved
                            ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30'
                            : 'bg-rose-950/60 text-rose-300 border-rose-500/30'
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
          <div className="flex flex-col rounded-xl bg-[#0b0e16]/85 backdrop-blur-xl border border-[#1E2638] overflow-hidden shrink-0">
            
            {/* Camera Header Bar */}
            <div className="px-3.5 py-2 border-b border-[#1E2638] flex items-center justify-between gap-2.5 bg-white/[0.02]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-semibold text-white font-mono text-xs">{currentCamera.id}</span>
                <span className="text-slate-600">·</span>
                <span className="text-slate-300 text-xs truncate max-w-[280px]">{currentCamera.title}</span>
              </div>

              {/* RTSP Live Telemetry Pill */}
              <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>RTSP LIVE</span>
                </span>
                <span className="text-slate-400 hidden sm:inline">{currentCamera.resolution}</span>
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

              {/* Floating Specular Glass Stream Badge */}
              <div className="absolute top-2.5 left-2.5 bg-[#0C101C]/85 backdrop-blur-md px-2.5 py-1 rounded-lg border border-[#242F46] text-xs text-slate-300 flex items-center gap-1.5 shadow-lg">
                <span className="text-cyan-300 font-mono font-semibold">{currentCamera.aiBadge}</span>
                <span className="text-slate-500">·</span>
                <span className="font-mono text-slate-300 tabular-nums">{currentCamera.latency}</span>
                <span className="text-slate-500">·</span>
                <span className="font-mono text-emerald-400 tabular-nums">{currentCamera.fps}</span>
              </div>

              {/* AI Skeleton Keypoint Overlays */}
              {showSkeleton && (
                <div className="absolute inset-0 pointer-events-none">
                  {currentCamera.id === 'CAM 05' || currentAlert.type === 'lameness' ? (
                    /* YOLOv8-Pose Gait Analysis */
                    <div className="absolute top-[8%] left-4 right-4 sm:right-auto sm:left-[22%] sm:w-[275px] h-[175px] pointer-events-none">
                      <div className="absolute -top-6 left-0 bg-[#0C101C]/90 backdrop-blur-md border border-[#242F46] text-white text-xs font-medium px-2.5 py-0.5 rounded-lg flex items-center gap-2 whitespace-nowrap shadow-lg">
                        <span className="font-semibold font-mono text-white">#{currentAlert.cowId}</span>
                        <span className="text-slate-400 font-mono tabular-nums">{currentAlert.details.ocrConfidence || '99.4%'}</span>
                        <span className="text-rose-400 font-semibold pl-1.5 border-l border-[#242F46] font-mono tabular-nums">
                          {currentAlert.scoreLabel}
                        </span>
                      </div>

                      <svg className="w-full h-full overflow-visible" viewBox="0 0 320 210">
                        <rect x="0" y="0" width="320" height="210" rx="14" stroke="#f43f5e" strokeWidth="1.75" strokeDasharray="5 3" fill="rgba(244,63,94,0.05)" />
                        <path d="M 45 75 Q 155 38 265 70" fill="none" stroke="#f43f5e" strokeDasharray="4,3" strokeWidth="2.5" />
                        <circle cx="45" cy="75" fill="#f43f5e" r="4" />
                        <circle cx="100" cy="58" fill="#f43f5e" r="4" />
                        <circle cx="155" cy="48" fill="#f43f5e" r="5" />
                        <circle cx="210" cy="58" fill="#f43f5e" r="4" />
                        <circle cx="265" cy="70" fill="#f43f5e" r="4" />

                        <line stroke="#10b981" strokeWidth="2" x1="68" x2="62" y1="75" y2="165" />
                        <circle cx="62" cy="165" fill="#10b981" r="3.5" />
                        <line stroke="#10b981" strokeWidth="2" x1="90" x2="95" y1="75" y2="168" />
                        <circle cx="95" cy="168" fill="#10b981" r="3.5" />
                        <line stroke="#10b981" strokeWidth="2" x1="230" x2="225" y1="70" y2="170" />
                        <circle cx="225" cy="170" fill="#10b981" r="3.5" />

                        <line stroke="#f43f5e" strokeWidth="3" x1="255" x2="270" y1="70" y2="162" />
                        <circle cx="270" cy="162" fill="#f43f5e" r="7" stroke="#ffffff" strokeWidth="2" />
                      </svg>

                      <div className="absolute bottom-1.5 right-1.5 bg-[#080B12]/90 backdrop-blur-md text-rose-300 text-[11px] px-2 py-0.5 rounded-md border border-[#242F46] font-mono tabular-nums">
                        {currentAlert.details.spineArch || 'Lưng cong 152° (Chuẩn: 175°)'}
                      </div>
                    </div>
                  ) : currentCamera.id === 'CAM X-01' || currentAlert.type === 'estrus' ? (
                    /* Estrus Mounting Detection */
                    <div className="absolute top-[8%] left-4 right-4 sm:right-auto sm:left-[24%] sm:w-[275px] h-[175px] pointer-events-none">
                      <div className="absolute -top-6 left-0 bg-[#0C101C]/90 backdrop-blur-md border border-[#242F46] text-white text-xs font-medium px-2.5 py-0.5 rounded-lg flex items-center gap-2 whitespace-nowrap shadow-lg">
                        <span className="font-semibold font-mono text-white">#{currentAlert.cowId}</span>
                        <span className="text-sky-300 font-semibold pl-1.5 border-l border-[#242F46] font-mono">
                          {currentAlert.scoreLabel}
                        </span>
                      </div>

                      <svg className="w-full h-full overflow-visible" viewBox="0 0 320 210">
                        <rect x="0" y="0" width="320" height="210" rx="14" stroke="#38bdf8" strokeWidth="2" strokeDasharray="5 3" fill="rgba(56,189,248,0.06)" />
                        <line x1="120" y1="160" x2="220" y2="80" stroke="#38bdf8" strokeWidth="3" />
                        <circle cx="120" cy="160" fill="#38bdf8" r="5" />
                        <circle cx="220" cy="80" fill="#38bdf8" r="6" stroke="#ffffff" strokeWidth="1.5" />
                      </svg>

                      <div className="absolute bottom-1.5 right-1.5 bg-[#080B12]/90 backdrop-blur-md text-sky-300 text-[11px] px-2 py-0.5 rounded-md border border-[#242F46] font-mono tabular-nums">
                        Nhảy đè 8 lần/2h · Vận động +180%
                      </div>
                    </div>
                  ) : (
                    /* Generic Zone Tracking */
                    <div className="absolute top-[8%] left-4 right-4 sm:right-auto sm:left-[22%] sm:w-[275px] h-[175px] pointer-events-none">
                      <div className="absolute -top-6 left-0 bg-[#0C101C]/90 backdrop-blur-md border border-[#242F46] text-white text-xs font-medium px-2.5 py-0.5 rounded-lg flex items-center gap-2 whitespace-nowrap shadow-lg">
                        <span className="font-semibold font-mono text-white">#{currentAlert.cowId}</span>
                        <span className="text-emerald-400 font-semibold pl-1.5 border-l border-[#242F46] font-mono">
                          {currentCamera.activeDetection}
                        </span>
                      </div>

                      <svg className="w-full h-full overflow-visible" viewBox="0 0 320 210">
                        <rect x="0" y="0" width="320" height="210" rx="14" stroke="#10b981" strokeWidth="2" strokeDasharray="5 3" fill="rgba(16,185,129,0.06)" />
                        <circle cx="160" cy="105" fill="#10b981" r="6" stroke="#ffffff" strokeWidth="2" />
                      </svg>
                    </div>
                  )}
                </div>
              )}

              {/* Optional Thermal Vision Overlay */}
              {showThermal && (
                <div className="absolute inset-0 bg-gradient-to-tr from-amber-500/10 via-rose-500/15 to-transparent pointer-events-none mix-blend-screen flex items-end p-2.5">
                  <div className="bg-black/80 px-2.5 py-1 rounded-lg border border-[#242F46] text-amber-300 text-xs font-mono">
                    Thân nhiệt bề mặt: {currentAlert.details.bodyTemp || 38.6}°C
                  </div>
                </div>
              )}

              {/* Optional Photogrammetry Grid Overlay */}
              {showGrid && (
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
              )}

              {/* Bottom Right Zoom OSD */}
              <div className="absolute bottom-2.5 right-2.5 bg-black/75 backdrop-blur-md px-2.5 py-1 rounded-lg border border-[#242F46] text-xs text-slate-300 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Zoom 1.0x</span>
                <span className="text-slate-500">·</span>
                <span>Cân chỉnh quang học</span>
              </div>
            </div>

            {/* Controls Bar & Camera Selectors */}
            <div className="px-3 py-1.5 bg-[#0D121E]/90 border-t border-[#1E2638] flex flex-wrap items-center justify-between gap-2 text-xs">
              {/* Feature Toggles */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setShowSkeleton(prev => !prev)}
                  className={`px-2.5 py-1 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer transition ${
                    showSkeleton
                      ? 'bg-cyan-950/50 border-[#2A374F] text-cyan-300 shadow-sm'
                      : 'bg-white/[0.04] border-[#1E2638] text-slate-400 hover:text-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Khung xương AI</span>
                </button>

                <button
                  onClick={() => setShowGrid(prev => !prev)}
                  className={`px-2.5 py-1 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer transition ${
                    showGrid
                      ? 'bg-cyan-950/50 border-[#2A374F] text-cyan-300 shadow-sm'
                      : 'bg-white/[0.04] border-[#1E2638] text-slate-400 hover:text-white'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  <span>Lưới trắc lượng</span>
                </button>

                <button
                  onClick={() => setShowThermal(prev => !prev)}
                  className={`px-2.5 py-1 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer transition ${
                    showThermal
                      ? 'bg-amber-950/50 border-[#2A374F] text-amber-300 shadow-sm'
                      : 'bg-white/[0.04] border-[#1E2638] text-slate-400 hover:text-white'
                  }`}
                >
                  <Thermometer className="w-3.5 h-3.5" />
                  <span>Nhiệt hồng ngoại</span>
                </button>
              </div>

              {/* Camera Angle Selector Pills */}
              <div className="flex items-center gap-1 bg-black/40 p-0.5 rounded-lg border border-[#1E2638] text-xs font-mono overflow-x-auto max-w-full">
                {CAMERA_FEEDS.map((cam) => (
                  <button
                    key={cam.id}
                    onClick={() => handleSelectCamera(cam.id)}
                    className={`px-2 py-0.5 rounded-md transition cursor-pointer whitespace-nowrap ${
                      selectedCamId === cam.id
                        ? 'bg-white/[0.15] text-white font-semibold shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {cam.id}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* ===================================================================== */}
          {/* CLINICAL EXAMINATION CONSOLE WITH 2 TABS (SPEC 5.D)                   */}
          {/* ===================================================================== */}
          <div className="flex flex-col rounded-xl bg-[#0b0e16]/85 backdrop-blur-xl border border-[#1E2638] p-3 gap-2.5 flex-1 min-h-[220px]">
            
            {/* 2 Tabs Header: Individual Clinical Dossier vs AI Event Bus */}
            <div className="flex items-center justify-between pb-1.5 border-b border-[#1E2638]">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveConsoleTab('dossier')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                    activeConsoleTab === 'dossier'
                      ? 'bg-white/[0.12] text-white border border-[#2B354D]'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Hồ Sơ Chuyên Khoa Lâm Sàng</span>
                </button>

                <button
                  onClick={() => setActiveConsoleTab('event_bus')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                    activeConsoleTab === 'event_bus'
                      ? 'bg-white/[0.12] text-white border border-[#2B354D]'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5 text-rose-400" />
                  <span>AI Real-Time Event Bus (30 FPS)</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse ml-0.5" />
                </button>
              </div>

              <div className="text-xs text-slate-400 font-mono hidden sm:inline">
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
                    <span className="px-2 py-0.5 rounded-full bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
                      HF Thuần chủng
                    </span>
                    <span className="text-xs text-slate-400 font-mono tabular-nums">
                      RFID: {currentAlert.rfidTag}
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-xs text-slate-400 truncate">
                      {currentAlert.barnName}
                    </span>
                  </div>

                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold font-mono border ${
                    currentAlert.status === 'resolved'
                      ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30'
                      : 'bg-rose-950/60 text-rose-300 border-rose-500/30'
                  }`}>
                    {currentAlert.status === 'resolved' ? 'Đã xử lý tại chuồng' : 'Cần can thiệp y tế'}
                  </span>
                </div>

                {/* 4 Diagnostic Metric Tiles (Spec 5.D) */}
                <div className="grid grid-cols-4 gap-1.5">
                  
                  {/* Tile 1: Gait Sprecher Score */}
                  <div className="p-2.5 rounded-lg bg-[#080B12]/80 border border-[#1E2638] flex flex-col justify-between">
                    <span className="text-xs text-slate-300 font-medium">Điểm Sprecher</span>
                    <div className="my-0.5 flex items-baseline gap-1">
                      <span className="text-xl font-bold font-mono text-rose-400 tabular-nums">
                        {currentAlert.details.gaitScore || 3.8}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">/5.0</span>
                    </div>
                    <span className="text-xs text-rose-300 font-medium truncate">Cấp độ 4: Khập khiễng</span>
                  </div>

                  {/* Tile 2: Affected Limb */}
                  <div className="p-2.5 rounded-lg bg-[#080B12]/80 border border-[#1E2638] flex flex-col justify-between">
                    <span className="text-xs text-slate-300 font-medium">Chi tổn thương</span>
                    <div className="my-0.5">
                      <span className="text-xs font-semibold text-rose-300 leading-tight block truncate">
                        {currentAlert.details.affectedLimb?.split('·')[0] || 'Chân Sau Phải (RR)'}
                      </span>
                    </div>
                    <span className="text-xs text-rose-400 font-mono tabular-nums">Chịu lực: -58%</span>
                  </div>

                  {/* Tile 3: Thermal & Rumination */}
                  <div className="p-2.5 rounded-lg bg-[#080B12]/80 border border-[#1E2638] flex flex-col justify-between">
                    <span className="text-xs text-slate-300 font-medium">Thân nhiệt & Nhai lại</span>
                    <div className="my-0.5 flex items-baseline gap-1">
                      <span className="text-base font-bold font-mono text-white tabular-nums">
                        {currentAlert.details.bodyTemp ? `${currentAlert.details.bodyTemp}°C` : '38.6°C'}
                      </span>
                      <span className="text-xs text-emerald-400">Bình thường</span>
                    </div>
                    <span className="text-xs text-slate-300 font-mono tabular-nums truncate">
                      Nhai lại: {currentAlert.details.ruminationMinutes || 410}p
                    </span>
                  </div>

                  {/* Tile 4: OCR Confidence & Velocity */}
                  <div className="p-2.5 rounded-lg bg-[#080B12]/80 border border-[#1E2638] flex flex-col justify-between">
                    <span className="text-xs text-slate-300 font-medium">Độ tin cậy OCR</span>
                    <div className="my-0.5">
                      <span className="text-base font-bold font-mono text-cyan-300 tabular-nums">
                        {currentAlert.details.ocrConfidence || '99.4%'}
                      </span>
                    </div>
                    <span className="text-xs text-slate-300 font-mono tabular-nums truncate">
                      Tốc độ: {currentAlert.details.speedMps || '0.62 m/s'}
                    </span>
                  </div>

                </div>

                {/* Veterinary Recommendation Box */}
                <div className="p-2 rounded-lg bg-[#080B12]/80 border border-[#1E2638] text-xs text-slate-300 leading-relaxed space-y-0.5">
                  <div className="font-semibold text-emerald-400 flex items-center gap-1.5 text-xs">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Khuyến nghị phác đồ thú y:</span>
                  </div>
                  <p className="line-clamp-2 text-slate-300 text-xs">
                    {currentAlert.details.suggestedAction}
                  </p>
                </div>

                {/* Direct Action Buttons */}
                <div className="flex items-center justify-between pt-0.5 gap-2">
                  <button
                    onClick={() => onDispatchAction?.(`Đã tạo phiếu điều chuyển cá thể #${currentAlert.cowId} đến cũi ép KVK Box!`)}
                    className="px-3.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-[#1E2638] text-slate-300 hover:text-white text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Chỉ định cũi KVK Box</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {currentAlert.status === 'pending' ? (
                    <button
                      onClick={() => handleResolveAlert(currentAlert.id, currentAlert.cowId)}
                      className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-md active:scale-95"
                    >
                      <CheckCircle2 className="w-4 h-4 text-black" />
                      <span>Xác nhận đã xử lý tại chuồng</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleReopenAlert(currentAlert.id, currentAlert.cowId)}
                      className="px-4 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-[#1E2638] text-slate-300 text-xs font-medium flex items-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4 text-slate-400" />
                      <span>Mở lại ca theo dõi</span>
                    </button>
                  )}
                </div>

              </div>
            )}

            {/* TAB 2: AI REAL-TIME EVENT BUS (30 FPS SYNCHRONIZED STREAM) */}
            {activeConsoleTab === 'event_bus' && (
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5 scrollbar-thin text-xs font-mono">
                {eventLogs.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-2 rounded-lg bg-[#080B12]/80 border border-[#1E2638] flex items-center justify-between gap-3 text-xs leading-relaxed"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span className="text-slate-400 tabular-nums shrink-0">{evt.time}</span>
                      <span className="px-1.5 py-0.2 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 font-semibold text-[11px] shrink-0">
                        {evt.camId}
                      </span>
                      <span className="px-1.5 py-0.2 rounded bg-white/[0.06] text-slate-300 font-semibold text-[11px] shrink-0">
                        {evt.model}
                      </span>
                      <span className="font-semibold text-white shrink-0">{evt.cowId}</span>
                      <span className="text-slate-300 truncate">{evt.text}</span>
                    </div>

                    <span className={`px-2 py-0.2 rounded-full text-[11px] font-semibold uppercase shrink-0 border ${
                      evt.level === 'crit'
                        ? 'bg-rose-950/60 text-rose-300 border-rose-500/40'
                        : evt.level === 'warn'
                          ? 'bg-amber-950/60 text-amber-300 border-amber-500/40'
                          : 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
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
