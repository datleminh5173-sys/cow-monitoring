import { useState, useMemo } from 'react';
import { 
  Tag, 
  Search, 
  QrCode, 
  Activity, 
  AlertTriangle, 
  CheckCircle2, 
  Stethoscope, 
  ShieldAlert, 
  TrendingDown, 
  Zap, 
  Download, 
  Sliders, 
  Calendar, 
  Eye, 
  Sparkles,
  RefreshCw,
  FileText,
  User,
  ShieldCheck,
  Building2,
  Clock
} from 'lucide-react';
import Cow2D from './Cow2D';
import HoofAnatomyDiagram from './HoofAnatomyDiagram';
import { CowAlert } from '../types';

export interface CowProfileViewProps {
  alerts?: CowAlert[];
  onDispatchAction?: (msg: string) => void;
  onNavigateToView?: (view: any) => void;
  selectedCowId?: string;
  onSelectCowId?: (id: string) => void;
}

export interface CowPassportData {
  id: string;
  rfidTag: string;
  earTagColor: string;
  breed: string;
  birthDate: string;
  lactation: number;
  daysInMilk: number;
  barnId: string;
  penLocation: string;
  status: 'critical' | 'warning' | 'healthy' | 'treated';
  statusText: string;
  sire: string;
  dam: string;
  peakYieldLiters: number;
  milkTodayLiters: number;
  milkNormalLiters: number;
  ruminationMinutes: number;
  ruminationNormalMinutes: number;
  bcsScore: number;
  tempC: number;
  lamenessScore: number;
  spineArchDegree: number;
  antibioticWithholdingDays: number;
  assignedVet?: string;
  diagnosisNotes?: string;
  treatmentNotes?: string;
  isLimping?: boolean;
}

const DEFAULT_COWS: CowPassportData[] = [
  {
    id: 'VN-8842',
    rfidTag: '982.000361284591',
    earTagColor: 'amber',
    breed: 'Holstein Friesian (HF) Thuần Chủng Úc',
    birthDate: '15/03/2023',
    lactation: 2,
    daysInMilk: 114,
    barnId: 'Chuồng B142',
    penLocation: 'Lối đi cân đo & Cổng vào chuồng',
    status: 'critical',
    statusText: 'Khập khiễng cấp 3.8 — Viêm kẽ móng kép M2',
    sire: 'Semex SUPERPOWER-ET (HOUSAM007149464)',
    dam: 'TH-VN-6102 (Sản lượng đỉnh 42.0L)',
    peakYieldLiters: 42.5,
    milkTodayLiters: 18.2,
    milkNormalLiters: 32.5,
    ruminationMinutes: 140,
    ruminationNormalMinutes: 480,
    bcsScore: 3.0,
    tempC: 38.6,
    lamenessScore: 3.8,
    spineArchDegree: 15.2,
    antibioticWithholdingDays: 3,
    assignedVet: 'BS. Lê Minh Tuấn (Ca 1)',
    diagnosisNotes: 'Pose AI phát hiện lưng gù 15.2° khi bước qua cổng vắt sữa. Tổn thương loét sâu 3cm tại kẽ móng chân sau phải (Digital Dermatitis M2) & Áp xe gót móng.',
    treatmentNotes: 'Đã gọt tỉa phẳng móng, bôi cồn Oxytetracycline và dán guốc gỗ nâng cao 2.5cm chân đối diện để giảm tải lực.',
    isLimping: true,
  },
  {
    id: 'VN-7612',
    rfidTag: '982.000361284592',
    earTagColor: 'amber',
    breed: 'Holstein Friesian (HF) Thuần Chủng Mỹ',
    birthDate: '10/08/2022',
    lactation: 3,
    daysInMilk: 185,
    barnId: 'Chuồng B089',
    penLocation: 'Hành lang cổng vắt sữa Rotary 80 chỗ',
    status: 'critical',
    statusText: 'Đau móng trước trái cấp 3.2 — Viêm loét đế',
    sire: 'ABS ACHIEVER-ET (HO840M3128557482)',
    dam: 'TH-VN-5401',
    peakYieldLiters: 39.8,
    milkTodayLiters: 21.0,
    milkNormalLiters: 30.5,
    ruminationMinutes: 220,
    ruminationNormalMinutes: 480,
    bcsScore: 3.25,
    tempC: 38.5,
    lamenessScore: 3.2,
    spineArchDegree: 12.4,
    antibioticWithholdingDays: 0,
    assignedVet: 'BS. Hoàng Văn Nam',
    diagnosisNotes: 'Bò đi tập tễnh, bước chân ngắn. Sản lượng sữa tụt từ 30.5L xuống 21.0L (-31%). Cần gọt móng và tiêu viêm.',
    treatmentNotes: 'Đã gạt cổng cách ly tự động sang Chuồng Thú Y T-02 lúc 08:30.',
    isLimping: true,
  },
  {
    id: 'VN-2311',
    rfidTag: '982.000361284593',
    earTagColor: 'red',
    breed: 'Holstein Friesian (HF) Thuần Chủng New Zealand',
    birthDate: '02/11/2021',
    lactation: 4,
    daysInMilk: 12,
    barnId: 'Chuồng B012',
    penLocation: 'Góc chuồng nghỉ & Đệm cát nằm',
    status: 'critical',
    statusText: 'Nghi sốt sữa Milk Fever sau sinh — Nằm liệt > 4.5h',
    sire: 'CRV DELTA LAMBDA-ET',
    dam: 'TH-VN-4209',
    peakYieldLiters: 38.0,
    milkTodayLiters: 12.0,
    milkNormalLiters: 28.0,
    ruminationMinutes: 80,
    ruminationNormalMinutes: 480,
    bcsScore: 3.5,
    tempC: 37.8,
    lamenessScore: 1.0,
    spineArchDegree: 0,
    antibioticWithholdingDays: 2,
    assignedVet: 'BS. Lê Minh Tuấn (Ca 1)',
    diagnosisNotes: 'Nằm lì trên đệm cát không đứng dậy ăn cỏ. Nhai lại chỉ đạt 80 phút. Hạ calci huyết nghiêm trọng.',
    treatmentNotes: 'Đang truyền Calci Borogluconate tĩnh mạch chậm 500ml tại chuồng.',
    isLimping: false,
  },
  {
    id: 'VN-2419',
    rfidTag: '982.000361284594',
    earTagColor: 'purple',
    breed: 'Holstein Friesian (HF) F1 Cao Sản',
    birthDate: '24/04/2023',
    lactation: 1,
    daysInMilk: 65,
    barnId: 'Chuồng B035',
    penLocation: 'Khu vực chuyển tiếp chuồng cách ly',
    status: 'warning',
    statusText: 'Phát hiện động dục (Estrus) — Thời điểm vàng phối giống',
    sire: 'AltaROBSON (HOUSA000072851652)',
    dam: 'TH-VN-7814',
    peakYieldLiters: 34.0,
    milkTodayLiters: 31.0,
    milkNormalLiters: 31.5,
    ruminationMinutes: 390,
    ruminationNormalMinutes: 480,
    bcsScore: 3.25,
    tempC: 38.9,
    lamenessScore: 1.0,
    spineArchDegree: 0,
    antibioticWithholdingDays: 0,
    assignedVet: 'KTV Thụ Tinh: Trần Quốc Dũng',
    diagnosisNotes: 'Chỉ số vận động tăng +145%, nhảy bạn tình được camera ghi nhận 4 lần. Đề xuất phối tinh nhân tạo trong 10-14h tới.',
    treatmentNotes: 'Đã lập lịch phối giống lúc 15:30 chiều nay.',
    isLimping: false,
  },
  {
    id: 'VN-1092',
    rfidTag: '982.000361284595',
    earTagColor: 'emerald',
    breed: 'Holstein Friesian (HF) Thuần Chủng Úc',
    birthDate: '19/09/2022',
    lactation: 2,
    daysInMilk: 142,
    barnId: 'Chuồng B058',
    penLocation: 'Trạm cọ lưng xoay & Máng nước',
    status: 'treated',
    statusText: 'Đã hoàn tất gọt móng phục hồi (Cấp 2.0 - Bình phục)',
    sire: 'Semex SUPERPOWER-ET',
    dam: 'TH-VN-5112',
    peakYieldLiters: 36.5,
    milkTodayLiters: 26.5,
    milkNormalLiters: 28.0,
    ruminationMinutes: 440,
    ruminationNormalMinutes: 480,
    bcsScore: 3.25,
    tempC: 38.5,
    lamenessScore: 2.0,
    spineArchDegree: 4.5,
    antibioticWithholdingDays: 0,
    assignedVet: 'BS. Lê Minh Tuấn',
    diagnosisNotes: 'Tổn thương viêm kẽ móng cũ đã lành sẹo tốt, móng bám vững nền bê tông nhám.',
    treatmentNotes: 'Đã tháo guốc gỗ nâng móng, sát khuẩn kết thúc phác đồ điều trị 7 ngày.',
    isLimping: false,
  },
  {
    id: 'VN-5520',
    rfidTag: '982.000361284596',
    earTagColor: 'cyan',
    breed: 'Holstein Friesian (HF) Siêu Cao Sản (A2A2)',
    birthDate: '08/01/2023',
    lactation: 2,
    daysInMilk: 78,
    barnId: 'Chuồng B142',
    penLocation: 'Hàng ăn số 01 (Máng ăn trung tâm)',
    status: 'healthy',
    statusText: 'Thể trạng tối ưu — Sản lượng đỉnh 44.5L/ngày',
    sire: 'AltaHOTMAIL-ET (HO840M3132923829)',
    dam: 'TH-VN-6901 (Kỷ lục 45.2L)',
    peakYieldLiters: 44.5,
    milkTodayLiters: 44.2,
    milkNormalLiters: 43.0,
    ruminationMinutes: 510,
    ruminationNormalMinutes: 480,
    bcsScore: 3.3,
    tempC: 38.4,
    lamenessScore: 1.0,
    spineArchDegree: 0,
    antibioticWithholdingDays: 0,
    assignedVet: 'BS. Lê Minh Tuấn',
    diagnosisNotes: 'Không ghi nhận bất thường. Tỷ lệ mỡ sữa 3.92%, đạm 3.31%, tế bào soma SCC 112.000.',
    treatmentNotes: 'Đang duy trì khẩu phần TMR-02 (Cao sản 35L+).',
    isLimping: false,
  },
  {
    id: 'VN-CALF-089',
    rfidTag: '982.000361284597',
    earTagColor: 'pink',
    breed: 'Bê Cái HF Hậu Bị F1',
    birthDate: '10/10/2026',
    lactation: 0,
    daysInMilk: 0,
    barnId: 'Khu Chuồng Bê H-14',
    penLocation: 'Ô Nuôi Cá Thể H-14 (Colostrum Brix 24.5%)',
    status: 'healthy',
    statusText: 'Bê sơ sinh khỏe mạnh — Tăng trọng 0.85 kg/ngày',
    sire: 'Semex SUPERPOWER-ET',
    dam: 'VN-8842 (Bò mẹ đang điều trị)',
    peakYieldLiters: 0,
    milkTodayLiters: 5.8,
    milkNormalLiters: 5.5,
    ruminationMinutes: 0,
    ruminationNormalMinutes: 0,
    bcsScore: 3.2,
    tempC: 38.6,
    lamenessScore: 1.0,
    spineArchDegree: 0,
    antibioticWithholdingDays: 0,
    assignedVet: 'KTV Chăm Sóc Bê: Vũ Hải Nam',
    diagnosisNotes: 'Bú sữa non IgG đạt nồng độ khúc xạ kế Brix 24.5% trong 2 giờ đầu sau sinh.',
    treatmentNotes: 'Đang theo dõi phản xạ bú bình tự động.',
    isLimping: false,
  }
];

export default function CowProfileView({
  alerts = [],
  onDispatchAction,
  onNavigateToView,
  selectedCowId: controlledCowId,
  onSelectCowId
}: CowProfileViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [internalSelectedCowId, setInternalSelectedCowId] = useState<string>('VN-8842');
  const [statusFilter, setStatusFilter] = useState<'all' | 'critical' | 'warning' | 'healthy' | 'treated'>('all');
  
  // Interactive 2D anatomical model controls
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [isWalking, setIsWalking] = useState(true);
  const [activeTab, setActiveTab] = useState<'telemetry' | 'hoof' | 'pedigree'>('telemetry');

  // Synchronize base cows with live alerts
  const cowsList = useMemo<CowPassportData[]>(() => {
    return DEFAULT_COWS.map(baseCow => {
      const match = alerts.find(a => a.cowId === baseCow.id);
      if (!match) return baseCow;

      const isTreated = match.status === 'treated';
      const isCritical = match.severity === 'critical' && !isTreated;
      const isWarning = match.severity === 'warning' && !isTreated;

      return {
        ...baseCow,
        status: isTreated ? 'treated' : (isCritical ? 'critical' : (isWarning ? 'warning' : baseCow.status)),
        statusText: isTreated 
          ? (match.hoofInspection?.afterNotes || 'Đã hoàn tất gọt móng phục hồi (Đã điều trị)') 
          : match.title,
        lamenessScore: isTreated ? 1.5 : (match.metrics?.lamenessScore ?? baseCow.lamenessScore),
        spineArchDegree: isTreated ? 2.5 : (match.metrics?.spineArchDegree ?? baseCow.spineArchDegree),
        isLimping: isTreated ? false : (match.category === 'lameness' || (match.metrics?.lamenessScore ?? 0) > 2.5),
        milkTodayLiters: match.metrics?.milkYieldToday ?? baseCow.milkTodayLiters,
        milkNormalLiters: match.metrics?.milkYieldNormal ?? baseCow.milkNormalLiters,
        ruminationMinutes: match.metrics?.ruminationMinutes ?? baseCow.ruminationMinutes,
        assignedVet: match.assignedVet ?? baseCow.assignedVet,
        diagnosisNotes: match.description ?? baseCow.diagnosisNotes,
        treatmentNotes: match.hoofInspection?.afterNotes ?? baseCow.treatmentNotes,
        antibioticWithholdingDays: match.pedigree?.antibioticWithholdingDaysRemaining ?? baseCow.antibioticWithholdingDays,
      };
    });
  }, [alerts]);

  // Filtered cows list
  const filteredCows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cowsList.filter(cow => {
      const matchesFilter = statusFilter === 'all' || cow.status === statusFilter;
      const matchesSearch = 
        !q ||
        cow.id.toLowerCase().includes(q) ||
        cow.rfidTag.includes(q) ||
        cow.breed.toLowerCase().includes(q) ||
        cow.barnId.toLowerCase().includes(q) ||
        cow.statusText.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [cowsList, searchQuery, statusFilter]);

  const activeCowId = controlledCowId || internalSelectedCowId;

  // Selected cow is the matching cow from filteredCows, or fallback to first in filtered list
  const selectedCow = useMemo(() => {
    return filteredCows.find(c => c.id === activeCowId) || filteredCows[0] || cowsList[0];
  }, [filteredCows, activeCowId, cowsList]);

  const handleSelectCow = (id: string) => {
    setInternalSelectedCowId(id);
    onSelectCowId?.(id);
  };

  const handleTriggerGate = () => {
    if (!selectedCow) return;
    onDispatchAction?.(
      `⚡ [PLC S7-1200] Ghi xung điện %Q0.4: ĐÃ KÍCH HOẠT CỔNG PHÂN LOẠI TÁCH ĐÀN BÒ #${selectedCow.id} SANG Ô BỆNH XÁ T-01!`
    );
  };

  const handleDispatchVet = () => {
    if (!selectedCow) return;
    onDispatchAction?.(
      `🩺 [ĐIỀU ĐỘNG THÚ Y] Đã gửi thông báo ưu tiên cao tới ${selectedCow.assignedVet || 'Bác sĩ Thú y trực ca'} để khám cá thể #${selectedCow.id}!`
    );
  };

  const handleExportPassport = () => {
    if (!selectedCow) return;
    onDispatchAction?.(
      `📄 [HỘ CHIẾU BÒ ĐIỆN TỬ] Đã tạo file lý lịch trích ngang PDF cho cá thể #${selectedCow.id} (Mã RFID: ${selectedCow.rfidTag}). Sẵn sàng in!`
    );
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#07090e] text-[#f1f5f9] overflow-hidden select-none font-sans">
      
      {/* 1. TOP HEADER & SEARCH BAR */}
      <div className="p-4 bg-[#0c0e14] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                TRA CỨU THẺ TAI & HỒ SƠ BÒ ĐIỆN TỬ
              </h1>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                RFID ISO 11784/85
              </span>
            </div>
            <p className="text-[11px] text-neutral-400 font-mono mt-0.5">
              Hệ thống truy xuất nguồn gốc, bệnh án thú y & chu kỳ năng suất cá thể
            </p>
          </div>
        </div>

        {/* Search Input & Filter Selector */}
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Nhập mã thẻ tai (#VN-8842, RFID)..."
              className="pl-9 pr-3 py-1.5 bg-[#141721] border border-white/[0.1] rounded-lg text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400/50 w-64 font-mono transition-all"
            />
          </div>

          <div className="flex items-center gap-1 bg-[#141721] p-1 rounded-lg border border-white/[0.08] text-[11px] font-mono">
            {(['all', 'critical', 'warning', 'healthy', 'treated'] as const).map(f => (
              <button
                key={f}
                onClick={() => setStatusFilter(f)}
                className={`px-2.5 py-1 rounded transition-all cursor-pointer ${
                  statusFilter === f
                    ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {f === 'all' && 'Tất Cả'}
                {f === 'critical' && 'Nguy Cấp'}
                {f === 'warning' && 'Chú Ý'}
                {f === 'healthy' && 'Bình Thường'}
                {f === 'treated' && 'Đã Điều Trị'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. QUICK COW SELECTOR CHIP STRIP */}
      <div className="px-4 py-2 bg-[#0a0c12] border-b border-white/[0.06] flex items-center gap-2 overflow-x-auto shrink-0 scrollbar-none">
        <span className="text-[10.5px] font-mono text-neutral-500 shrink-0 uppercase tracking-wider">
          DANH SÁCH BÒ ({filteredCows.length}):
        </span>
        {filteredCows.length === 0 ? (
          <span className="text-xs font-mono text-neutral-500 italic">Không có cá thể nào phù hợp bộ lọc</span>
        ) : (
          filteredCows.map(cow => {
            const isSelected = selectedCow && cow.id === selectedCow.id;
            return (
              <button
                key={cow.id}
                onClick={() => handleSelectCow(cow.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-all shrink-0 cursor-pointer border ${
                  isSelected
                    ? 'bg-amber-500/20 text-white border-amber-500/50 shadow-sm font-bold'
                    : 'bg-[#12151f] text-neutral-300 border-white/[0.06] hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${
                  cow.status === 'critical' ? 'bg-rose-400 animate-pulse' :
                  cow.status === 'warning' ? 'bg-amber-400' :
                  cow.status === 'treated' ? 'bg-emerald-400' : 'bg-cyan-400'
                }`} />
                <span>#{cow.id}</span>
                <span className="text-[10px] text-neutral-400">({cow.barnId.replace('Chuồng ', '')})</span>
              </button>
            );
          })
        )}
      </div>

      {/* 3. MAIN WORKSPACE: 2 COLUMNS OR EMPTY STATE */}
      {!selectedCow ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[#07090e] text-center">
          <div className="max-w-md w-full p-8 rounded-xl bg-[#0e111a] border border-white/[0.08] flex flex-col items-center gap-4 shadow-xl">
            <div className="w-14 h-14 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Search className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold font-mono text-white uppercase tracking-wider">
                Không Tìm Thấy Cá Thể Bò Phù Hợp
              </h3>
              <p className="text-xs text-neutral-400 font-mono mt-1.5 leading-relaxed">
                Không có kết quả nào cho từ khóa "{searchQuery}" trong bộ lọc "{statusFilter.toUpperCase()}".
              </p>
            </div>
            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
              className="px-4 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-2"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Đặt Lại Bộ Lọc & Tìm Kiếm</span>
            </button>
          </div>
        </div>
      ) : (
      <div className="flex-1 grid grid-cols-12 gap-4 p-4 overflow-y-auto min-h-0">
        
        {/* LEFT COLUMN: DIGITAL EAR TAG PASSPORT & 2D BIOMECHANICAL MODEL (7 COLS) */}
        <div className="col-span-12 lg:col-span-7 flex flex-col gap-4">
          
          {/* PASSPORT CARD */}
          <div className="p-4 rounded-xl bg-[#0e111a] border border-white/[0.08] shadow-sm relative overflow-hidden">
            {/* Top ambient glow */}
            <div className="absolute top-0 right-0 w-64 h-32 bg-amber-500/5 blur-3xl pointer-events-none" />

            <div className="flex flex-col sm:flex-row items-start justify-between gap-4 pb-4 border-b border-white/[0.08]">
              {/* Ear Tag Graphic Badge */}
              <div className="flex items-center gap-4">
                <div className="relative w-20 h-24 bg-gradient-to-b from-amber-400 to-amber-500 rounded-t-xl rounded-b-3xl shadow-lg border-2 border-amber-300 flex flex-col items-center justify-between p-2 text-black shrink-0">
                  <div className="w-3.5 h-3.5 rounded-full bg-neutral-900 border-2 border-amber-200 mt-0.5 shadow-inner" />
                  <div className="text-center">
                    <div className="text-[8px] font-bold tracking-widest font-mono uppercase">TH TRUE MILK</div>
                    <div className="text-xs font-black tracking-tight font-mono">{selectedCow.id}</div>
                  </div>
                  <div className="text-[7px] font-mono font-bold tracking-tighter opacity-80">
                    ISO-11785
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-white tracking-tight">
                      Cá Thể Bò #{selectedCow.id}
                    </h2>
                    <span className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-bold ${
                      selectedCow.status === 'critical' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' :
                      selectedCow.status === 'warning' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' :
                      selectedCow.status === 'treated' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' :
                      'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    }`}>
                      {selectedCow.status === 'critical' ? '🔴 NGUY CẤP' :
                       selectedCow.status === 'warning' ? '🟡 CẦN THEO DÕI' :
                       selectedCow.status === 'treated' ? '🟢 ĐÃ ĐIỀU TRỊ' : '🔵 BÌNH THƯỜNG'}
                    </span>
                  </div>

                  <p className="text-xs text-neutral-300 mt-1">
                    {selectedCow.statusText}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] font-mono text-neutral-400">
                    <span>Mã RFID: <strong className="text-white">{selectedCow.rfidTag}</strong></span>
                    <span>•</span>
                    <span>Vị trí: <strong className="text-amber-300">{selectedCow.barnId}</strong> ({selectedCow.penLocation})</span>
                  </div>
                </div>
              </div>

              {/* Actions Header Pill */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportPassport}
                  className="px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-neutral-200 border border-white/[0.08] text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Xuất Hộ Chiếu PDF"
                >
                  <Download className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Xuất Hộ Chiếu</span>
                </button>
              </div>
            </div>

            {/* Antibiotic Withholding Warning Notice */}
            {selectedCow.antibioticWithholdingDays > 0 ? (
              <div className="mt-3 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-center gap-3 text-xs text-rose-200">
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
                <div className="flex-1 font-mono">
                  <div className="font-bold flex items-center gap-1.5">
                    <span>CẢNH BÁO AN TOÀN SINH HỌC — CÁCH LY KHÁNG SINH: CÒN {selectedCow.antibioticWithholdingDays} NGÀY</span>
                  </div>
                  <div className="text-[11px] text-rose-300/80 mt-0.5">
                    Hệ thống tự động KHÓA van nạp sữa vào bồn trung tâm khi bò bước vào dàn vắt Rotary 80 chỗ để chống tồn dư kháng sinh.
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-3 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2 text-xs text-emerald-300 font-mono">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>An toàn tồn dư thuốc: Không trong thời gian cách ly kháng sinh (Sữa đạt chuẩn nạp bồn).</span>
              </div>
            )}

            {/* Pedigree Quick Specs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4 pt-3 border-t border-white/[0.06] text-xs font-mono">
              <div className="p-2 rounded bg-black/40 border border-white/[0.04]">
                <div className="text-[10px] text-neutral-500 uppercase">Giống Bò</div>
                <div className="text-white font-medium truncate mt-0.5">{selectedCow.breed}</div>
              </div>
              <div className="p-2 rounded bg-black/40 border border-white/[0.04]">
                <div className="text-[10px] text-neutral-500 uppercase">Chu Kỳ Vắt Sữa</div>
                <div className="text-white font-medium mt-0.5">Lứa {selectedCow.lactation} · DIM {selectedCow.daysInMilk} ngày</div>
              </div>
              <div className="p-2 rounded bg-black/40 border border-white/[0.04]">
                <div className="text-[10px] text-neutral-500 uppercase">Bò Bố (Sire)</div>
                <div className="text-white font-medium truncate mt-0.5">{selectedCow.sire}</div>
              </div>
              <div className="p-2 rounded bg-black/40 border border-white/[0.04]">
                <div className="text-[10px] text-neutral-500 uppercase">Sản Lượng Đỉnh</div>
                <div className="text-amber-400 font-bold mt-0.5">{selectedCow.peakYieldLiters} Lít/ngày</div>
              </div>
            </div>
          </div>

          {/* 2D ANATOMICAL MODEL VIEWPORT (COW2D) */}
          <div className="p-4 rounded-xl bg-[#0e111a] border border-white/[0.08] shadow-sm flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                  MÔ HÌNH QUAN SÁT CHUYỂN ĐỘNG & XƯƠNG KHỚP 2D KINEMATICS
                </h3>
              </div>

              {/* Toggles */}
              <div className="flex items-center gap-2 text-xs font-mono">
                <button
                  onClick={() => setShowSkeleton(!showSkeleton)}
                  className={`px-2.5 py-1 rounded transition-all cursor-pointer border ${
                    showSkeleton
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold'
                      : 'bg-white/[0.04] text-neutral-400 border-white/[0.06]'
                  }`}
                >
                  Khung Xương 18-KP
                </button>
                <button
                  onClick={() => setIsWalking(!isWalking)}
                  className={`px-2.5 py-1 rounded transition-all cursor-pointer border ${
                    isWalking
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 font-bold'
                      : 'bg-white/[0.04] text-neutral-400 border-white/[0.06]'
                  }`}
                >
                  {isWalking ? 'Dáng Đi Bò (On)' : 'Tạm Dừng'}
                </button>
              </div>
            </div>

            {/* 2D Cow Canvas Container */}
            <div className="my-3 p-4 rounded-xl bg-[#05070c] border border-white/[0.06] flex items-center justify-center relative min-h-[220px]">
              <Cow2D
                id={parseInt(selectedCow.id.replace(/\D/g, '') || '8842', 10)}
                cowTag={selectedCow.id}
                isFlagged={selectedCow.status === 'critical'}
                isAlert={selectedCow.status === 'critical'}
                showSkeleton={showSkeleton}
                isLimping={selectedCow.isLimping}
                isWalking={isWalking}
                className="w-full max-w-xl h-auto"
                alertTitle={selectedCow.status === 'critical' ? selectedCow.statusText : undefined}
                alertMetric={selectedCow.lamenessScore > 1 ? `Sprecher ${selectedCow.lamenessScore}` : undefined}
              />

              {/* Gait Metrics Overlay Box */}
              {selectedCow.lamenessScore > 1 && (
                <div className="absolute bottom-3 left-3 p-2.5 rounded-lg bg-black/80 backdrop-blur border border-white/[0.1] text-[11px] font-mono space-y-1">
                  <div className="text-amber-400 font-bold flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5" />
                    <span>ĐIỂM DÁNG ĐI (SPRECHER): {selectedCow.lamenessScore} / 5.0</span>
                  </div>
                  <div className="text-neutral-400">
                    Độ gù cột sống: <strong className="text-white">{selectedCow.spineArchDegree}°</strong> (Gù cả khi đứng & di chuyển)
                  </div>
                  <div className="text-rose-400 font-semibold">
                    Khập khiễng chân sau phải — Bước ngắn & nhấc chân thấp
                  </div>
                </div>
              )}
            </div>

            {/* Quick Diagnostic Description */}
            <div className="p-3 rounded-lg bg-black/40 border border-white/[0.06] text-xs font-mono space-y-1.5">
              <div className="flex items-center justify-between text-neutral-400">
                <span className="flex items-center gap-1.5">
                  <Stethoscope className="w-3.5 h-3.5 text-amber-400" />
                  <span>Chẩn đoán lâm sàng thú y:</span>
                </span>
                <span className="text-white font-medium">{selectedCow.assignedVet}</span>
              </div>
              <p className="text-neutral-300 leading-relaxed">
                {selectedCow.diagnosisNotes}
              </p>
              {selectedCow.treatmentNotes && (
                <div className="pt-1.5 border-t border-white/[0.04] text-[11.5px] text-emerald-400">
                  <strong className="text-emerald-300">Phác đồ xử lý:</strong> {selectedCow.treatmentNotes}
                </div>
              )}
            </div>

          </div>

        </div>

        {/* RIGHT COLUMN: TELEMETRY & HOOF CLAW MAP (5 COLS) */}
        <div className="col-span-12 lg:col-span-5 flex flex-col gap-4">
          
          {/* TAB HEADER */}
          <div className="flex items-center gap-1 bg-[#0e111a] p-1 rounded-xl border border-white/[0.08] text-xs font-mono shrink-0">
            <button
              onClick={() => setActiveTab('telemetry')}
              className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer text-center ${
                activeTab === 'telemetry'
                  ? 'bg-amber-500/20 text-white font-bold border border-amber-500/40'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              Số Liệu Cảm Biến
            </button>
            <button
              onClick={() => setActiveTab('hoof')}
              className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer text-center ${
                activeTab === 'hoof'
                  ? 'bg-amber-500/20 text-white font-bold border border-amber-500/40'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              Bản Đồ Móng ICAR
            </button>
            <button
              onClick={() => setActiveTab('pedigree')}
              className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer text-center ${
                activeTab === 'pedigree'
                  ? 'bg-amber-500/20 text-white font-bold border border-amber-500/40'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              Phả Hệ & Giống
            </button>
          </div>

          {/* TAB 1: SENSOR TELEMETRY & CROSS-SYSTEM TRIANGULATION */}
          {activeTab === 'telemetry' && (
            <div className="flex flex-col gap-4">
              
              {/* 4 Telemetry Metrics Cards */}
              <div className="grid grid-cols-2 gap-3">
                {/* 1. Milk Yield Today */}
                <div className="p-3.5 rounded-xl bg-[#0e111a] border border-white/[0.08] space-y-1">
                  <div className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider flex items-center justify-between">
                    <span>Sản Lượng Sữa</span>
                    <span className="text-cyan-400">Afimilk</span>
                  </div>
                  <div className="text-xl font-bold font-mono text-white flex items-baseline gap-1.5">
                    <span>{selectedCow.milkTodayLiters}</span>
                    <span className="text-xs text-neutral-400 font-normal">Lít / ngày</span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-mono">
                    {selectedCow.milkTodayLiters < selectedCow.milkNormalLiters ? (
                      <span className="text-rose-400 flex items-center gap-0.5">
                        <TrendingDown className="w-3 h-3" />
                        {Math.round(((selectedCow.milkTodayLiters - selectedCow.milkNormalLiters) / selectedCow.milkNormalLiters) * 100)}% (Chuẩn {selectedCow.milkNormalLiters}L)
                      </span>
                    ) : (
                      <span className="text-emerald-400">✓ Đạt chuẩn (+{Math.round(((selectedCow.milkTodayLiters - selectedCow.milkNormalLiters) / selectedCow.milkNormalLiters) * 100)}%)</span>
                    )}
                  </div>
                </div>

                {/* 2. Rumination */}
                <div className="p-3.5 rounded-xl bg-[#0e111a] border border-white/[0.08] space-y-1">
                  <div className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider flex items-center justify-between">
                    <span>Nhai Lại (SCR)</span>
                    <span className="text-purple-400">Vòng Cổ</span>
                  </div>
                  <div className="text-xl font-bold font-mono text-white flex items-baseline gap-1.5">
                    <span>{selectedCow.ruminationMinutes}</span>
                    <span className="text-xs text-neutral-400 font-normal">Phút / 24h</span>
                  </div>
                  <div className="text-[11px] font-mono">
                    {selectedCow.ruminationMinutes < 300 && selectedCow.ruminationMinutes > 0 ? (
                      <span className="text-rose-400 font-bold animate-pulse">
                        ⚠️ Sụt giảm {Math.round(((480 - selectedCow.ruminationMinutes) / 480) * 100)}% (Bỏ ăn)
                      </span>
                    ) : (
                      <span className="text-neutral-400">Chuẩn mục tiêu: 480 phút</span>
                    )}
                  </div>
                </div>

                {/* 3. BCS Body Condition Score */}
                <div className="p-3.5 rounded-xl bg-[#0e111a] border border-white/[0.08] space-y-1">
                  <div className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider flex items-center justify-between">
                    <span>Thể Trạng BCS</span>
                    <span className="text-amber-400">AI Vision</span>
                  </div>
                  <div className="text-xl font-bold font-mono text-white flex items-baseline gap-1.5">
                    <span>{selectedCow.bcsScore}</span>
                    <span className="text-xs text-neutral-400 font-normal">/ 5.0 Điểm</span>
                  </div>
                  <div className="text-[11px] font-mono text-neutral-400">
                    Khoảng lý tưởng: 3.00 – 3.25
                  </div>
                </div>

                {/* 4. Body Temperature */}
                <div className="p-3.5 rounded-xl bg-[#0e111a] border border-white/[0.08] space-y-1">
                  <div className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider flex items-center justify-between">
                    <span>Thân Nhiệt (FLIR)</span>
                    <span className="text-pink-400">Hồng Ngoại</span>
                  </div>
                  <div className="text-xl font-bold font-mono text-white flex items-baseline gap-1.5">
                    <span>{selectedCow.tempC}</span>
                    <span className="text-xs text-neutral-400 font-normal">°C</span>
                  </div>
                  <div className="text-[11px] font-mono">
                    {selectedCow.tempC >= 39.5 ? (
                      <span className="text-rose-400 font-bold">Sốt viêm cấp tính!</span>
                    ) : (
                      <span className="text-emerald-400">✓ Thân nhiệt ổn định</span>
                    )}
                  </div>
                </div>
              </div>

              {/* 7-Day Performance Trend Chart */}
              <div className="p-4 rounded-xl bg-[#0e111a] border border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-white uppercase font-mono tracking-wider flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-cyan-400" />
                    <span>DIỄN BIẾN SẢN LƯỢNG SỮA & NHAI LẠI (7 NGÀY QUA)</span>
                  </div>
                  <span className="text-[10px] font-mono text-neutral-500">Chu kỳ vắt sữa</span>
                </div>

                {/* SVG Trendline */}
                <div className="h-28 w-full bg-[#07090e] rounded-lg border border-white/[0.04] p-2 flex flex-col justify-between">
                  <div className="flex justify-between text-[9px] font-mono text-neutral-500">
                    <span>40L</span>
                    <span>Hôm nay: {selectedCow.milkTodayLiters}L</span>
                  </div>

                  <svg viewBox="0 0 300 60" className="w-full h-16 overflow-visible">
                    {/* Background Grid Lines */}
                    <line x1="0" y1="15" x2="300" y2="15" stroke="rgba(255,255,255,0.05)" strokeDasharray="2,2" />
                    <line x1="0" y1="40" x2="300" y2="40" stroke="rgba(255,255,255,0.05)" strokeDasharray="2,2" />

                    {/* Target baseline line */}
                    <line x1="0" y1="20" x2="300" y2="20" stroke="#38bdf8" strokeWidth="1" strokeDasharray="4,4" opacity="0.4" />

                    {/* Actual curve */}
                    {selectedCow.milkTodayLiters < selectedCow.milkNormalLiters ? (
                      <path
                        d="M 10 22 Q 60 21, 100 20 T 170 24 T 220 38 T 290 52"
                        fill="none"
                        stroke="#f43f5e"
                        strokeWidth="2.5"
                      />
                    ) : (
                      <path
                        d="M 10 24 Q 60 22, 110 20 T 190 19 T 250 18 T 290 17"
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="2.5"
                      />
                    )}

                    {/* Data Points */}
                    <circle cx="10" cy="22" r="3" fill="#38bdf8" />
                    <circle cx="100" cy="20" r="3" fill="#38bdf8" />
                    <circle cx="170" cy="24" r="3" fill="#38bdf8" />
                    <circle 
                      cx="290" 
                      cy={selectedCow.milkTodayLiters < selectedCow.milkNormalLiters ? 52 : 17} 
                      r="4" 
                      fill={selectedCow.milkTodayLiters < selectedCow.milkNormalLiters ? '#f43f5e' : '#10b981'} 
                    />
                  </svg>

                  <div className="flex justify-between text-[9px] font-mono text-neutral-500">
                    <span>T-6 (34.2L)</span>
                    <span>T-4 (33.0L)</span>
                    <span>T-2 (31.5L)</span>
                    <span className="text-white font-bold">Hôm nay ({selectedCow.milkTodayLiters}L)</span>
                  </div>
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div className="p-4 rounded-xl bg-[#0e111a] border border-white/[0.08] space-y-2.5">
                <div className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                  ĐIỀU HÀNH TỰ ĐỘNG HÓA & CAN THIỆP
                </div>

                <button
                  onClick={handleTriggerGate}
                  className="w-full py-2.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs font-mono flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md active:scale-[0.98]"
                >
                  <Zap className="w-4 h-4 fill-black" />
                  <span>PHÁT XUNG PLC CỔNG TÁCH ĐÀN SANG BỆNH XÁ T-01</span>
                </button>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={handleDispatchVet}
                    className="py-2 px-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-white border border-white/[0.08] text-xs font-mono flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    title="Gửi thông báo ưu tiên cao tới Bác sĩ Thú y"
                  >
                    <Stethoscope className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">Điều Động BS</span>
                  </button>

                  <button
                    onClick={() => onNavigateToView?.('vet_command')}
                    className="py-2 px-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-white border border-white/[0.08] text-xs font-mono flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    title="Mở Bệnh Xá Thú Y"
                  >
                    <Activity className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">Bệnh Xá</span>
                  </button>

                  <button
                    onClick={() => onNavigateToView?.('video_wall')}
                    className="py-2 px-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-white border border-white/[0.08] text-xs font-mono flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    title="Xem Camera Trực Tiếp"
                  >
                    <Eye className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="truncate">Tường Cam</span>
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: HOOF CLAW MAP (HOOFANATOMYDIAGRAM) */}
          {activeTab === 'hoof' && (
            <div className="flex flex-col gap-3">
              <HoofAnatomyDiagram
                cowId={selectedCow.id}
                isTreated={selectedCow.status === 'treated'}
              />
              <div className="p-3 rounded-xl bg-[#0e111a] border border-white/[0.08] text-xs font-mono space-y-2">
                <div className="text-amber-400 font-bold">KỸ THUẬT GỌT MÓNG NÂNG CAO TH TRUE MILK:</div>
                <p className="text-neutral-300 text-[11px] leading-relaxed">
                  Quy trình gọt móng chuẩn 5 bước của Viện thú y Hà Lan: Đo độ dài thành móng 7.5cm, làm phẳng đế móng chịu lực, khoét rãnh giảm áp vùng loét số 4, dán guốc gỗ nâng cao 2.5cm cho móng lành đối diện để triệt tiêu ma sát và tì đè.
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: PEDIGREE & GENETICS */}
          {activeTab === 'pedigree' && (
            <div className="p-4 rounded-xl bg-[#0e111a] border border-white/[0.08] space-y-3 text-xs font-mono">
              <div className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>PHẢ HỆ GEN & CHỈ SỐ GIỐNG TPI (GENOMIC INDEX)</span>
              </div>

              <div className="space-y-2 text-[11.5px]">
                <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.04] flex justify-between">
                  <span className="text-neutral-400">Mã Quốc Tế ICAR:</span>
                  <span className="text-white font-bold">{selectedCow.rfidTag}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.04] flex justify-between">
                  <span className="text-neutral-400">Bò Bố (Sire):</span>
                  <span className="text-cyan-300 font-medium">{selectedCow.sire}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.04] flex justify-between">
                  <span className="text-neutral-400">Bò Mẹ (Dam):</span>
                  <span className="text-purple-300 font-medium">{selectedCow.dam}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.04] flex justify-between">
                  <span className="text-neutral-400">Ngày Sinh (DOB):</span>
                  <span className="text-white">{selectedCow.birthDate}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.04] flex justify-between">
                  <span className="text-neutral-400">Chỉ Số Tổng Hợp TPI:</span>
                  <span className="text-emerald-400 font-bold">+2840 TPI (Top 5% Đàn)</span>
                </div>
                <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.04] flex justify-between">
                  <span className="text-neutral-400">Tiềm Năng Di Truyền Sữa:</span>
                  <span className="text-amber-300 font-bold">+1.250 kg Sữa / Chu kỳ 305 ngày</span>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>
      )}

    </div>
  );
}
