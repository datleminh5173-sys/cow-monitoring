import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  Video, 
  Activity, 
  CheckCircle2, 
  X, 
  ArrowUpRight, 
  ShieldCheck, 
  RotateCcw, 
  Radio,
  FileText,
  Clock,
  LayoutGrid,
  List,
  BarChart3,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Cpu,
  Wifi,
  HelpCircle,
  Info,
  Maximize2,
  Sparkles,
  Stethoscope,
  AlertTriangle,
  Check
} from 'lucide-react';
import { CowAlert, Device } from '../types';

interface OverviewViewProps {
  alerts: CowAlert[];
  devices: Device[];
  onNavigateToTab: (tab: any) => void;
  onDispatchAction?: (msg: string) => void;
  theme?: 'dark' | 'light';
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

interface HourlyDetectionTrend {
  time: string;
  lameness: number;
  estrus: number;
  behavior: number;
  total: number;
}

const HOURLY_DETECTION_TRENDS: HourlyDetectionTrend[] = [
  { time: '00:00', lameness: 0, estrus: 2, behavior: 0, total: 2 },
  { time: '02:00', lameness: 0, estrus: 4, behavior: 0, total: 4 },
  { time: '04:00', lameness: 1, estrus: 3, behavior: 1, total: 5 },
  { time: '06:00', lameness: 3, estrus: 1, behavior: 2, total: 6 },
  { time: '08:00', lameness: 2, estrus: 1, behavior: 2, total: 5 },
  { time: '10:00', lameness: 1, estrus: 0, behavior: 1, total: 2 },
  { time: '12:00', lameness: 0, estrus: 0, behavior: 3, total: 3 },
  { time: '14:00', lameness: 3, estrus: 1, behavior: 1, total: 5 },
  { time: '16:00', lameness: 1, estrus: 1, behavior: 1, total: 3 },
  { time: '18:00', lameness: 1, estrus: 2, behavior: 0, total: 3 },
  { time: '20:00', lameness: 0, estrus: 3, behavior: 0, total: 3 },
  { time: '22:00', lameness: 0, estrus: 2, behavior: 0, total: 2 },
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
    streamUrl: '/media/real_model_cbvd100_ai.mp4',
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
    streamUrl: '/media/real_model_cbvd100_ai.mp4',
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
    barnId: 'ROTARY',
    barnName: 'Chuồng Vắt Sữa (Rotary 72)',
    camId: 'CAM V-01',
    camName: 'Sân Chờ Vắt Sữa & Cổng Dồn Bò',
    timestamp: '08:10:45',
    type: 'behavior',
    title: 'Thân nhiệt tăng cao đột ngột · Lượng ăn giảm 65%',
    description: 'Camera nhiệt FLIR tại sân chờ ghi nhận thân nhiệt vùng trán đạt 39.9°C (ngưỡng bình thường 38.5°C).',
    scoreLabel: 'Sốt 39.9°C',
    streamUrl: '/media/demo_behavior.mp4',
    posterUrl: '/media/demo_pose_cow.jpg',
    status: 'pending',
    details: {
      bodyTemp: 39.9,
      inactivityHours: 5.2,
      ruminationMinutes: 180,
      ocrConfidence: '99.1%',
      suggestedAction: 'Cách ly ô riêng kiểm tra vú viêm cấp hoặc nhiễm trùng đường hô hấp.',
      spatialCoords: 'Tọa độ: Sân chờ rotary · Vị trí 4'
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
    streamUrl: '/media/real_model_cbvd100_ai.mp4',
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
    streamUrl: '/media/real_model_cbvd100_ai.mp4',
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
  { id: 'CAM 05', title: 'Hành lang di chuyển Chuồng 01 (Cụm A)', streamUrl: '/media/real_model_cbvd100_ai.mp4', posterUrl: '/media/demo_pose_cow.jpg', resolution: '2688×1520', fps: '30.0 FPS', latency: '24ms', aiBadge: 'Khảo Sát Dáng Đi' },
  { id: 'CAM V-01', title: 'Sân Chờ Vắt Sữa & Cổng Dồn Bò (Rotary 72)', streamUrl: '/media/demo_behavior.mp4', posterUrl: '/media/demo_pose_cow.jpg', resolution: '2688×1520', fps: '30.0 FPS', latency: '28ms', aiBadge: 'Thermal Vision' },
  { id: 'CAM 07', title: 'Máng ăn TMR Dãy Bắc Chuồng 01', streamUrl: '/media/real_model_cbvd100_ai.mp4', posterUrl: '/media/demo_pose_cow.jpg', resolution: '1920×1080', fps: '30.0 FPS', latency: '21ms', aiBadge: 'Bunk Monitor' },
  { id: 'CAM 02', title: 'Cửa ra khu vắt sữa Mâm xoay', streamUrl: '/media/real_model_cbvd100_ai.mp4', posterUrl: '/media/demo_pose_cow.jpg', resolution: '2688×1520', fps: '30.0 FPS', latency: '26ms', aiBadge: 'Gait Analyzer' },
  { id: 'CAM 09', title: 'Khu vực chổi cọ massage tự động', streamUrl: '/media/real_model_cbvd100_ai.mp4', posterUrl: '/media/demo_pose_cow.jpg', resolution: '1920×1080', fps: '30.0 FPS', latency: '19ms', aiBadge: 'Estrus Tracker' },
  { id: 'CAM V-06', title: 'Khu vực cách ly y tế T-02', streamUrl: '/media/real_model_cbvd100_ai.mp4', posterUrl: '/media/demo_pose_cow.jpg', resolution: '1920×1080', fps: '30.0 FPS', latency: '22ms', aiBadge: 'Treatment Area' }
];

interface DonutSegment {
  value: number;
  color: string;
  label?: string;
}

function KpiDonutChart({
  segments,
  size = 72,
  strokeWidth = 7.5,
  centerValue,
  centerLabel,
  glowColor,
  isLight = false
}: {
  segments: DonutSegment[];
  size?: number;
  strokeWidth?: number;
  centerValue: string;
  centerLabel?: string;
  glowColor?: string;
  isLight?: boolean;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  let accumulatedOffset = 0;

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg className="w-full h-full -rotate-90 transform" viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.07)"}
          strokeWidth={strokeWidth}
        />
        {segments.map((seg, i) => {
          const dashLength = Math.max(0.01, (seg.value / 100) * circumference);
          const strokeDashoffset = -accumulatedOffset;
          accumulatedOffset += dashLength;
          return (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${dashLength} ${Math.max(0, circumference - dashLength)}`}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-700 ease-out"
              style={{
                filter: glowColor ? `drop-shadow(0 0 3px ${glowColor})` : undefined
              }}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className={`text-[13px] font-bold font-mono tracking-tight leading-none ${isLight ? 'text-slate-900' : 'text-white'}`}>
          {centerValue}
        </span>
        {centerLabel && (
          <span className={`text-[8.5px] font-mono uppercase tracking-wider font-semibold mt-0.5 leading-none ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
            {centerLabel}
          </span>
        )}
      </div>
    </div>
  );
}

export default function OverviewView({ alerts: _alerts, devices: _devices, onNavigateToTab, onDispatchAction, theme = 'dark' }: OverviewViewProps) {
  const isLight = theme === 'light';
  const [healthAlerts, setHealthAlerts] = useState<HealthAlertItem[]>(INITIAL_HEALTH_ALERTS);
  const [selectedBarnId, setSelectedBarnId] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'lameness' | 'behavior' | 'feeding' | 'estrus'>('all');
  const [selectedAlertId, setSelectedAlertId] = useState<string>('ALT-8842');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCamId, setSelectedCamId] = useState<string>('CAM 05');
  const [queueViewMode, setQueueViewMode] = useState<'cards' | 'table'>('cards');

  // Chế độ hiển thị: 'simple' (Tối giản cho chủ trại / Khách hàng) hoặc 'detailed' (Chuyên gia / Kỹ thuật)
  const [displayMode, setDisplayMode] = useState<'simple' | 'detailed'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('overview_display_mode');
      if (saved === 'simple' || saved === 'detailed') return saved;
    }
    return 'simple'; // Mặc định chế độ Đơn Giản cho khách hàng!
  });
  const [showAnalyticsCharts, setShowAnalyticsCharts] = useState<boolean>(true);
  const [showChartExplanation, setShowChartExplanation] = useState<boolean>(false);
  const [isChartModalOpen, setIsChartModalOpen] = useState<boolean>(false);

  const [eventLogs, setEventLogs] = useState<Array<{ id: string; time: string; camId: string; model: string; cowId: string; text: string; level: 'info' | 'warn' | 'crit' }>>([
    { id: 'EV-101', time: '08:42:15', camId: 'CAM 05', model: 'Khảo Sát Dáng Đi', cowId: '#VN-8842', text: 'Phát hiện sống lưng cong gù 152° (Sprecher 3.8/5.0). Chi sau phải (RR) chịu tải bất đối xứng.', level: 'crit' },
    { id: 'EV-102', time: '08:35:10', camId: 'CAM 09', model: 'Vision-Behavior', cowId: '#VN-1240', text: 'Nhận diện chu kỳ nhảy đè lần 8 trong 2h. Kích hoạt thông báo cửa sổ phối giống.', level: 'warn' },
    { id: 'EV-103', time: '08:10:45', camId: 'CAM V-01', model: 'Thermal-IR', cowId: '#VN-2311', text: 'Nhiệt độ vùng trán vượt ngưỡng 39.9°C tại sân chờ vắt sữa. Cảnh báo sốt cấp tính.', level: 'crit' },
    { id: 'EV-104', time: '07:15:30', camId: 'CAM 02', model: 'Khảo Sát Dáng Đi', cowId: '#VN-7612', text: 'Khập khiễng nhẹ bàn chân trước trái (FL), Sprecher 3.2.', level: 'warn' },
    { id: 'EV-105', time: '06:50:20', camId: 'CAM 07', model: 'Bunk-Volume', cowId: '#VN-5519', text: 'Lượng thức ăn TMR tiêu thụ giảm 70%, thời gian tiếp cận máng < 45 phút.', level: 'warn' }
  ]);

  // External sync từ Sumo Admin
  useEffect(() => {
    const handleSelectCameraEvent = (e: any) => {
      const detail = e.detail;
      if (!detail) return;
      if (detail.cowId) {
        const found = healthAlerts.find(a => a.cowId.includes(detail.cowId) || detail.cowId.includes(a.cowId));
        if (found) {
          setSelectedAlertId(found.id);
          setSelectedCamId(found.camId);
        }
      }
      if (detail.camId) {
        setSelectedCamId(detail.camId);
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
    const norm = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const found = CAMERA_FEEDS.find(c => c.id === selectedCamId || norm(c.id) === norm(selectedCamId));
    if (found) return found;
    return {
      id: selectedCamId,
      title: `Camera Quản Trị Ép Chiếu: ${selectedCamId}`,
      streamUrl: 'http://localhost:8090/video_feed',
      posterUrl: '/media/demo_pose_cow.jpg',
      resolution: '2688×1520',
      fps: '30.0 FPS',
      latency: '15ms',
      aiBadge: 'Admin Master Stream'
    };
  }, [selectedCamId]);

  // Real Camera Live Ingestion (:8090)
  const [realCamInfo, setRealCamInfo] = useState<{
    code: string;
    name: string;
    url: string;
    is_real_camera: boolean;
    current_fps?: number;
    active_cows?: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const checkLiveCam = async () => {
      try {
        const res = await fetch('http://localhost:8090/api/camera/status', {
          signal: AbortSignal.timeout(1200)
        });
        if (res.ok && active) {
          const data = await res.json();
          setRealCamInfo(data);
        }
      } catch {
        // Backend might not be ready yet
      }
    };
    checkLiveCam();
    const interval = setInterval(checkLiveCam, 3000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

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
        camId: 'HỆ THỐNG',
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

  const handleAlertItemClick = (item: HealthAlertItem) => {
    setSelectedAlertId(item.id);
    setSelectedCamId(item.camId);
    const isMilking = item.barnId === 'ROTARY' || item.barnName.toLowerCase().includes('mâm xoay') || item.barnName.toLowerCase().includes('rotary') || item.camId.startsWith('CAM V-') || item.camId.startsWith('m-cam');
    const targetTab = isMilking ? 'milking_barn' : 'housing_barn';
    
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('cow_pending_jump', JSON.stringify({
        camId: item.camId,
        cowId: item.cowId,
        barnId: item.barnId,
        barnType: isMilking ? 'milking' : 'housing'
      }));
    }

    onNavigateToTab(targetTab);

    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('cow_select_camera', {
        detail: {
          camId: item.camId,
          cowId: item.cowId,
          barnId: item.barnId,
          barnType: isMilking ? 'milking' : 'housing'
        }
      }));
    }, 60);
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

  // =========================================================================
  // GIAO DIỆN ĐIỀU HÀNH THỜI GIAN THỰC (DARK ENTERPRISE IOC DASHBOARD)
  // Thiết kế chuẩn công nghiệp: Viền mỏng 1px, font kỹ thuật số, màu sắc tiết chế
  // =========================================================================
  const renderSimpleMode = () => {
    return (
      <div className="flex-1 flex flex-col gap-3.5 animate-in fade-in duration-200 pb-6">
        {/* 1. EXECUTIVE TELEMETRY RIBBON (DẢI SỐ LIỆU CHỈ SỐ CAO CẤP) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
          {/* Cell 1: Đàn Bò Hoạt Động */}
          <div className={`p-3.5 rounded-lg border transition ${isLight ? 'bg-white border-slate-200 shadow-2xs' : 'bg-[#0e1014] border-white/[0.08] shadow-sm'}`}>
            <div className="flex items-center justify-between mb-1.5">
              <span className={`text-[11px] font-mono uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                Tổng Đàn Giám Sát
              </span>
              <span className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-medium ${isLight ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}`}>
                99.7% ỔN ĐỊNH
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className={`text-2xl lg:text-3xl font-extrabold font-mono tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                1,835
              </span>
              <span className={`text-xs font-mono ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>/ 1,840 con</span>
            </div>
            <div className={`mt-2 text-xs flex items-center gap-1.5 ${isLight ? 'text-emerald-700 font-medium' : 'text-emerald-400'}`}>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span className="text-[11.5px]">Chu kỳ ăn ngủ & nhai lại đạt chuẩn</span>
            </div>
          </div>

          {/* Cell 2: Cần Can Thiệp Lâm Sàng */}
          <div 
            onClick={() => setSelectedCategory('lameness')}
            className={`p-3.5 rounded-lg border transition cursor-pointer ${
              selectedCategory === 'lameness'
                ? (isLight ? 'border-rose-500 bg-rose-50/50 ring-1 ring-rose-500' : 'border-rose-500/80 bg-rose-500/10 ring-1 ring-rose-500/50')
                : isLight ? 'bg-white border-slate-200 hover:border-rose-300 shadow-2xs' : 'bg-[#0e1014] border-white/[0.08] hover:border-rose-500/40 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className={`text-[11px] font-mono uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                Cần Khám Lâm Sàng
              </span>
              <span className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-bold flex items-center gap-1 ${isLight ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                3 CA ƯU TIÊN
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl lg:text-3xl font-extrabold font-mono tracking-tight text-rose-500">
                3
              </span>
              <span className={`text-xs font-mono ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>con cần can thiệp</span>
            </div>
            <div className="mt-2 text-xs text-rose-500 flex items-center gap-1.5 font-medium">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[11.5px] truncate">2 Đau móng chân (Độ 3) · 1 Sốt 39.9°C</span>
            </div>
          </div>

          {/* Cell 3: Phát Hiện Động Dục */}
          <div 
            onClick={() => setSelectedCategory('estrus')}
            className={`p-3.5 rounded-lg border transition cursor-pointer ${
              selectedCategory === 'estrus'
                ? (isLight ? 'border-amber-500 bg-amber-50/50 ring-1 ring-amber-500' : 'border-amber-500/80 bg-amber-500/10 ring-1 ring-amber-500/50')
                : isLight ? 'bg-white border-slate-200 hover:border-amber-300 shadow-2xs' : 'bg-[#0e1014] border-white/[0.08] hover:border-amber-500/40 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className={`text-[11px] font-mono uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                Phát Hiện Lên Giống
              </span>
              <span className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-bold flex items-center gap-1 ${isLight ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'}`}>
                <Clock className="w-3 h-3" />
                GIỜ VÀNG
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl lg:text-3xl font-extrabold font-mono tracking-tight text-amber-400">
                2
              </span>
              <span className={`text-xs font-mono ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>con đang lên giống</span>
            </div>
            <div className="mt-2 text-xs text-amber-400/90 flex items-center gap-1.5 font-medium">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[11.5px] truncate">Cửa sổ phối tối ưu trước 18:00 chiều</span>
            </div>
          </div>

          {/* Cell 4: Sản Lượng Sữa */}
          <div className={`p-3.5 rounded-lg border transition ${isLight ? 'bg-white border-slate-200 shadow-2xs' : 'bg-[#0e1014] border-white/[0.08] shadow-sm'}`}>
            <div className="flex items-center justify-between mb-1.5">
              <span className={`text-[11px] font-mono uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                Năng Suất Sữa Hôm Nay
              </span>
              <span className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-medium ${isLight ? 'bg-sky-50 text-sky-700 border border-sky-200' : 'bg-sky-500/10 text-sky-400 border border-sky-500/20'}`}>
                ĐẠT CHUẨN
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className={`text-2xl lg:text-3xl font-extrabold font-mono tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                22.5
              </span>
              <span className={`text-xs font-mono ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>Lít / con / ngày</span>
            </div>
            <div className={`mt-2 text-xs flex items-center gap-1.5 ${isLight ? 'text-sky-700 font-medium' : 'text-sky-400/90'}`}>
              <Activity className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[11.5px] truncate">Tổng 40,800 L · Ca 1: 11.3L / Ca 2: 11.2L</span>
            </div>
          </div>
        </div>

        {/* 2. MAIN 2-COLUMN SECTION: CLINICAL TRIAGE QUEUE (TRÁI) & TACTICAL CAMERA (PHẢI) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 flex-1 items-start">
          
          {/* CỘT TRÁI (7 COLS): HÀNG ĐỢI PHÂN LOẠI LÂM SÀNG & BỆNH ÁN ĐIỆN TỬ */}
          <div className={`lg:col-span-7 rounded-lg border p-4 flex flex-col gap-3.5 ${isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#0e1014] border-white/[0.08] shadow-sm'}`}>
            {/* Header danh sách */}
            <div className={`flex flex-wrap items-center justify-between border-b pb-3 ${isLight ? 'border-slate-200' : 'border-white/[0.08]'} gap-2`}>
              <div>
                <h2 className={`text-sm font-bold font-mono tracking-tight uppercase flex items-center gap-2 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  <AlertTriangle className="w-4 h-4 text-rose-500" />
                  <span>Hàng Đợi Phân Loại Lâm Sàng (Clinical Triage Queue)</span>
                </h2>
                <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                  Phát hiện tự động qua thị giác AI · Nhấp vào hồ sơ để định vị camera tương ứng
                </p>
              </div>

              {/* Lọc nhanh danh mục dạng phím dẹt kỹ thuật */}
              <div className={`flex items-center p-0.5 rounded border text-xs font-mono ${isLight ? 'bg-slate-100 border-slate-200' : 'bg-black/40 border-white/[0.08]'}`}>
                {[
                  { id: 'all', label: 'Tất cả (5)' },
                  { id: 'lameness', label: 'Què chân (2)' },
                  { id: 'estrus', label: 'Động dục (2)' },
                  { id: 'behavior', label: 'Khác (1)' }
                ].map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id as any)}
                    className={`px-2.5 py-1 rounded text-xs transition cursor-pointer font-medium ${
                      selectedCategory === cat.id
                        ? (isLight ? 'bg-white text-slate-900 shadow-xs border border-slate-200 font-bold' : 'bg-white/15 text-white border border-white/20 shadow-xs font-bold')
                        : (isLight ? 'text-slate-600 hover:text-slate-900' : 'text-neutral-400 hover:text-neutral-200')
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Danh sách các ca bệnh */}
            <div className="space-y-2.5 overflow-y-auto max-h-[580px] pr-1">
              {filteredAlerts.length === 0 ? (
                <div className={`p-8 text-center rounded-lg border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-white/[0.02] border-white/5'}`}>
                  <ShieldCheck className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <div className={`text-sm font-bold font-mono ${isLight ? 'text-slate-800' : 'text-white'}`}>KHÔNG CÓ CA CẢNH BÁO NÀO</div>
                  <div className="text-xs text-neutral-400 mt-1">100% bò trong nhóm kiểm tra đều khỏe mạnh bình thường</div>
                  <button
                    onClick={() => setSelectedCategory('all')}
                    className="mt-3 text-xs text-sky-400 hover:underline font-mono cursor-pointer"
                  >
                    Quay lại xem tất cả &gt;
                  </button>
                </div>
              ) : (
                filteredAlerts.map(item => {
                  const isSelected = selectedAlertId === item.id;
                  const isResolved = item.status === 'resolved';
                  const isSevere = item.type === 'lameness' || (item.details.bodyTemp !== undefined && item.details.bodyTemp >= 39.5);

                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        setSelectedAlertId(item.id);
                        setSelectedCamId(item.camId);
                      }}
                      className={`p-3 rounded-lg border transition-all cursor-pointer flex flex-col gap-2 relative ${
                        isSelected
                          ? (isLight ? 'bg-blue-50/50 border-blue-500 shadow-xs border-l-4 border-l-blue-600' : 'bg-[#131720] border-blue-500/60 shadow-md border-l-4 border-l-blue-500')
                          : isResolved
                          ? (isLight ? 'bg-slate-50 border-slate-200 opacity-60' : 'bg-white/[0.02] border-white/5 opacity-50')
                          : (isLight ? 'bg-white hover:bg-slate-50/80 border-slate-200 shadow-2xs' : 'bg-[#111317] hover:bg-white/[0.04] border-white/[0.08] shadow-xs')
                      }`}
                    >
                      {/* Hàng 1: Badge tình trạng, Mã số bò, Vị trí chuồng */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {isResolved ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>ĐÃ XỬ LÝ</span>
                            </span>
                          ) : isSevere ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-red-500/15 text-red-400 border border-red-500/30 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                              <span>CẦN KHÁM GẤP</span>
                            </span>
                          ) : item.type === 'estrus' ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                              <span>ĐỘNG DỤC</span>
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-sky-500/15 text-sky-400 border border-sky-500/30 flex items-center gap-1">
                              <span>THEO DÕI</span>
                            </span>
                          )}

                          <span className={`text-sm font-bold font-mono tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                            BÒ #{item.cowId}
                          </span>
                        </div>

                        <div className={`text-xs flex items-center gap-2 ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
                          <span className={`font-mono text-[11px] px-2 py-0.5 rounded border ${isLight ? 'bg-slate-100 text-slate-800 border-slate-200' : 'bg-white/[0.04] text-neutral-300 border-white/10'}`}>
                            📍 {item.barnName.split('(')[0].trim()}
                          </span>
                          <span className="font-mono text-[11px] text-neutral-400">
                            {item.timestamp}
                          </span>
                        </div>
                      </div>

                      {/* Hàng 2: Mô tả chẩn đoán lâm sàng AI */}
                      <div className={`text-xs leading-relaxed font-sans ${isLight ? 'text-slate-700' : 'text-neutral-300'}`}>
                        {item.type === 'lameness' ? (
                          <div className="flex items-start gap-1.5 text-rose-600 dark:text-rose-400">
                            <span className="font-semibold shrink-0">Chẩn đoán dáng đi:</span>
                            <span>Bò đi khập khiễng, lưng cong khi bước đi. Nghi viêm kẽ móng hoặc dập móng chân sau, cần đưa vào giá gọt móng.</span>
                          </div>
                        ) : item.type === 'estrus' ? (
                          <div className="flex items-start gap-1.5 text-amber-600 dark:text-amber-400">
                            <span className="font-semibold shrink-0">Hành vi động dục:</span>
                            <span>Nhận diện nhảy đè liên tục & đứng yên chịu đực. Cửa sổ gieo tinh nhân tạo tối ưu trước 18:00 chiều nay.</span>
                          </div>
                        ) : item.details.bodyTemp && item.details.bodyTemp >= 39.5 ? (
                          <div className="flex items-start gap-1.5 text-rose-600 dark:text-rose-400">
                            <span className="font-semibold shrink-0">Thân nhiệt bất thường:</span>
                            <span>Nhiệt độ cao {item.details.bodyTemp}°C (chuẩn 38.5°C). Nghi sốt cấp tính hoặc căng viêm bầu vú, cần cặp nhiệt độ kiểm tra.</span>
                          </div>
                        ) : (
                          <span>{item.title}</span>
                        )}
                      </div>

                      {/* Hàng 3: Các nút hành động tối giản (Ghost & Minimalist Action Buttons) */}
                      <div className={`flex items-center justify-between pt-2 border-t mt-0.5 ${isLight ? 'border-slate-200' : 'border-white/[0.06]'}`}>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedAlertId(item.id);
                              setSelectedCamId(item.camId);
                              if (onDispatchAction) onDispatchAction(`Đang xem camera Bò #${item.cowId}`);
                            }}
                            className={`px-2.5 py-1 rounded text-xs font-mono transition cursor-pointer flex items-center gap-1.5 border ${
                              isSelected
                                ? 'bg-blue-600/20 text-blue-300 border-blue-500/50 font-semibold'
                                : isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200' : 'bg-white/[0.03] hover:bg-white/[0.08] text-neutral-300 border-white/10'
                            }`}
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>{isSelected ? 'Đang Chiếu Cam' : 'Xem Cam Này'}</span>
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onDispatchAction) onDispatchAction(`Đã gửi thông báo cho Bác sĩ Thú y kiểm tra Bò #${item.cowId}`);
                            }}
                            className={`px-2.5 py-1 rounded text-xs font-mono transition cursor-pointer flex items-center gap-1.5 border ${
                              isLight ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border-rose-200' : 'bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 border-rose-500/30'
                            }`}
                          >
                            <Stethoscope className="w-3.5 h-3.5" />
                            <span>Báo Thú Y</span>
                          </button>
                        </div>

                        {!isResolved ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleResolveAlert(item.id, item.cowId);
                            }}
                            className={`px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1 transition cursor-pointer ${
                              isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100' : 'text-neutral-400 hover:text-white hover:bg-white/5'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Đánh Dấu Xong</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-emerald-400 font-mono flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Đã xử lý lúc {item.resolvedAt || 'hôm nay'}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* CỘT PHẢI (5 COLS): MÀN HÌNH TÁC CHIẾN CAMERA & BÀN PHÍM CHUYỂN KÊNH */}
          <div className={`lg:col-span-5 rounded-lg border p-4 flex flex-col gap-3.5 ${isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#0e1014] border-white/[0.08] shadow-sm'}`}>
            {/* Header Camera */}
            <div className={`flex items-center justify-between border-b pb-3 ${isLight ? 'border-slate-200' : 'border-white/[0.08]'}`}>
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <h2 className={`text-sm font-bold font-mono tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    {currentCamera.id} · {currentCamera.title.split('(')[0]}
                  </h2>
                </div>
                <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                  Mục tiêu theo dõi: {currentAlert ? `Bò #${currentAlert.cowId} (${currentAlert.barnName.split('(')[0].trim()})` : currentCamera.title}
                </p>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10.5px] font-mono border ${isLight ? 'bg-slate-100 text-slate-700 border-slate-200' : 'bg-white/[0.03] text-neutral-300 border-white/10'}`}>
                1080P · 30 FPS · RTSP
              </span>
            </div>

            {/* Khung Video Camera Kỹ thuật số */}
            <div className="relative rounded-lg overflow-hidden bg-black aspect-video border border-white/10 shadow-inner flex items-center justify-center">
              {(realCamInfo?.is_real_camera || currentCamera.streamUrl.includes('8090') || currentCamera.streamUrl.includes('video_feed')) ? (
                <>
                  <img
                    src="http://localhost:8090/video_feed"
                    alt="Live AI Camera Feed"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 left-2 px-2.5 py-1 rounded bg-black/85 backdrop-blur-xs border border-amber-500/50 text-[10px] font-mono text-white flex items-center gap-1.5 shadow">
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                    <span className="font-bold text-amber-300">ADMIN LIVE STREAM // {currentCamera.id}</span>
                  </div>
                  <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/75 border border-white/10 text-[10px] font-mono text-emerald-400">
                    GPU AI: {realCamInfo?.current_fps ? `${realCamInfo.current_fps.toFixed(1)} FPS` : '30 FPS'}
                  </div>
                  <div className="absolute bottom-2 left-2 right-2 px-2.5 py-1.5 rounded bg-black/85 backdrop-blur-xs border border-white/10 flex items-center justify-between text-xs text-white">
                    <span className="font-mono text-xs">{currentCamera.title}</span>
                    <span className="text-emerald-400 font-mono text-[10.5px]">AI REALTIME // TRỰC TIẾP TỪ ADMIN</span>
                  </div>
                </>
              ) : (
                <>
                  <video
                    key={currentCamera.streamUrl + selectedAlertId}
                    src={currentCamera.streamUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 left-2 px-2 py-1 rounded bg-black/70 backdrop-blur-xs border border-white/10 text-[10px] font-mono text-neutral-300 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>RTSP STREAM // AI VISION ACTIVE</span>
                  </div>
                  <div className="absolute bottom-2 left-2 right-2 px-2.5 py-1.5 rounded bg-black/80 backdrop-blur-xs border border-white/10 flex items-center justify-between text-xs text-white">
                    <span className="font-mono text-xs">{currentCamera.title}</span>
                    <span className="text-emerald-400 font-mono text-[10.5px]">AI TRACKING // 9.4ms</span>
                  </div>
                </>
              )}
            </div>

            {/* Bàn Phím Ma Trận Chuyển Kênh Camera */}
            <div className="space-y-1.5 pt-1">
              <label className={`text-[11px] font-mono uppercase tracking-wider block ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
                Ma Trận Chuyển Kênh Camera Chuồng:
              </label>
              <div className="grid grid-cols-2 gap-2">
                {CAMERA_FEEDS.map(cam => {
                  const isCamActive = selectedCamId === cam.id;
                  return (
                    <button
                      key={cam.id}
                      onClick={() => setSelectedCamId(cam.id)}
                      className={`px-2.5 py-2 rounded text-xs text-left truncate transition cursor-pointer border font-mono ${
                        isCamActive
                          ? (isLight ? 'bg-blue-50 border-blue-500 text-blue-900 font-bold shadow-xs' : 'bg-blue-600/20 border-blue-500/60 text-white font-bold shadow-xs')
                          : isLight ? 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200' : 'bg-white/[0.03] hover:bg-white/[0.07] text-neutral-300 border-white/[0.08]'
                      }`}
                      title={cam.title}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[11px]">{cam.id}</span>
                        {isCamActive && <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />}
                      </div>
                      <div className="text-[10px] truncate opacity-85 mt-0.5">{cam.title.split('(')[0]}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Lối Tắt Điều Hành (Executive Action Bars - Thay thế nút xanh neon cũ) */}
            <div className={`pt-2 border-t space-y-2 mt-auto ${isLight ? 'border-slate-200' : 'border-white/[0.08]'}`}>
              <button
                onClick={() => onNavigateToTab('housing_barn')}
                className={`w-full py-2.5 px-3 rounded-lg text-xs font-mono font-semibold transition flex items-center justify-center gap-2 cursor-pointer border ${
                  isLight ? 'bg-slate-900 hover:bg-slate-800 text-white shadow-xs border-slate-900' : 'bg-white/10 hover:bg-white/15 text-white border-white/20 shadow-xs'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>Mở Sơ Đồ Toàn Cảnh Chuồng Nuôi (166m)</span>
              </button>

              <button
                onClick={() => onNavigateToTab('cow_health')}
                className={`w-full py-2 px-3 rounded-lg text-xs font-mono transition flex items-center justify-center gap-2 cursor-pointer border ${
                  isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300' : 'bg-white/[0.03] hover:bg-white/[0.07] text-neutral-300 hover:text-white border-white/[0.08]'
                }`}
              >
                <Stethoscope className="w-3.5 h-3.5" />
                <span>Xem Sổ Khám Bệnh Đàn Bò (Chi Tiết)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`flex-1 flex flex-col h-full overflow-y-auto select-none font-sans px-4 py-3 lg:px-5 lg:py-3.5 gap-2.5 relative ${isLight ? "bg-[#f0f2f5] text-slate-800" : "bg-[#0a0a0a] text-neutral-200 selection:bg-neutral-800 selection:text-white"}`}>
      
      {/* ========================================================================= */}
      {/* EXECUTIVE HEADER: MONOCHROME WITH SEMANTIC STATUS                         */}
      {/* ========================================================================= */}
      <div className="flex items-center justify-between pb-1 shrink-0">
        <div className="flex items-baseline gap-3">
          <h1 className={`text-xl font-bold tracking-tight font-sans flex items-center gap-2 ${isLight ? "text-slate-900" : "text-white"}`}>
            <Activity className={`w-5 h-5 ${isLight ? "text-slate-900" : "text-white"}`} />
            <span>Tổng Quan Điều Hành Giám Sát Đàn Bò</span>
          </h1>
          <span className={`hidden md:inline-block text-xs font-mono ${isLight ? "text-slate-500" : "text-neutral-400"}`}>

            Hệ Thống Giám Sát Thị Giác AI · Trang Trại Bò Sữa
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          {/* Nút chuyển đổi Chế Độ Giám Sát Tác Chiến (IOC) vs Phân Tích Kỹ Thuật */}
          <div className={`flex items-center p-0.5 rounded-lg border text-xs font-mono ${isLight ? 'bg-slate-100 border-slate-300' : 'bg-[#14161a] border-white/10'}`}>
            <button
              onClick={() => {
                setDisplayMode('simple');
                if (typeof window !== 'undefined') localStorage.setItem('overview_display_mode', 'simple');
                if (onDispatchAction) onDispatchAction('Đã chuyển sang Bảng Điều Hành Tác Chiến');
              }}
              className={`px-3 py-1 rounded-md transition flex items-center gap-1.5 font-medium cursor-pointer ${
                displayMode === 'simple'
                  ? (isLight ? 'bg-white text-slate-900 shadow-xs font-bold border border-slate-200' : 'bg-white/15 text-white shadow-xs font-bold border border-white/20')
                  : (isLight ? 'text-slate-600 hover:text-slate-900' : 'text-neutral-400 hover:text-neutral-200')
              }`}
              title="Giao diện giám sát tác chiến thời gian thực, tinh gọn, chuẩn trung tâm điều hành"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Điều Hành (Tác Chiến)</span>
            </button>
            <button
              onClick={() => {
                setDisplayMode('detailed');
                if (typeof window !== 'undefined') localStorage.setItem('overview_display_mode', 'detailed');
                if (onDispatchAction) onDispatchAction('Đã chuyển sang Phân Tích Chuyên Sâu');
              }}
              className={`px-3 py-1 rounded-md transition flex items-center gap-1.5 font-medium cursor-pointer ${
                displayMode === 'detailed'
                  ? (isLight ? 'bg-white text-slate-900 shadow-xs font-bold border border-slate-200' : 'bg-white/15 text-white shadow-xs font-bold border border-white/20')
                  : (isLight ? 'text-slate-600 hover:text-slate-900' : 'text-neutral-400 hover:text-neutral-200')
              }`}
              title="Giao diện phân tích chuyên sâu 24h, phân bổ chuồng, chỉ số AI, nhật ký sự kiện"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Phân Tích (Kỹ Thuật)</span>
            </button>
          </div>

          <span className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md ${isLight ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-[#14161a] border-white/10 text-neutral-300"} border text-xs font-mono`}>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-400 font-semibold">RTSP LIVE · 30 FPS</span>
          </span>
        </div>
      </div>

      {displayMode === 'simple' ? (
        renderSimpleMode()
      ) : (
        <>
      {/* ========================================================================= */}
      {/* 5.A. EXECUTIVE KPI BAR (BIỂU ĐỒ TRÒN DONUT TRỰC QUAN & THÔNG SỐ RÕ NÉT)   */}
      {/* ========================================================================= */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
        
        {/* Card 1: Total Herd */}
        <div 
          onClick={() => handleSelectCategory('all')}
          className={`p-3.5 sm:p-4 rounded-xl transition cursor-pointer flex flex-col justify-between shadow-2xs min-h-[178px] ${
            selectedCategory === 'all' 
              ? (isLight ? 'bg-slate-50 border-emerald-500 shadow-xs ring-2 ring-emerald-500/30' : 'bg-[#1a1c24] border-white/50 shadow-[0_0_20px_rgba(255,255,255,0.08)] ring-1 ring-white/30')
              : (isLight ? 'bg-white border-slate-200 hover:border-slate-300' : 'bg-[#131418] border-[#22242c] hover:border-[#383d4a]')
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between text-xs mb-1">
            <span className={`font-semibold flex items-center gap-1.5 ${isLight ? 'text-slate-900' : 'text-neutral-200'}`}>
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
              <span>Tổng Đàn Quản Lý</span>
            </span>
            <span className={`px-2 py-0.5 rounded-md font-semibold font-mono text-[11px] tabular-nums ${isLight ? 'bg-emerald-50 border border-emerald-500/40 text-emerald-700' : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'}`}>
              99.2% Chuẩn
            </span>
          </div>

          {/* Main Visual: Donut + Detailed Metrics */}
          <div className="flex items-center gap-3.5 my-auto py-1">
            <KpiDonutChart
              segments={[
                { value: 71.7, color: '#10b981', label: 'Nuôi' },
                { value: 26.1, color: '#06b6d4', label: 'Vắt' },
                { value: 2.2, color: '#f43f5e', label: 'Cách ly' }
              ]}
              size={72}
              centerValue="1,840"
              centerLabel="CÁ THỂ"
              glowColor={isLight ? undefined : "rgba(16,185,129,0.3)"}
              isLight={isLight}
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between mb-1.5">
                <div className={`text-xl sm:text-2xl font-extrabold font-mono tracking-tight tabular-nums ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  1,840 <span className={`text-[11px] font-normal font-sans ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>bò</span>
                </div>
                <span className="text-xs text-rose-500 font-mono font-semibold tabular-nums">
                  {pendingCount} ca xử lý
                </span>
              </div>

              {/* Legend 2-Column Grid */}
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] font-mono">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  <span className={`truncate ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>Nuôi:</span>
                  <span className={`font-bold tabular-nums ${isLight ? 'text-slate-900' : 'text-white'}`}>1,320</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" />
                  <span className={`truncate ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>Vắt:</span>
                  <span className={`font-bold tabular-nums ${isLight ? 'text-slate-900' : 'text-white'}`}>480</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                  <span className={`truncate ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>Cách ly:</span>
                  <span className={`font-bold tabular-nums ${isLight ? 'text-rose-600' : 'text-rose-300'}`}>40</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                  <span className={`truncate ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>Sữa:</span>
                  <span className={`font-bold tabular-nums ${isLight ? 'text-slate-900' : 'text-white'}`}>22.5L</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className={`flex items-center justify-between text-[11px] font-mono pt-1.5 border-t mt-1 ${isLight ? 'border-slate-200 text-slate-500' : 'border-white/[0.06] text-neutral-400'}`}>
            <span>120 Camera AI Phủ Kín</span>
            <span className={isLight ? 'text-slate-700 font-medium' : 'text-neutral-300 font-medium'}>7 Phân Khu</span>
          </div>
        </div>

        {/* Card 2: Gait & Lameness */}
        <div 
          onClick={() => handleSelectCategory('lameness')}
          className={`p-3.5 sm:p-4 rounded-xl transition cursor-pointer flex flex-col justify-between shadow-2xs min-h-[178px] ${
            selectedCategory === 'lameness' 
              ? (isLight ? 'bg-rose-50 border-rose-500 shadow-xs ring-2 ring-rose-500/30' : 'bg-[#22161a] border-rose-500/60 shadow-[0_0_20px_rgba(244,63,94,0.15)] ring-1 ring-rose-500/40')
              : (isLight ? 'bg-white border-slate-200 hover:border-slate-300' : 'bg-[#131418] border-[#22242c] hover:border-[#383d4a]')
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between text-xs mb-1">
            <span className={`font-semibold flex items-center gap-1.5 ${isLight ? 'text-slate-900' : 'text-neutral-200'}`}>
              <span className="w-2 h-2 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" />
              <span>Khảo Sát Dáng Đi & Tật Móng</span>
            </span>
            <span className={`px-2 py-0.5 rounded-md font-semibold font-mono text-[11px] tabular-nums ${isLight ? 'bg-rose-50 border border-rose-500/40 text-rose-700' : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'}`}>
              Sprecher 1-5
            </span>
          </div>

          {/* Main Visual: Donut + Detailed Metrics */}
          <div className="flex items-center gap-3.5 my-auto py-1">
            <KpiDonutChart
              segments={[
                { value: 88.5, color: '#10b981', label: 'Bình thường' },
                { value: 10.9, color: '#eab308', label: 'Cần gọt' },
                { value: 0.6, color: '#f43f5e', label: 'Bệnh nặng' }
              ]}
              size={72}
              centerValue={`${lamenessCount}`}
              centerLabel="CA BỆNH"
              glowColor={isLight ? undefined : "rgba(244,63,94,0.3)"}
              isLight={isLight}
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between mb-1.5">
                <div className="text-xl sm:text-2xl font-extrabold font-mono tracking-tight text-rose-500 tabular-nums">
                  {lamenessCount} <span className={`text-[11px] font-normal font-sans ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>ca cần gọt móng</span>
                </div>
                <span className={`text-xs font-mono tabular-nums ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
                  1,829 bình thường
                </span>
              </div>

              {/* Sprecher Distribution Grid */}
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] font-mono">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  <span className={`truncate ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>Đ1:</span>
                  <span className={`font-bold tabular-nums ${isLight ? 'text-slate-900' : 'text-white'}`}>1,620</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-300 shrink-0" />
                  <span className={`truncate ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>Đ2:</span>
                  <span className={`font-bold tabular-nums ${isLight ? 'text-slate-900' : 'text-white'}`}>209</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                  <span className={`truncate ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>Đ3:</span>
                  <span className={`font-bold text-amber-500 tabular-nums`}>8</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                  <span className={`truncate ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>Đ4-5:</span>
                  <span className={`font-bold text-rose-500 tabular-nums`}>3 ca</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className={`flex items-center justify-between text-[11px] font-mono pt-1.5 border-t mt-1 ${isLight ? 'border-slate-200 text-slate-500' : 'border-white/[0.06] text-neutral-400'}`}>
            <span>Góc sống lưng TB: <strong className={isLight ? 'text-slate-800' : 'text-white'}>176°</strong></span>
            <span className="text-rose-500 font-semibold">Ca gù: 152° (Cũi KVK)</span>
          </div>
        </div>

        {/* Card 3: Posture & Rumination */}
        <div 
          onClick={() => handleSelectCategory('behavior')}
          className={`p-3.5 sm:p-4 rounded-xl transition cursor-pointer flex flex-col justify-between shadow-2xs min-h-[178px] ${
            selectedCategory === 'behavior' 
              ? (isLight ? 'bg-cyan-50 border-cyan-500 shadow-xs ring-2 ring-cyan-500/30' : 'bg-[#142028] border-cyan-500/60 shadow-[0_0_20px_rgba(6,182,212,0.15)] ring-1 ring-cyan-500/40')
              : (isLight ? 'bg-white border-slate-200 hover:border-slate-300' : 'bg-[#131418] border-[#22242c] hover:border-[#383d4a]')
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between text-xs mb-1">
            <span className={`font-semibold flex items-center gap-1.5 ${isLight ? 'text-slate-900' : 'text-neutral-200'}`}>
              <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400/50" />
              <span>Phân Bố Tư Thế & Vận Động</span>
            </span>
            <span className={`px-2 py-0.5 rounded-md font-semibold font-mono text-[11px] tabular-nums ${isLight ? 'bg-cyan-50 border border-cyan-500/40 text-cyan-700' : 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400'}`}>
              Thời Gian Thực
            </span>
          </div>

          {/* Main Visual: Donut + Detailed Metrics */}
          <div className="flex items-center gap-3.5 my-auto py-1">
            <KpiDonutChart
              segments={[
                { value: 62.0, color: '#06b6d4', label: 'Nhai lại' },
                { value: 22.0, color: '#eab308', label: 'Ăn TMR' },
                { value: 15.0, color: '#10b981', label: 'Đi lại' },
                { value: 1.0, color: '#f43f5e', label: 'Nằm lì' }
              ]}
              size={72}
              centerValue="62%"
              centerLabel="NHAI LẠI"
              glowColor={isLight ? undefined : "rgba(6,182,212,0.3)"}
              isLight={isLight}
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between mb-1.5">
                <div className="text-xl sm:text-2xl font-extrabold font-mono tracking-tight text-cyan-500 tabular-nums">
                  62% <span className={`text-[11px] font-normal font-sans ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>nhai lại</span>
                </div>
                <span className={`text-xs font-mono tabular-nums ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
                  22% ăn máng TMR
                </span>
              </div>

              {/* Behavior Metrics Grid */}
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] font-mono">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" />
                  <span className={`truncate ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>Nằm:</span>
                  <span className={`font-bold tabular-nums ${isLight ? 'text-slate-900' : 'text-white'}`}>1,140</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-yellow-400 shrink-0" />
                  <span className={`truncate ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>Ăn:</span>
                  <span className={`font-bold tabular-nums ${isLight ? 'text-slate-900' : 'text-white'}`}>405</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  <span className={`truncate ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>Đi:</span>
                  <span className={`font-bold tabular-nums ${isLight ? 'text-slate-900' : 'text-white'}`}>276</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                  <span className={`truncate ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>Lì:</span>
                  <span className={`font-bold text-rose-500 tabular-nums`}>19</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className={`flex items-center justify-between text-[11px] font-mono pt-1.5 border-t mt-1 ${isLight ? 'border-slate-200 text-slate-500' : 'border-white/[0.06] text-neutral-400'}`}>
            <span>Nhai lại TB: <strong className={isLight ? 'text-slate-800' : 'text-white'}>468p/ngày</strong></span>
            <span className="text-amber-500 font-semibold">Bỏ ăn máng: 2 ca</span>
          </div>
        </div>

        {/* Card 4: Estrus & Breeding */}
        <div 
          onClick={() => handleSelectCategory('estrus')}
          className={`p-3.5 sm:p-4 rounded-xl transition cursor-pointer flex flex-col justify-between shadow-2xs min-h-[178px] ${
            selectedCategory === 'estrus' 
              ? (isLight ? 'bg-amber-50 border-amber-500 shadow-xs ring-2 ring-amber-500/30' : 'bg-[#221c12] border-amber-500/60 shadow-[0_0_20px_rgba(245,158,11,0.15)] ring-1 ring-amber-500/40')
              : (isLight ? 'bg-white border-slate-200 hover:border-slate-300' : 'bg-[#131418] border-[#22242c] hover:border-[#383d4a]')
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between text-xs mb-1">
            <span className={`font-semibold flex items-center gap-1.5 ${isLight ? 'text-slate-900' : 'text-neutral-200'}`}>
              <span className="w-2 h-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />
              <span>Chu Kỳ Động Dục & Phối Tinh</span>
            </span>
            <span className={`px-2 py-0.5 rounded-md font-semibold font-mono text-[11px] tabular-nums ${isLight ? 'bg-amber-50 border border-amber-500/40 text-amber-700' : 'bg-amber-500/10 border border-amber-500/30 text-amber-400'}`}>
              Giờ Phối AM-PM
            </span>
          </div>

          {/* Main Visual: Donut + Detailed Metrics */}
          <div className="flex items-center gap-3.5 my-auto py-1">
            <KpiDonutChart
              segments={[
                { value: 20.0, color: '#f59e0b', label: 'Đỉnh nhảy' },
                { value: 60.0, color: '#eab308', label: 'Khung AM' },
                { value: 20.0, color: '#64748b', label: 'Sau phối' }
              ]}
              size={72}
              centerValue={`${estrusCount}`}
              centerLabel="NHẢY ĐỰC"
              glowColor={isLight ? undefined : "rgba(245,158,11,0.3)"}
              isLight={isLight}
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between mb-1.5">
                <div className="text-xl sm:text-2xl font-extrabold font-mono tracking-tight text-amber-500 tabular-nums">
                  {estrusCount} <span className={`text-[11px] font-normal font-sans ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>ca nhảy đè</span>
                </div>
                <span className={`text-xs font-mono font-medium ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
                  18/18 thẻ tai OCR
                </span>
              </div>

              {/* Breeding Window Grid */}
              <div className="space-y-1 text-[11px] font-mono">
                <div className="flex items-center justify-between">
                  <span className={isLight ? 'text-slate-600' : 'text-neutral-400'}>Đỉnh: 02h-05h & 14h-17h</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-amber-500 font-semibold">Khung phối: 14h - 18h30</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className={`flex items-center justify-between text-[11px] font-mono pt-1.5 border-t mt-1 ${isLight ? 'border-slate-200 text-slate-500' : 'border-white/[0.06] text-neutral-400'}`}>
            <span>Nhận diện thẻ tai: <strong className="text-emerald-500">Khớp 100%</strong></span>
            <span className={isLight ? 'text-slate-700 font-medium' : 'text-neutral-300 font-medium'}>CAM 09 & 12</span>
          </div>
        </div>

      </section>

      {/* ========================================================================= */}
      {/* 5.B. BARN SELECTOR MATRIX (MONOCHROME PILLS)                              */}
      {/* ========================================================================= */}
      <section className={`flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl border-2 border-[#28292f] shrink-0 shadow-sm ${isLight ? "bg-white text-slate-800" : "bg-[#141414] text-neutral-200"}`}>
        
        {/* Left: Barn Segmented Filter Pills */}
        <div className="flex items-center gap-1 overflow-x-auto text-xs font-medium py-0.5 scrollbar-none flex-nowrap">
          <button
            onClick={() => handleSelectBarn('ALL')}
            className={`px-3 py-1 rounded-md transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border ${
              selectedBarnId === 'ALL'
                ? (isLight ? 'bg-white text-emerald-800 font-bold border-2 border-emerald-600 shadow-md ring-1 ring-emerald-500/20' : 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-sm')
                : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs' : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#28292f] shadow-sm')
            }`}
          >
            <span>Tất cả phân vùng (1,840)</span>
            {pendingCount > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-xs font-semibold font-mono tabular-nums ${
                isLight ? 'bg-rose-100 text-rose-700 border border-rose-300' : 'bg-[#261214] text-rose-400 border border-rose-500/40'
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
                    ? (isLight ? 'bg-white text-emerald-800 font-bold border-2 border-emerald-600 shadow-md ring-1 ring-emerald-500/20' : 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-sm')
                    : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs' : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#28292f] shadow-sm')
                }`}
              >
                <span>{barn.shortCode}</span>
                {count > 0 ? (
                  <span className={`px-1.5 py-0.2 rounded-full text-xs font-semibold font-mono tabular-nums ${isLight ? 'bg-rose-100 text-rose-700 border border-rose-300' : 'bg-[#261214] text-rose-400 border border-rose-500/40'}`}>
                    {count}
                  </span>
                ) : (
                  <span className={`text-xs font-mono ${isSelected ? (isLight ? 'text-emerald-700 font-bold' : 'text-neutral-700') : (isLight ? 'text-slate-500' : 'text-neutral-400')}`}>
                    ({barn.cowCount})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Right Actions: Analytics Toggle & Open 2D Barn Layout */}
        <div className="flex items-center gap-2 ml-auto">
          <button
            onClick={() => setShowAnalyticsCharts(prev => !prev)}
            className={`px-3 py-1 rounded-md transition flex items-center gap-1.5 cursor-pointer text-xs font-mono border ${
              showAnalyticsCharts
                ? (isLight ? 'bg-white text-emerald-800 font-bold border-2 border-emerald-600 shadow-md ring-1 ring-emerald-500/20' : 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-sm')
                : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs' : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#28292f] shadow-sm')
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Biểu Đồ Số Lượng & Xu Hướng</span>
            {showAnalyticsCharts ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={handleJumpToHousingBarn}
            className={`px-3 py-1 rounded-md text-xs font-medium transition flex items-center gap-1.5 cursor-pointer shadow-sm border ${isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300" : "border-[#28292f] bg-[#666666] hover:bg-[#838B83] text-white"}`} 
            title="Chuyển đến sơ đồ camera chuồng nuôi"
          >
            <Video className={`w-3.5 h-3.5 ${isLight ? 'text-slate-800' : 'text-white'}`} />
            <span className="hidden sm:inline">Sơ Đồ Chuồng Nuôi (166m)</span>
            <ArrowUpRight className={`w-3.5 h-3.5 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`} />
          </button>
        </div>

      </section>

      {/* ========================================================================= */}
      {/* 5.B.2. BENTO ANALYTICS CHARTS: QUANTITY DISTRIBUTION & 24H AI TRENDS      */}
      {/* ========================================================================= */}
      {showAnalyticsCharts && (
        <section className={`grid grid-cols-1 lg:grid-cols-3 gap-2.5 rounded-xl border-2 border-[#28292f] p-3 shrink-0 items-stretch shadow-md ${isLight ? "bg-white text-slate-800" : "bg-[#141414] text-neutral-200"}`}>
          
          {/* ===================================================================== */}
          {/* BENTO CARD 1: PHÂN BỔ QUY MÔ & CÔNG SUẤT CHUỒNG TRẠI (1/3 COL)        */}
          {/* ===================================================================== */}
          <div className={`flex flex-col justify-between gap-2 p-3 rounded-lg border-2 border-[#28292f] h-full shadow-sm ${isLight ? "bg-slate-50/70 text-slate-800" : "bg-[#0f1013] text-white"}`}>
            {/* Header */}
            <div className={`flex items-center justify-between text-xs pb-2 border-b border-[#24252a] ${isLight ? "text-slate-900" : "text-white"}`}>

              <div className="flex items-center gap-1.5 font-semibold text-white">
                <BarChart3 className="w-3.5 h-3.5 text-white" />
                <span>Quy Mô & Công Suất Chuồng</span>
              </div>
              <span className="font-mono text-[11px] text-neutral-400 tabular-nums">
                1,840 / 2,050 con (89.8%)
              </span>
            </div>

            {/* 7 Barn Rows (Perfect Column Alignment) */}
            <div className="space-y-1.5 flex-1 justify-center flex flex-col py-0.5">
              {[
                { id: 'B142', name: 'Chuồng 01', type: 'Vắt 1', count: 420, cap: 450, alerts: 3 },
                { id: 'B089', name: 'Chuồng 02', type: 'Vắt 2', count: 415, cap: 450, alerts: 1 },
                { id: 'B012', name: 'Chuồng 03', type: 'Cạn sữa', count: 380, cap: 400, alerts: 1 },
                { id: 'B058', name: 'Chuồng 04', type: 'Hậu bị', count: 395, cap: 420, alerts: 0 },
                { id: 'B201', name: 'Chuồng 05', type: 'Mới đẻ', count: 212, cap: 250, alerts: 0 },
                { id: 'ROTARY', name: 'Mâm xoay 72', type: 'Vắt sữa', count: 450, cap: 450, alerts: 0 },
                { id: 'T-02', name: 'Cách ly T-02', type: 'Y tế', count: 18, cap: 30, alerts: 2 }
              ].map(barn => {
                const percent = Math.round((barn.count / barn.cap) * 100);
                const hasAlert = barn.alerts > 0;
                const isSelected = selectedBarnId === barn.id;
                return (
                  <div 
                    key={barn.id}
                    onClick={() => handleSelectBarn(barn.id)}
                    className={`flex items-center justify-between gap-2 px-2 py-1 rounded transition cursor-pointer text-[11px] font-mono ${
                      isSelected ? (isLight ? 'bg-white text-slate-900 shadow-2xs border border-slate-200' : 'bg-[#1e2026] text-white') : (isLight ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-[#16171d] text-neutral-300')
                    }`}
                    title={`Lọc phân vùng: ${barn.name} (${barn.type})`}
                  >
                    {/* Barn Name & Status Dot */}
                    <div className="w-24 shrink-0 flex items-center gap-1.5 min-w-0">
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        barn.alerts > 1 
                          ? 'bg-rose-500 animate-pulse' 
                          : barn.alerts === 1 
                            ? 'bg-amber-400' 
                            : 'bg-neutral-600'
                      }`} />
                      <span className="font-semibold text-neutral-200 truncate">{barn.name}</span>
                    </div>

                    {/* Progress Bar & Capacity % */}
                    <div className="flex-1 flex items-center gap-2 min-w-0">
                      <div className={`flex-1 h-2.5 rounded-full overflow-hidden ${isLight ? "bg-slate-200" : "bg-[#1c1d24]"}`}>

                        <div 
                          className={`h-full rounded-full transition-all duration-300 ${
                            isSelected ? 'bg-white' : hasAlert ? 'bg-neutral-300' : 'bg-neutral-500'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-[11px] text-neutral-400 tabular-nums shrink-0">
                        {percent}%
                      </span>
                    </div>

                    {/* Alert Badge & Cow Count (Fixed Columns) */}
                    <div className="shrink-0 flex items-center gap-2 justify-end">
                      {hasAlert ? (
                        <span className={`px-1.5 py-0.2 rounded font-bold text-[11px] tabular-nums shrink-0 ${isLight ? "bg-rose-50 border border-rose-300 text-rose-700" : "bg-[#241314] border border-rose-500/30 text-rose-400"}`}>

                          {barn.alerts} ca
                        </span>
                      ) : (
                        <span className={`px-1.5 py-0.2 rounded text-[11px] shrink-0 ${isLight ? "bg-slate-200 text-slate-600" : "bg-[#16171c] text-neutral-400"}`}>

                          0 ca
                        </span>
                      )}
                      <span className={`w-14 text-right font-bold tabular-nums text-[11px] shrink-0 ${isLight ? "text-slate-900" : "text-white"}`}>

                        {barn.count} con
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer Summary */}
            <div className={`pt-1.5 border-t flex items-center justify-between text-[11px] font-mono ${isLight ? "border-slate-200 text-slate-600" : "border-[#1f2127] text-neutral-400"}`}>

              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>7/7 Cụm Chuồng Hoạt Động</span>
              </span>
              <span>210 Chỗ Trống Khả Dụng</span>
            </div>
          </div>

          {/* ===================================================================== */}
          {/* BENTO CARD 2: DIỄN BIẾN CẢNH BÁO AI 24H VỚI TRỤC Y VÀ LƯỚI TỌA ĐỘ (1/3) */}
          {/* ===================================================================== */}
          <div className={`flex flex-col justify-between gap-2 p-3 rounded-lg border-2 border-[#28292f] h-full shadow-sm ${isLight ? "bg-slate-50/70 text-slate-800" : "bg-[#0f1013] text-white"}`}>
            {/* Header */}
            <div className={`flex items-center justify-between text-xs pb-2 border-b border-[#24252a] gap-1 ${isLight ? "text-slate-900" : "text-white"}`}>


              <div className="flex items-center gap-1.5 font-semibold text-white">
                <TrendingUp className="w-3.5 h-3.5 text-white" />
                <span>Diễn Biến Cảnh Báo AI 24h</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono">
                  <span className="flex items-center gap-1 text-rose-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    Đau móng
                  </span>
                  <span className="flex items-center gap-1 text-amber-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    Động dục
                  </span>
                  <span className="flex items-center gap-1 text-yellow-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
                    Sốt / Máng
                  </span>
                </div>
                {/* Info / Explanation toggle button */}
                <button
                  onClick={() => setShowChartExplanation(prev => !prev)}
                  title="Nhấn để xem giải thích quy luật sinh học & vận hành đàn theo giờ"
                  className={`px-1.5 py-0.5 rounded transition cursor-pointer border flex items-center gap-1 text-[11px] font-mono ${
                    showChartExplanation
                      ? (isLight ? 'bg-white text-emerald-800 border-2 border-emerald-600 font-bold shadow-sm' : 'bg-amber-500 text-white border-amber-500 font-bold shadow-sm')
                      : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-2xs' : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#28292f] shadow-sm')
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Giải thích</span>
                </button>
                {/* Fullscreen Zoom button */}
                <button
                  onClick={() => setIsChartModalOpen(true)}
                  title="Nhấn để phóng to toàn màn hình và xem sổ nhật ký 24h"
                  className={`p-1 rounded border transition cursor-pointer ${
                    isLight
                      ? "bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-2xs"
                      : "border-[#28292f] bg-[#666666] hover:bg-[#838B83] text-white shadow-sm"
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Explanation Drawer when info button is clicked */}
            {showChartExplanation && (
              <div className={`p-2.5 rounded-lg border text-[11px] space-y-1.5 animate-in fade-in duration-200 ${isLight ? "bg-amber-50/60 border-amber-300 text-slate-800" : "bg-[#14161c] border-amber-500/30 text-neutral-300"}`}>

                <div className="flex items-center justify-between font-semibold text-white border-b border-[#222530] pb-1">
                  <span className="flex items-center gap-1.5 text-amber-300">
                    <Info className="w-3.5 h-3.5" />
                    Giải Thích Quy Luật Phân Bổ Diễn Biến 24h
                  </span>
                  <button onClick={() => setShowChartExplanation(false)} className="text-neutral-400 hover:text-white text-xs">Đóng ✕</button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5 font-mono">
                  <div className={`p-1.5 rounded border ${isLight ? "bg-white border-slate-200 text-slate-800 shadow-2xs" : "bg-[#181a22] border-[#232632]"}`}>
                    <div className="text-amber-300 font-bold mb-0.5 font-sans">02:00 - 04:00 · Đỉnh Động Dục</div>
                    <div className="text-neutral-300 leading-relaxed text-[11px]">
                      Hành vi động dục thầm lặng (silent estrus) và phản xạ nhảy đè diễn ra mạnh nhất ban đêm khi chuồng tĩnh lặng và mát mẻ.
                    </div>
                  </div>
                  <div className={`p-1.5 rounded border ${isLight ? "bg-white border-slate-200 text-slate-800 shadow-2xs" : "bg-[#181a22] border-[#232632]"}`}>
                    <div className="text-rose-400 font-bold mb-0.5 font-sans">06:00 & 14:00 · Đỉnh Đau Móng</div>
                    <div className="text-neutral-300 leading-relaxed text-[11px]">
                      Khung giờ lùa đàn vắt sữa qua lối đi bê tông cứng, camera khảo sát dáng đi bộc lộ rõ nhất dáng đi khập khiễng (Sprecher 3–4).
                    </div>
                  </div>
                  <div className={`p-1.5 rounded border ${isLight ? "bg-white border-slate-200 text-slate-800 shadow-2xs" : "bg-[#181a22] border-[#232632]"}`}>
                    <div className="text-yellow-300 font-bold mb-0.5 font-sans">08:00 & 18:00 · Sốt & Bỏ Ăn</div>
                    <div className="text-neutral-300 leading-relaxed text-[11px]">
                      Sau giờ rải khẩu phần TMR tươi, camera đo máng phát hiện bò bỏ ăn, kết hợp camera nhiệt FLIR cảnh báo stress nhiệt trưa.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SVG 24h Area & Trend Chart with Unified Axes & Coordinates */}
            <div className="flex-1 flex flex-col justify-center py-1">
              <svg viewBox="0 0 445 178" className="w-full h-auto overflow-visible select-none">
                <defs>
                  <linearGradient id="roseGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="amberGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Y-Axis Grid Lines & Tick Labels (0, 2, 4, 6 ca) */}
                <line x1="36" y1="25" x2="430" y2="25" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                <text x="28" y="29" textAnchor="end" fill="#a3a3a3" fontSize="12" fontFamily="monospace">6</text>

                <line x1="36" y1="65" x2="430" y2="65" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                <text x="28" y="69" textAnchor="end" fill="#a3a3a3" fontSize="12" fontFamily="monospace">4</text>

                <line x1="36" y1="105" x2="430" y2="105" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                <text x="28" y="109" textAnchor="end" fill="#a3a3a3" fontSize="12" fontFamily="monospace">2</text>

                <line x1="36" y1="145" x2="430" y2="145" stroke="rgba(255,255,255,0.18)" />
                <text x="28" y="149" textAnchor="end" fill="#a3a3a3" fontSize="12" fontFamily="monospace">0</text>
                <text x="12" y="16" fill="#a3a3a3" fontSize="11" fontFamily="monospace">(ca)</text>

                {/* X-Axis Ticks & Hour Labels */}
                <line x1="36" y1="145" x2="36" y2="150" stroke="rgba(255,255,255,0.3)" />
                <text x="36" y="166" textAnchor="middle" fill="#a3a3a3" fontSize="12" fontFamily="monospace">00h</text>

                <line x1="101.7" y1="145" x2="101.7" y2="150" stroke="rgba(255,255,255,0.3)" />
                <text x="101.7" y="166" textAnchor="middle" fill="#a3a3a3" fontSize="12" fontFamily="monospace">04h</text>

                <line x1="167.3" y1="145" x2="167.3" y2="150" stroke="#ffffff" />
                <text x="167.3" y="166" textAnchor="middle" fill="#ffffff" fontWeight="bold" fontSize="12" fontFamily="monospace">08h</text>

                <line x1="233" y1="145" x2="233" y2="150" stroke="rgba(255,255,255,0.3)" />
                <text x="233" y="166" textAnchor="middle" fill="#a3a3a3" fontSize="12" fontFamily="monospace">12h</text>

                <line x1="298.7" y1="145" x2="298.7" y2="150" stroke="rgba(255,255,255,0.3)" />
                <text x="298.7" y="166" textAnchor="middle" fill="#a3a3a3" fontSize="12" fontFamily="monospace">16h</text>

                <line x1="364.3" y1="145" x2="364.3" y2="150" stroke="rgba(255,255,255,0.3)" />
                <text x="364.3" y="166" textAnchor="middle" fill="#a3a3a3" fontSize="12" fontFamily="monospace">20h</text>

                <line x1="430" y1="145" x2="430" y2="150" stroke="rgba(255,255,255,0.3)" />
                <text x="430" y="166" textAnchor="middle" fill="#a3a3a3" fontSize="12" fontFamily="monospace">24h</text>

                {/* Estrus Trend & Area */}
                <path
                  d="M 36 145 L 36.0 105.0 L 68.8 65.0 L 101.7 85.0 L 134.5 125.0 L 167.3 125.0 L 200.2 145.0 L 233.0 145.0 L 265.8 125.0 L 298.7 125.0 L 331.5 105.0 L 364.3 85.0 L 397.2 105.0 L 430.0 125.0 L 430 145 Z"
                  fill="url(#amberGradient)"
                />
                <path
                  d="M 36.0 105.0 L 68.8 65.0 L 101.7 85.0 L 134.5 125.0 L 167.3 125.0 L 200.2 145.0 L 233.0 145.0 L 265.8 125.0 L 298.7 125.0 L 331.5 105.0 L 364.3 85.0 L 397.2 105.0 L 430.0 125.0"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="2"
                />

                {/* Lameness Trend & Area */}
                <path
                  d="M 36 145 L 36.0 145.0 L 68.8 145.0 L 101.7 125.0 L 134.5 85.0 L 167.3 105.0 L 200.2 125.0 L 233.0 145.0 L 265.8 85.0 L 298.7 125.0 L 331.5 125.0 L 364.3 145.0 L 397.2 145.0 L 430.0 145.0 L 430 145 Z"
                  fill="url(#roseGradient)"
                />
                <path
                  d="M 36.0 145.0 L 68.8 145.0 L 101.7 125.0 L 134.5 85.0 L 167.3 105.0 L 200.2 125.0 L 233.0 145.0 L 265.8 85.0 L 298.7 125.0 L 331.5 125.0 L 364.3 145.0 L 397.2 145.0 L 430.0 145.0"
                  fill="none"
                  stroke="#f43f5e"
                  strokeWidth="2.2"
                />

                {/* Behavior & Bunk Trend (Dashed Gold Curve) */}
                <path
                  d="M 36.0 145.0 L 68.8 145.0 L 101.7 125.0 L 134.5 105.0 L 167.3 105.0 L 200.2 125.0 L 233.0 85.0 L 265.8 125.0 L 298.7 125.0 L 331.5 145.0 L 364.3 145.0 L 397.2 145.0 L 430.0 145.0"
                  fill="none"
                  stroke="#facc15"
                  strokeWidth="1.6"
                  strokeDasharray="4 2"
                />

                {/* Key Points */}
                <circle cx="68.8" cy="65.0" r="3.2" fill="#fbbf24" stroke="#ffffff" strokeWidth="0.8" />
                <circle cx="134.5" cy="85.0" r="3.2" fill="#f43f5e" stroke="#ffffff" strokeWidth="0.8" />
                <circle cx="233.0" cy="85.0" r="3.2" fill="#facc15" stroke="#ffffff" strokeWidth="0.8" />
                <circle cx="265.8" cy="85.0" r="3.2" fill="#f43f5e" stroke="#ffffff" strokeWidth="0.8" />

                {/* Current Time Cursor Line (08:42 -> x = 190.3) */}
                <line x1="190.3" y1="20" x2="190.3" y2="145" stroke={isLight ? "#64748b" : "#ffffff"} strokeWidth="1" strokeDasharray="2 2" opacity={isLight ? "0.8" : "0.6"} />
                <circle cx="190.3" cy="115" r="3.8" fill="#f43f5e" stroke={isLight ? "#ffffff" : "#ffffff"} strokeWidth="1.4" />

                {/* Anchored Callout Badge */}
                <rect x="145" y="2" width="92" height="17" rx="3" fill={isLight ? "#ffffff" : "#1c1d24"} stroke={isLight ? "#94a3b8" : "#444444"} strokeWidth={isLight ? "1.2" : "0.8"} />
                <text x="191" y="14" textAnchor="middle" fill={isLight ? "#0f172a" : "#ffffff"} fontSize="11" fontFamily="monospace" fontWeight="bold">
                  08:42 Hiện tại (2 ca)
                </text>
              </svg>
            </div>

            {/* Footer Summary with Rich Detailed Parameters */}
            <div className={`pt-2 border-t space-y-1.5 text-[11px] font-mono ${isLight ? "border-slate-200 text-slate-600" : "border-[#1f2127] text-neutral-400"}`}>

              <div className="grid grid-cols-4 gap-1 text-center">
                <div className={`p-1 rounded border shadow-2xs ${isLight ? "border-slate-200 bg-white text-slate-800" : "border-[#28292f] bg-[#666666]/20 text-white"}`}>

                  <div className="text-neutral-400 text-[11px]">TỔNG 24H</div>
                  <div className={`font-bold text-xs ${isLight ? "text-slate-900" : "text-white"}`}>39 ca</div>
                </div>
                <div className={`p-1 rounded border shadow-2xs ${isLight ? "border-slate-200 bg-white text-slate-800" : "border-[#28292f] bg-[#666666]/20 text-white"}`}>

                  <div className="text-rose-400 text-[11px]">ĐAU MÓNG</div>
                  <div className="text-rose-400 font-bold text-xs">11 ca (28%)</div>
                </div>
                <div className={`p-1 rounded border shadow-2xs ${isLight ? "border-slate-200 bg-white text-slate-800" : "border-[#28292f] bg-[#666666]/20 text-white"}`}>

                  <div className="text-amber-300 text-[11px]">ĐỘNG DỤC</div>
                  <div className="text-amber-300 font-bold text-xs">18 ca (46%)</div>
                </div>
                <div className={`p-1 rounded border shadow-2xs ${isLight ? "border-slate-200 bg-white text-slate-800" : "border-[#28292f] bg-[#666666]/20 text-white"}`}>

                  <div className="text-yellow-300 text-[11px]">SỐT/MÁNG</div>
                  <div className="text-yellow-300 font-bold text-xs">10 ca (26%)</div>
                </div>
              </div>
              <div className="flex items-center justify-between text-neutral-400 pt-0.5">
                <span>Tỷ lệ ban đêm (20h - 06h): <strong className="text-white">64.1%</strong></span>
                <span>Độ tin cậy AI: <strong className="text-emerald-400">98.6% mAP</strong></span>
              </div>
            </div>
          </div>

          {/* ===================================================================== */}
          {/* BENTO CARD 3: CHỈ SỐ THỊ GIÁC AI & TẦM SOÁT THỰC TẾ (1/3 COL)         */}
          {/* ===================================================================== */}
          <div className={`flex flex-col justify-between gap-2 p-3 rounded-lg border-2 border-[#28292f] h-full shadow-sm ${isLight ? "bg-slate-50/70 text-slate-800" : "bg-[#0f1013] text-white"}`}>
            {/* Header */}
            <div className={`flex items-center justify-between text-xs pb-2 border-b border-[#24252a] ${isLight ? "text-slate-900" : "text-white"}`}>


              <span className="font-semibold text-white">Chỉ Số Thị Giác AI & Tầm Soát</span>
              <span className={`font-mono text-[11px] font-bold px-1.5 py-0.2 rounded ${isLight ? "bg-emerald-50 border border-emerald-300 text-emerald-700" : "bg-emerald-950/40 border border-emerald-500/30 text-emerald-400"}`}>
                4 Cụm Edge AI 30 FPS
              </span>
            </div>

            {/* 4 Diagnostic Computer Vision Widgets (NO FABRICATED COLLAR METRICS) */}
            <div className="space-y-2 flex-1 justify-center flex flex-col py-0.5 text-[11px] font-mono">
              {/* Metric 1: Độ tin cậy nhận diện thẻ tai Ear Tag OCR 2.5K */}
              <div className={`p-2 rounded border border-[#28292f] flex flex-col gap-1 ${isLight ? "bg-white text-slate-800 shadow-2xs" : "bg-[#666666]/15 text-neutral-200"}`}>
                <div className="flex justify-between items-center">
                  <span className="text-neutral-300 font-medium font-sans">Độ Tin Cậy Thẻ Tai (Ear Tag OCR 2.5K)</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-emerald-400 font-bold tabular-nums">99.4%</span>
                    <span className="text-neutral-400">(1,829 / 1,840 con)</span>
                  </div>
                </div>
                <div className={`w-full h-2 rounded-full overflow-hidden relative ${isLight ? "bg-slate-200" : "bg-[#20222a]"}`}>

                  <div className="bg-emerald-400 h-full rounded-full transition-all duration-500" style={{ width: '99.4%' }} />
                </div>
                <div className="flex justify-between text-[11px] text-neutral-400 font-mono">
                  <span>Camera 2.5K cự ly 27m</span>
                  <span className="text-emerald-400 font-semibold">Khử chói phản quang đạt chuẩn</span>
                </div>
              </div>

              {/* Metric 2: Tầm soát dáng đi & tật móng */}
              <div className={`p-2 rounded border border-[#28292f] flex flex-col gap-1 ${isLight ? "bg-white text-slate-800 shadow-2xs" : "bg-[#666666]/15 text-neutral-200"}`}>
                <div className="flex justify-between items-center">
                  <span className="text-neutral-300 font-medium font-sans">Tầm Soát Dáng Đi & Tật Móng</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-rose-400 font-bold tabular-nums">11 ca cảnh báo</span>
                    <span className="text-neutral-400">/ 1,829 bình thường</span>
                  </div>
                </div>
                <div className={`w-full h-2 rounded-full overflow-hidden flex ${isLight ? "bg-slate-200" : "bg-[#20222a]"}`}>

                  <div className="bg-emerald-500 h-full" style={{ width: '99.4%' }} title="Bình thường (Điểm 1-2)" />
                  <div className="bg-rose-500 h-full" style={{ width: '0.6%' }} title="Cảnh báo (Điểm 3-4)" />
                </div>
                <div className="flex justify-between text-[11px] text-neutral-400 font-mono">
                  <span>Theo dõi góc cong sống lưng</span>
                  <span className="text-rose-400 font-medium">11 ca Sprecher &ge; 3.0</span>
                </div>
              </div>

              {/* Metric 3: Giám sát hành vi & động dục Mounting Vision */}
              <div className={`p-2 rounded border border-[#28292f] flex flex-col gap-1 ${isLight ? "bg-white text-slate-800 shadow-2xs" : "bg-[#666666]/15 text-neutral-200"}`}>
                <div className="flex justify-between items-center">
                  <span className="text-neutral-300 font-medium font-sans">Giám Sát Hành Vi & Động Dục</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-amber-300 font-bold tabular-nums">18 lượt phát hiện</span>
                    <span className={`px-1.5 py-0.2 rounded text-[11px] ${isLight ? "bg-amber-100 text-amber-800" : "bg-[#1e2026] text-amber-300"}`}>Khu chổi cọ CAM 09</span>
                  </div>
                </div>
                <div className={`w-full h-2 rounded-full overflow-hidden ${isLight ? "bg-slate-200" : "bg-[#20222a]"}`}>

                  <div className="bg-amber-400 h-full rounded-full transition-all duration-500" style={{ width: '85%' }} />
                </div>
                <div className="flex justify-between text-[11px] text-neutral-400 font-mono">
                  <span>Phát hiện nhảy đè & đứng yên</span>
                  <span className="text-amber-300">Cửa sổ phối giống 14h - 18h</span>
                </div>
              </div>

              {/* Metric 4: Thân nhiệt FLIR hồng ngoại & Máng ăn TMR */}
              <div className={`p-2 rounded border border-[#28292f] flex justify-between items-center ${isLight ? "bg-white text-slate-800 shadow-2xs" : "bg-[#666666]/15 text-neutral-200"}`}>
                <div className="flex flex-col gap-0.5">
                  <span className="text-neutral-300 font-medium font-sans text-xs">Thân Nhiệt IR & Máng Ăn TMR</span>
                  <span className="text-[11px] text-neutral-400">FLIR nhiệt trán + Camera 3D thể tích máng</span>
                </div>
                <div className="text-right font-mono">
                  <div className="text-yellow-300 font-bold tabular-nums text-xs">2 ca sốt &gt;39.5°C</div>
                  <div className="text-[11px] text-emerald-400">Máng ăn đầy 92.4%</div>
                </div>
              </div>
            </div>

            {/* Footer Summary */}
            <div className={`pt-1.5 border-t flex items-center justify-between text-[11px] font-mono ${isLight ? "border-slate-200 text-slate-600" : "border-[#1f2127] text-neutral-400"}`}>

              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>24 Camera RTSP Hoạt Động</span>
              </span>
              <span>Cập nhật: 08:42:15</span>
            </div>
          </div>

        </section>
      )}

      {/* ========================================================================= */}
      {/* 5.C & 5.D. MAIN WORKSPACE: CLINICAL QUEUE (40%) + RTSP & DOSSIER (60%)    */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 shrink-0 pb-8 min-h-[580px]">
        
        {/* ======================================================================= */}
        {/* 5.C. CLINICAL QUEUE (LEFT COLUMN - 7 COLS)                              */}
        {/* ======================================================================= */}
        <section className={`xl:col-span-7 flex flex-col rounded-xl border-2 p-3 gap-2 shadow-md min-h-[580px] ${isLight ? "bg-white text-slate-800 border-slate-200" : "bg-[#141414] text-neutral-200 border-[#28292f]"}`}>
          
          {/* Header & Sub-category Filter Tabs */}
          <div className={`flex flex-wrap items-center justify-between pb-2 border-b ${isLight ? "border-slate-200 text-slate-900" : "border-[#24252a] text-white"} gap-2`}>

            <div className="flex items-center gap-1.5">
              <Activity className={`w-3.5 h-3.5 ${isLight ? "text-emerald-600" : "text-white"}`} />
              <span className={`font-semibold text-xs ${isLight ? "text-slate-900" : "text-white"}`}>Hàng Đợi Ca Bệnh</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[11px] font-mono ${isLight ? "bg-slate-100 text-slate-700 border border-slate-200" : "bg-[#202020] text-neutral-300"}`}>

                {filteredAlerts.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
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
                    className={`px-2 py-0.5 rounded-md transition cursor-pointer text-[11px] border ${
                      selectedCategory === cat.id
                        ? (isLight ? 'bg-white text-emerald-800 font-bold border-2 border-emerald-600 shadow-md ring-1 ring-emerald-500/20' : 'bg-[#363636] text-white font-bold border border-[#838B83] shadow-sm')
                        : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs' : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#28292f] shadow-sm')
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* View Switcher: Cards vs Table */}
              <div className={`flex items-center p-0.5 rounded-md text-[11px] border ${isLight ? "bg-slate-100 border-slate-200 text-slate-700" : "bg-[#0e0e0e] border-[#262626] text-neutral-400"}`}>

                <button
                  onClick={() => setQueueViewMode('cards')}
                  title="Chế độ Thẻ Bento"
                  className={`p-1 rounded transition cursor-pointer ${
                    queueViewMode === 'cards'
                      ? (isLight ? 'bg-white text-slate-900 font-bold border border-slate-300 shadow-sm' : 'bg-[#363636] text-white font-bold border border-[#838B83] shadow-sm')
                      : (isLight ? 'text-slate-600 hover:text-slate-900' : 'bg-[#666666] hover:bg-[#838B83] text-white')
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setQueueViewMode('table')}
                  title="Chế độ Bảng Triage"
                  className={`p-1 rounded transition cursor-pointer ${
                    queueViewMode === 'table'
                      ? (isLight ? 'bg-white text-slate-900 font-bold border border-slate-300 shadow-sm' : 'bg-[#363636] text-white font-bold border border-[#838B83] shadow-sm')
                      : (isLight ? 'text-slate-600 hover:text-slate-900' : 'bg-[#666666] hover:bg-[#838B83] text-white')
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>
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
              className={`w-full rounded-md pl-8 pr-7 py-1 text-xs font-mono transition focus:outline-none border ${isLight ? "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-emerald-500 shadow-2xs" : "bg-[#0e0e0e] border-[#2a2a2a] text-white placeholder-neutral-500 focus:border-neutral-400"}`}
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-2 top-2 text-neutral-400 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Alert Queue Body */}
          <div className="flex-1 overflow-y-auto pr-0.5 scrollbar-thin min-h-[480px] max-h-[640px]">
            {filteredAlerts.length === 0 ? (
              <div className={`h-full flex flex-col items-center justify-center p-3 text-center rounded-lg border gap-1 ${isLight ? "bg-slate-50 border-slate-200 text-slate-800" : "bg-[#0e0e0e] border-[#222222]"}`}>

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
            ) : queueViewMode === 'cards' ? (
              /* ============================================================== */
              /* 1. MODERN BENTO TRIAGE FEED (NO CLICHÉ LEFT STRIPES)           */
              /* ============================================================== */
              <div className="space-y-2">
                {filteredAlerts.map(item => {
                  const isSelected = selectedAlertId === item.id;
                  const isResolved = item.status === 'resolved';
                  const isSevere = item.type === 'lameness' || (item.details.bodyTemp !== undefined && item.details.bodyTemp >= 39.5);
                  const isMilking = item.barnId === 'ROTARY' || item.barnName.toLowerCase().includes('mâm xoay') || item.barnName.toLowerCase().includes('rotary') || item.camId.startsWith('CAM V-') || item.camId.startsWith('m-cam');

                  const scoreColor = isSevere
                    ? 'text-rose-400'
                    : item.type === 'estrus'
                      ? 'text-amber-300'
                      : 'text-amber-400';

                  return (
                    <div
                      key={item.id}
                      onClick={() => handleAlertItemClick(item)}
                      className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                        isSelected
                          ? (isLight ? 'bg-emerald-50/70 border-emerald-500 shadow-xs text-slate-900 ring-1 ring-emerald-500/30' : 'bg-[#1e2026] border-[#444854] text-white')
                          : isResolved
                            ? (isLight ? 'bg-slate-100 border-slate-200 text-slate-400 opacity-60' : 'bg-[#101114] border-[#1d1f24] text-neutral-500 opacity-60')
                            : (isLight ? 'bg-slate-50/90 hover:bg-slate-100 border-slate-200 text-slate-800 shadow-2xs' : 'bg-[#15161a] hover:bg-[#1a1c21] border-[#25272e] hover:border-[#383a42] text-neutral-200')
                      }`}
                    >
                      {/* Top Header: Severity Pill + Cow ID + Barn + Time */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {/* Priority Pill */}
                          {isResolved ? (
                            <span className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold border ${isLight ? "bg-emerald-50 text-emerald-700 border-emerald-300" : "bg-[#162319] text-emerald-400 border border-emerald-500/30"}`}>
                              ĐÃ KHÁM
                            </span>
                          ) : isSevere ? (
                            <span className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold border flex items-center gap-1 ${isLight ? "bg-rose-50 text-rose-700 border-rose-300" : "bg-[#2a1416] text-rose-400 border border-rose-500/30"}`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                              <span>CẤP ĐỘ 4</span>
                            </span>
                          ) : item.type === 'estrus' ? (
                            <span className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold border flex items-center gap-1 ${isLight ? "bg-amber-50 text-amber-700 border-amber-300" : "bg-[#2b2413] text-amber-300 border border-amber-500/30"}`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                              <span>ĐỘNG DỤC</span>
                            </span>
                          ) : (
                            <span className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold border flex items-center gap-1 ${isLight ? "bg-amber-50/60 text-amber-800 border-amber-200" : "bg-[#262215] text-amber-400 border border-amber-500/30"}`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                              <span>GIÁM SÁT</span>
                            </span>
                          )}

                          {/* Cow ID */}
                          <span className={`font-bold font-mono text-xs tabular-nums tracking-tight flex items-center gap-1 ${isLight ? "text-slate-900" : "text-white"}`}>

                            {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            #{item.cowId}
                          </span>

                          {/* RFID */}
                          <span className="text-neutral-400 font-mono text-[11px] tabular-nums hidden sm:inline">
                            {item.rfidTag}
                          </span>
                        </div>

                        {/* Right: Barn Location Chip & Time */}
                        <div className="flex items-center gap-2 shrink-0 text-xs font-mono">
                          <span className={`px-1.5 py-0.5 rounded text-[11px] border ${isLight ? "bg-white text-slate-700 border-slate-200" : "bg-[#1f2025] text-neutral-300 border-[#2c2e35]"}`}>

                            {item.barnName.split('(')[0].trim()}
                          </span>
                          <span className="text-neutral-400 text-[11px] tabular-nums flex items-center gap-1">
                            <Clock className="w-3 h-3 text-neutral-500" />
                            <span>{item.timestamp}</span>
                          </span>
                        </div>
                      </div>

                      {/* Middle: Clinical Finding */}
                      <div className={`text-xs font-medium leading-snug ${isLight ? "text-slate-800" : "text-neutral-200"}`}>

                        {item.title}
                      </div>

                      {/* Bottom Footer: AI Telemetry Chips & Action Cue */}
                      <div className={`flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t text-xs ${isLight ? "border-slate-200" : "border-[#22242a]"}`}>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {/* Score Metric Chip */}
                          <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold border ${
                            isSevere
                              ? (isLight ? 'bg-rose-50 text-rose-700 border-rose-300' : 'bg-[#221315] text-rose-400 border-rose-500/30')
                              : item.type === 'estrus'
                                ? (isLight ? 'bg-amber-50 text-amber-700 border-amber-300' : 'bg-[#241e12] text-amber-300 border-amber-500/30')
                                : (isLight ? 'bg-amber-50/60 text-amber-800 border-amber-200' : 'bg-[#221d12] text-amber-400 border-amber-500/30')
                          }`}>
                            {item.scoreLabel}
                          </span>

                          {/* Camera / AI Source Chip */}
                          <span className={`px-1.5 py-0.5 rounded ${isLight ? "bg-slate-100 text-slate-700 border-slate-200" : "bg-[#18191d] text-neutral-400 border border-[#272930]"} text-[11px] font-mono border`}>
                            {item.camId} · {item.type === 'lameness' ? 'AI Dáng Đi 18 Khớp' : item.type === 'estrus' ? 'AI Hành Vi' : 'Thân Nhiệt IR'}
                          </span>
                        </div>

                        {/* Action Status Cue */}
                        <div className="flex items-center gap-2 text-[11px] font-mono">
                          {isResolved ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleReopenAlert(item.id, item.cowId);
                              }}
                              className="text-emerald-400 hover:text-white flex items-center gap-1 transition cursor-pointer"
                              title="Bấm để mở lại ca theo dõi"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Đã xử lý</span>
                            </button>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleResolveAlert(item.id, item.cowId);
                                }}
                                className={`px-1.5 py-0.5 rounded ${isLight ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300" : "bg-[#1f221e] hover:bg-emerald-950/60 text-emerald-400 border-emerald-500/30"} border flex items-center gap-1 transition cursor-pointer`}
                                title="Xác nhận đã xử lý tại chuồng"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Xử lý</span>
                              </button>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAlertItemClick(item);
                                }}
                                className={`px-2 py-0.5 rounded ${isLight ? "bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-2xs" : "bg-[#1e2026] hover:bg-white hover:text-black text-neutral-200 border-[#2e313c]"} border flex items-center gap-1 transition cursor-pointer font-medium`}
                                title={isMilking ? "Xem trực tiếp camera tại Chuồng Vắt Sữa [03]" : "Xem trực tiếp camera tại Chuồng Nuôi [02]"}
                              >
                                <span>{isMilking ? 'Xem vắt sữa [03]' : 'Xem chuồng [02]'}</span>
                                <ArrowUpRight className="w-3 h-3 text-neutral-400 group-hover:text-black" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* ============================================================== */
              /* 2. DENSE INDUSTRIAL TRIAGE LEDGER (TABLE MODE)                 */
              /* ============================================================== */
              <div className="rounded-lg overflow-hidden border-2 border-[#28292f] divide-y divide-[#24252a] bg-white shadow-sm">

                {/* Table Header */}
                <div className="grid grid-cols-12 gap-2 px-2.5 py-1.5 text-[11px] font-mono font-semibold uppercase bg-[#666666] text-white border-b border-[#24252a] shadow-xs">

                  <div className="col-span-4">Mã Bò / Cấp Độ</div>
                  <div className="col-span-5">Chẩn Đoán Lâm Sàng</div>
                  <div className="col-span-3 text-right">Chỉ Số & Giờ</div>
                </div>

                {/* Table Rows */}
                {filteredAlerts.map(item => {
                  const isSelected = selectedAlertId === item.id;
                  const isResolved = item.status === 'resolved';
                  const isSevere = item.type === 'lameness' || (item.details.bodyTemp !== undefined && item.details.bodyTemp >= 39.5);

                  const scoreColor = isSevere
                    ? 'text-rose-400'
                    : item.type === 'estrus'
                      ? 'text-amber-300'
                      : 'text-amber-400';

                  return (
                    <div
                      key={item.id}
                      onClick={() => handleAlertItemClick(item)}
                      className={`grid grid-cols-12 gap-2 px-2.5 py-2 text-xs items-center cursor-pointer transition ${
                        isSelected
                          ? (isLight ? 'bg-emerald-50/80 text-slate-900 font-medium' : 'bg-[#1e2026] text-white font-medium')
                          : isResolved
                            ? (isLight ? 'bg-slate-50 text-slate-400 opacity-60' : 'bg-[#101114] text-neutral-500 opacity-60')
                            : (isLight ? 'hover:bg-slate-50 text-slate-800' : 'hover:bg-[#18191e] text-neutral-300')
                      }`}
                    >
                      {/* Col 1: Cow ID & Priority Dot */}
                      <div className="col-span-4 flex items-center gap-1.5 min-w-0 font-mono">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          isResolved
                            ? 'bg-emerald-400'
                            : isSevere
                              ? 'bg-rose-500 animate-pulse'
                              : 'bg-amber-400'
                        }`} />
                        <span className="font-bold text-white tabular-nums truncate">#{item.cowId}</span>
                        <span className="text-[11px] text-neutral-400 hidden sm:inline truncate">
                          ({item.barnName.split('(')[0].trim()})
                        </span>
                      </div>

                      {/* Col 2: Clinical Finding */}
                      <div className="col-span-5 truncate text-neutral-200 text-xs">
                        {item.title}
                      </div>

                      {/* Col 3: Score & Timestamp */}
                      <div className="col-span-3 text-right font-mono text-xs tabular-nums">
                        <div className={`font-semibold ${scoreColor}`}>
                          {item.scoreLabel.split('/')[0].trim()}
                        </div>
                        <div className="text-[11px] text-neutral-400">
                          {item.timestamp}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </section>

        {/* ======================================================================= */}
        {/* 5.D. AI REAL-TIME EVENT STREAM & INFRASTRUCTURE HEALTH (5 COLS)         */}
        {/* ======================================================================= */}
        <section className="xl:col-span-5 flex flex-col gap-3 min-h-[580px]">

          {/* ===================================================================== */}
          {/* CARD 1: REAL-TIME AI INFERENCE EVENT STREAM (LIVE BUS)                */}
          {/* ===================================================================== */}
          <div className={`flex flex-col rounded-xl border-2 p-3 gap-2.5 flex-1 min-h-[260px] shadow-md ${isLight ? "bg-white text-slate-800 border-slate-200" : "bg-[#141414] text-neutral-200 border-[#28292f]"}`}>
            {/* Header */}
            <div className={`flex items-center justify-between pb-2 border-b ${isLight ? "border-slate-200 text-slate-900" : "border-[#24252a] text-white"}`}>

              <div className="flex items-center gap-2">
                <Radio className={`w-3.5 h-3.5 ${isLight ? "text-emerald-600" : "text-neutral-300"}`} />
                <h3 className={`text-xs font-bold tracking-wide uppercase font-mono ${isLight ? "text-slate-900" : "text-white"}`}>
                  Nhật Ký Sự Kiện AI (Live Feed)
                </h3>
                <span className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-mono border ${isLight ? "bg-emerald-50 text-emerald-700 border-emerald-300" : "bg-[#1c2e1f] text-emerald-400 border-emerald-500/30"}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>24 Luồng Trực Tuyến</span>
                </span>
              </div>

              <span className="text-[11px] text-neutral-400 font-mono">
                {eventLogs.length} sự kiện gần nhất
              </span>
            </div>

            {/* Event List */}
            <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5 scrollbar-thin text-xs font-mono">
              {eventLogs.map((evt) => (
                <div
                  key={evt.id}
                  className={`p-2 rounded-lg border transition flex items-start justify-between gap-2.5 text-xs leading-relaxed group ${isLight ? "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800 shadow-2xs" : "bg-[#181818] border-[#242424] hover:border-[#383838] text-neutral-200"}`}
                >
                  <div className="flex flex-col gap-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-neutral-400 tabular-nums shrink-0 text-[11px]">{evt.time}</span>
                      <span className={`px-1.5 py-0.2 rounded font-semibold text-[11px] shrink-0 border ${isLight ? "bg-slate-200 border-slate-300 text-slate-800" : "bg-[#242424] border-[#363636] text-white"}`}>

                        {evt.camId}
                      </span>
                      <span className={`px-1.5 py-0.2 rounded font-medium text-[11px] shrink-0 ${isLight ? "bg-slate-100 text-slate-600" : "bg-[#1e1e1e] text-neutral-300"}`}>

                        {evt.model}
                      </span>
                      <span className="font-bold text-white shrink-0 text-[11px]">{evt.cowId}</span>
                    </div>
                    <p className="text-neutral-300 text-xs font-sans group-hover:text-white transition">
                      {evt.text}
                    </p>
                  </div>

                  <span className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase shrink-0 font-mono border ${
                    evt.level === 'crit'
                      ? (isLight ? 'bg-rose-100 text-rose-700 border-rose-300' : 'bg-[#241314] text-rose-400 border-rose-500/30')
                      : evt.level === 'warn'
                        ? (isLight ? 'bg-amber-100 text-amber-700 border-amber-300' : 'bg-[#261f10] text-amber-400 border-amber-500/30')
                        : (isLight ? 'bg-emerald-100 text-emerald-700 border-emerald-300' : 'bg-[#142318] text-emerald-400 border-emerald-500/30')
                  }`}>
                    {evt.level}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* ===================================================================== */}
          {/* CARD 2: EDGE AI & CAMERA INFRASTRUCTURE HEALTH STATUS                 */}
          {/* ===================================================================== */}
          <div className={`rounded-xl border-2 p-3 flex flex-col gap-2.5 shrink-0 shadow-md ${isLight ? "bg-white text-slate-800 border-slate-200" : "bg-[#141414] text-neutral-200 border-[#28292f]"}`}>
            {/* Header */}
            <div className={`flex items-center justify-between pb-2 border-b ${isLight ? "border-slate-200" : "border-[#24252a]"}`}>

              <div className="flex items-center gap-2">
                <Activity className={`w-3.5 h-3.5 ${isLight ? "text-slate-600" : "text-neutral-300"}`} />
                <h3 className={`text-xs font-bold tracking-wide uppercase font-mono ${isLight ? "text-slate-900" : "text-white"}`}>
                  Hạ Tầng Giám Sát & Cụm Edge AI
                </h3>
              </div>
              <span className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold border ${isLight ? "bg-emerald-50 border-emerald-300 text-emerald-700" : "bg-[#162519] border border-emerald-500/30 text-emerald-400"}`}>

                Hệ Thống Bình Thường
              </span>
            </div>

            {/* 4 Status Metric Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
              <div className={`p-2 rounded-lg border ${isLight ? "border-slate-200 bg-slate-50 text-slate-800 shadow-2xs" : "border-[#28292f] bg-[#666666]/15 text-white"} flex flex-col justify-between gap-1`}>
                <span className={`text-[11px] ${isLight ? "text-slate-500" : "text-neutral-400"} font-sans`}>Camera RTSP</span>
                <span className="text-sm font-bold text-emerald-500 tabular-nums">24 / 24</span>
                <span className={`text-[11px] ${isLight ? "text-slate-500" : "text-neutral-400"}`}>100% Hoạt động</span>
              </div>

              <div className={`p-2 rounded-lg border ${isLight ? "border-slate-200 bg-slate-50 text-slate-800 shadow-2xs" : "border-[#28292f] bg-[#666666]/15 text-white"} flex flex-col justify-between gap-1`}>
                <span className={`text-[11px] ${isLight ? "text-slate-500" : "text-neutral-400"} font-sans`}>Độ trễ Edge AI</span>
                <span className={`text-sm font-bold tabular-nums ${isLight ? "text-slate-900" : "text-white"}`}>24 ms</span>
                <span className={`text-[11px] ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Jetson Orin AGX</span>
              </div>

              <div className={`p-2 rounded-lg border ${isLight ? "border-slate-200 bg-slate-50 text-slate-800 shadow-2xs" : "border-[#28292f] bg-[#666666]/15 text-white"} flex flex-col justify-between gap-1`}>
                <span className={`text-[11px] ${isLight ? "text-slate-500" : "text-neutral-400"} font-sans`}>Tải Cụm AI</span>
                <span className={`text-sm font-bold tabular-nums ${isLight ? "text-slate-900" : "text-white"}`}>42% GPU</span>
                <span className={`text-[11px] ${isLight ? "text-slate-500" : "text-neutral-400"}`}>4 Cụm Server</span>
              </div>

              <div className={`p-2 rounded-lg border ${isLight ? "border-slate-200 bg-slate-50 text-slate-800 shadow-2xs" : "border-[#28292f] bg-[#666666]/15 text-white"} flex flex-col justify-between gap-1`}>
                <span className={`text-[11px] ${isLight ? "text-slate-500" : "text-neutral-400"} font-sans`}>Cổng Phân Loại</span>
                <span className="text-sm font-bold text-emerald-500">Sẵn sàng</span>
                <span className={`text-[11px] ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Cổng Tách Đàn Tự Động</span>
              </div>
            </div>

            {/* Quick Link Footer to Camera Setup */}
            <div className={`flex items-center justify-between pt-1 border-t ${isLight ? "border-slate-200" : "border-[#202020]"} text-xs`}>
              <span className={`text-[11px] ${isLight ? "text-slate-500" : "text-neutral-400"} font-mono`}>
                Mạng LAN quang 10Gbps · Cụm Server Chuồng 01 - 07
              </span>

              <button
                onClick={() => onNavigateToTab('camera_setup')}
                className={`px-2.5 py-1 rounded-md ${isLight ? "bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-xs" : "bg-[#1f1f1f] hover:bg-[#282828] text-white border border-[#363636]"} transition flex items-center gap-1.5 cursor-pointer text-xs font-mono`}
              >
                <span>Xem Cài Đặt Camera</span>
                <ArrowUpRight className="w-3 h-3 text-neutral-400" />
              </button>
            </div>
          </div>

        </section>

      </div>
        </>
      )}

      {/* ========================================================================= */}
      {/* 5.E. FULLSCREEN 24H AI TREND & BIOLOGICAL ANALYSIS MODAL                  */}
      {/* ========================================================================= */}
      {isChartModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
          <div className={`border rounded-xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl ${isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#101115] border-[#2b2e38] text-neutral-200"}`}>
            {/* Modal Header */}
            <div className={`flex items-center justify-between px-4 py-3 border-b ${isLight ? "bg-slate-50 border-slate-200 text-slate-900" : "bg-[#14151b] border-[#222530] text-white"}`}>

              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-white" />
                <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                  Phân Tích Diễn Biến Cảnh Báo AI 24h (Toàn Trang Trại)
                </h2>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-950/60 text-emerald-400 border border-emerald-500/30">
                  39 Ca Phân Tích
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-3 text-xs font-mono">
                  <span className="flex items-center gap-1.5 text-rose-400">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    Đau móng (11 ca)
                  </span>
                  <span className="flex items-center gap-1.5 text-amber-300">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    Động dục (18 ca)
                  </span>
                  <span className="flex items-center gap-1.5 text-yellow-300">
                    <span className="w-2 h-2 rounded-full bg-yellow-400" />
                    Sốt/Máng (10 ca)
                  </span>
                </div>
                <button
                  onClick={() => setIsChartModalOpen(false)}
                  className={`px-2.5 py-1 rounded text-xs font-mono transition cursor-pointer border ${isLight ? "bg-white hover:bg-slate-100 text-slate-700 border-slate-200 shadow-2xs" : "bg-[#20222a] hover:bg-[#2b2e38] text-white border-[#343845]"}`}
                >
                  Đóng ✕
                </button>
              </div>
            </div>

            {/* Modal Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
              {/* 1. Large High-Resolution SVG Canvas */}
              <div className={`p-3 rounded-lg border ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#0c0d10] border-[#202229]"}`}>

                <div className="text-xs font-semibold text-white mb-2 font-mono flex items-center justify-between">
                  <span>BIỂU ĐỒ DIỄN BIẾN MẬT ĐỘ THEO GIỜ (CHÍNH XÁC CA LÂM SÀNG)</span>
                  <span className="text-neutral-400 text-[11px]">Độ phân giải 24 mốc thời gian · Trục Y chuẩn hóa</span>
                </div>
                <svg viewBox="0 0 900 220" className="w-full h-auto overflow-visible select-none">
                  <defs>
                    <linearGradient id="roseGradientModal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.0" />
                    </linearGradient>
                    <linearGradient id="amberGradientModal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.3" />
                      <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Y-Axis Lines (0, 2, 4, 6, 8 ca) */}
                  <line x1="50" y1="20" x2="880" y2="20" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                  <text x="40" y="24" textAnchor="end" fill="#888" fontSize="11" fontFamily="monospace">8 ca</text>

                  <line x1="50" y1="60" x2="880" y2="60" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                  <text x="40" y="64" textAnchor="end" fill="#888" fontSize="11" fontFamily="monospace">6 ca</text>

                  <line x1="50" y1="100" x2="880" y2="100" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                  <text x="40" y="104" textAnchor="end" fill="#888" fontSize="11" fontFamily="monospace">4 ca</text>

                  <line x1="50" y1="140" x2="880" y2="140" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                  <text x="40" y="144" textAnchor="end" fill="#888" fontSize="11" fontFamily="monospace">2 ca</text>

                  <line x1="50" y1="180" x2="880" y2="180" stroke="rgba(255,255,255,0.18)" />
                  <text x="40" y="184" textAnchor="end" fill="#888" fontSize="11" fontFamily="monospace">0 ca</text>

                  {/* X-Axis Ticks & Labels (00h - 24h every 2h) */}
                  {[
                    { h: '00h', x: 50 },
                    { h: '02h', x: 119.2 },
                    { h: '04h', x: 188.3 },
                    { h: '06h', x: 257.5 },
                    { h: '08h', x: 326.7, current: true },
                    { h: '10h', x: 395.8 },
                    { h: '12h', x: 465.0 },
                    { h: '14h', x: 534.2 },
                    { h: '16h', x: 603.3 },
                    { h: '18h', x: 672.5 },
                    { h: '20h', x: 741.7 },
                    { h: '22h', x: 810.8 },
                    { h: '24h', x: 880 }
                  ].map((tick) => (
                    <g key={tick.h}>
                      <line x1={tick.x} y1="180" x2={tick.x} y2="185" stroke="rgba(255,255,255,0.3)" />
                      <text
                        x={tick.x}
                        y="202"
                        textAnchor="middle"
                        fill={tick.current ? '#ffffff' : '#888'}
                        fontWeight={tick.current ? 'bold' : 'normal'}
                        fontSize="11"
                        fontFamily="monospace"
                      >
                        {tick.h}
                      </text>
                    </g>
                  ))}

                  {/* Estrus Area & Line */}
                  <path
                    d="M 50 180 L 50 140 L 119.2 60 L 188.3 100 L 257.5 160 L 326.7 160 L 395.8 180 L 465 180 L 534.2 160 L 603.3 160 L 672.5 140 L 741.7 100 L 810.8 140 L 880 160 L 880 180 Z"
                    fill="url(#amberGradientModal)"
                  />
                  <path
                    d="M 50 140 L 119.2 60 L 188.3 100 L 257.5 160 L 326.7 160 L 395.8 180 L 465 180 L 534.2 160 L 603.3 160 L 672.5 140 L 741.7 100 L 810.8 140 L 880 160"
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="2.5"
                  />

                  {/* Lameness Area & Line */}
                  <path
                    d="M 50 180 L 50 180 L 119.2 180 L 188.3 160 L 257.5 100 L 326.7 140 L 395.8 160 L 465 180 L 534.2 100 L 603.3 140 L 672.5 160 L 741.7 180 L 810.8 180 L 880 180 Z"
                    fill="url(#roseGradientModal)"
                  />
                  <path
                    d="M 50 180 L 119.2 180 L 188.3 160 L 257.5 100 L 326.7 140 L 395.8 160 L 465 180 L 534.2 100 L 603.3 140 L 672.5 160 L 741.7 180 L 810.8 180 L 880 180"
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth="2.5"
                  />

                  {/* Sốt & Máng Curve */}
                  <path
                    d="M 50 180 L 119.2 180 L 188.3 160 L 257.5 140 L 326.7 140 L 395.8 160 L 465 100 L 534.2 160 L 603.3 160 L 672.5 180 L 741.7 180 L 810.8 180 L 880 180"
                    fill="none"
                    stroke="#facc15"
                    strokeWidth="2"
                    strokeDasharray="4 2"
                  />

                  {/* Peak Keypoint Badges */}
                  <circle cx="119.2" cy="60" r="4.5" fill="#fbbf24" stroke="#ffffff" strokeWidth="1.2" />
                  <text x="119.2" y="48" textAnchor="middle" fill="#fbbf24" fontSize="10" fontFamily="monospace" fontWeight="bold">02:00 Đỉnh Động Dục (6 ca/h)</text>

                  <circle cx="257.5" cy="100" r="4.5" fill="#f43f5e" stroke="#ffffff" strokeWidth="1.2" />
                  <text x="257.5" y="88" textAnchor="middle" fill="#f43f5e" fontSize="10" fontFamily="monospace" fontWeight="bold">06:00 Vắt Sữa Sáng (4 ca móng)</text>

                  <circle cx="534.2" cy="100" r="4.5" fill="#f43f5e" stroke="#ffffff" strokeWidth="1.2" />
                  <text x="534.2" y="88" textAnchor="middle" fill="#f43f5e" fontSize="10" fontFamily="monospace" fontWeight="bold">14:00 Vắt Sữa Chiều (4 ca móng)</text>

                  <circle cx="465" cy="100" r="4" fill="#facc15" stroke="#ffffff" strokeWidth="1" />
                  <text x="465" y="88" textAnchor="middle" fill="#facc15" fontSize="10" fontFamily="monospace" fontWeight="bold">12:00 Đỉnh Thân Nhiệt Trưa</text>

                  {/* Current Time Cursor Line (08:42 -> x = 351) */}
                  <line x1="351" y1="10" x2="351" y2="180" stroke={isLight ? "#64748b" : "#ffffff"} strokeWidth="1.2" strokeDasharray="3 3" opacity="0.8" />
                  <circle cx="351" cy="150" r="4.5" fill="#f43f5e" stroke={isLight ? "#ffffff" : "#ffffff"} strokeWidth="1.5" />
                  <rect x="305" y="5" width="92" height="18" rx="3" fill={isLight ? "#ffffff" : "#1b1d24"} stroke={isLight ? "#94a3b8" : "#555"} strokeWidth="1" />
                  <text x="351" y="18" textAnchor="middle" fill={isLight ? "#0f172a" : "#ffffff"} fontSize="10" fontFamily="monospace" fontWeight="bold">08:42 Hiện tại</text>
                </svg>
              </div>

              {/* 2. Biological & Operational Explanation Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className={`p-3 rounded-lg border flex flex-col gap-1.5 ${isLight ? "bg-amber-50/50 border-amber-200" : "bg-[#14151b] border border-amber-500/30"}`}>

                  <div className="flex items-center gap-1.5 font-bold text-amber-300">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    <span>02:00 - 04:00 · Đỉnh Động Dục Thầm Lặng</span>
                  </div>
                  <p className="text-neutral-300 leading-relaxed text-[11px]">
                    Bò sữa HF thường bộc lộ tập tính nhảy đè và phản xạ đứng yên (standing heat) vào ban đêm khi chuồng yên tĩnh và mát mẻ. Camera CAM 09 khu chổi cọ ghi nhận 18 lượt nhảy đè, mở cửa sổ phối giống tối ưu từ 14:00 đến 18:00.
                  </p>
                </div>

                <div className={`p-3 rounded-lg border flex flex-col gap-1.5 ${isLight ? "bg-rose-50/50 border-rose-200" : "bg-[#14151b] border border-rose-500/30"}`}>

                  <div className="flex items-center gap-1.5 font-bold text-rose-400">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span>06:00 & 14:00 · Đỉnh Đau Móng Ca Vắt Sữa</span>
                  </div>
                  <p className="text-neutral-300 leading-relaxed text-[11px]">
                    Hai khung giờ lùa đàn di chuyển tập trung trên sàn bê tông cứng ra mâm xoay Rotary 72 chỗ. Áp lực bước chân bộc lộ rõ nhất dáng đi khập khiễng và lưng cong gù &gt;150°, được AI phân tích dáng đi phát hiện sớm trước khi loét móng nặng.
                  </p>
                </div>

                <div className={`p-3 rounded-lg border flex flex-col gap-1.5 ${isLight ? "bg-yellow-50/50 border-yellow-200" : "bg-[#14151b] border border-yellow-500/30"}`}>

                  <div className="flex items-center gap-1.5 font-bold text-yellow-300">
                    <span className="w-2 h-2 rounded-full bg-yellow-400" />
                    <span>08:00 & 18:00 · Thân Nhiệt & Tiêu Thụ TMR</span>
                  </div>
                  <p className="text-neutral-300 leading-relaxed text-[11px]">
                    Sau giờ xe rải thức ăn TMR tươi (06:30 và 16:30), camera 3D thể tích máng nhận diện bò bỏ ăn sau 1.5h, kết hợp FLIR hồng ngoại quét thân nhiệt trán phát hiện sớm bò sốt và stress nhiệt buổi trưa.
                  </p>
                </div>
              </div>

              {/* 3. Hour-by-Hour Triage & Clinical Ledger */}
              <div className={`rounded-lg overflow-hidden border ${isLight ? "border-slate-200 bg-white" : "border-[#26282e] bg-[#121316]"}`}>

                <div className={`px-3 py-2 border-b text-xs font-bold font-mono flex items-center justify-between ${isLight ? "bg-slate-100 border-slate-200 text-slate-800" : "bg-[#0d0e11] border-[#202227] text-white"}`}>

                  <span>NHẬT KÝ THEO DÕI LÂM SÀNG THEO CÁC CA TRONG NGÀY (24H LEDGER)</span>
                  <span className="text-[11px] text-neutral-400">Đồng bộ dữ liệu từ 24 camera RTSP</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-[#666666] text-white border-b border-[#24252a] text-[11px] font-bold shadow-xs">

                      <tr>
                        <th className="py-2 px-3">Khung Giờ</th>
                        <th className="py-2 px-3">Đau Móng (Pose)</th>
                        <th className="py-2 px-3">Động Dục (Behavior)</th>
                        <th className="py-2 px-3">Sốt / Máng TMR</th>
                        <th className="py-2 px-3">Tổng Ca</th>
                        <th className="py-2 px-3">Ghi Chú Vận Hành & Sinh Lý Đàn</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1e2026] text-neutral-300">
                      <tr>
                        <td className="py-2 px-3 font-bold text-white">00:00 - 04:00</td>
                        <td className="py-2 px-3 text-neutral-400">1 ca</td>
                        <td className="py-2 px-3 text-amber-300 font-bold">12 ca (Đỉnh)</td>
                        <td className="py-2 px-3 text-neutral-400">1 ca</td>
                        <td className="py-2 px-3 font-bold text-white">14 ca</td>
                        <td className="py-2 px-3 text-neutral-400 font-sans text-[11px]">Động dục thầm lặng ban đêm; phát tín hiệu KTV gieo tinh ca chiều.</td>
                      </tr>
                      <tr className={isLight ? "bg-slate-50/60" : "bg-[#15161b]/50"}>
                        <td className="py-2 px-3 font-bold text-white">04:00 - 08:00</td>
                        <td className="py-2 px-3 text-rose-400 font-bold">4 ca (Đỉnh 1)</td>
                        <td className="py-2 px-3 text-amber-300">2 ca</td>
                        <td className="py-2 px-3 text-yellow-300">3 ca</td>
                        <td className="py-2 px-3 font-bold text-white">9 ca</td>
                        <td className="py-2 px-3 text-neutral-400 font-sans text-[11px]">Ca vắt sữa sáng 1; đàn di chuyển bộc lộ khập khiễng; rải TMR tươi đợt 1.</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-bold text-white">08:00 - 12:00</td>
                        <td className="py-2 px-3 text-neutral-400">1 ca</td>
                        <td className="py-2 px-3 text-neutral-400">1 ca</td>
                        <td className="py-2 px-3 text-yellow-300 font-bold">3 ca (Sốt)</td>
                        <td className="py-2 px-3 font-bold text-white">5 ca</td>
                        <td className="py-2 px-3 text-neutral-400 font-sans text-[11px]">Đàn nằm nghỉ nhai lại ô đệm cát; theo dõi 2 ca sốt thân nhiệt trưa.</td>
                      </tr>
                      <tr className={isLight ? "bg-slate-50/60" : "bg-[#15161b]/50"}>
                        <td className="py-2 px-3 font-bold text-white">12:00 - 16:00</td>
                        <td className="py-2 px-3 text-rose-400 font-bold">4 ca (Đỉnh 2)</td>
                        <td className="py-2 px-3 text-neutral-400">1 ca</td>
                        <td className="py-2 px-3 text-neutral-400">1 ca</td>
                        <td className="py-2 px-3 font-bold text-white">6 ca</td>
                        <td className="py-2 px-3 text-neutral-400 font-sans text-[11px]">Ca vắt sữa chiều 2; phát hiện bò khập khiễng tại lối dồn mâm xoay Rotary.</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-bold text-white">16:00 - 20:00</td>
                        <td className="py-2 px-3 text-neutral-400">1 ca</td>
                        <td className="py-2 px-3 text-amber-300">2 ca</td>
                        <td className="py-2 px-3 text-yellow-300">2 ca</td>
                        <td className="py-2 px-3 font-bold text-white">5 ca</td>
                        <td className="py-2 px-3 text-neutral-400 font-sans text-[11px]">Rải TMR đợt 2; đàn ăn mạnh và uống nước tại trạm phao cơ crossover.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className={`flex items-center justify-between px-4 py-3 border-t ${isLight ? "border-slate-200 bg-slate-50 text-slate-800" : "border-[#222530] bg-[#14151b] text-neutral-300"} text-xs font-mono`}>
              <span className="text-neutral-400">
                Tỷ lệ cảnh báo ban đêm: <strong className="text-white">64.1%</strong> · Độ chính xác AI: <strong className="text-emerald-400">98.6% mAP</strong>
              </span>
              <button
                onClick={() => setIsChartModalOpen(false)}
                className="px-4 py-1.5 rounded bg-white text-black font-semibold hover:bg-neutral-200 transition cursor-pointer"
              >
                Đóng Cửa Sổ
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
