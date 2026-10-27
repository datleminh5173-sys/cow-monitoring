import { useState, useRef } from 'react';
import { 
  Activity, 
  AlertTriangle, 
  Play, 
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  ShieldAlert, 
  FileText, 
  UserCheck,
  CheckCircle2,
  TrendingDown,
  GitBranch,
  Clock,
  Sparkles,
  Stethoscope,
  Tablet,
  Dna,
  Lock,
  Camera,
  Layers,
  LayoutList,
  Table as TableIcon
} from 'lucide-react';
import { CowAlert } from '../types';
import HoofAnatomyDiagram from './HoofAnatomyDiagram';

interface VetCommandViewProps {
  alerts: CowAlert[];
  onUpdateAlert?: (updatedAlert: CowAlert) => void;
  onDispatchAction?: (msg: string) => void;
}

export default function VetCommandView({ 
  alerts, 
  onUpdateAlert, 
  onDispatchAction 
}: VetCommandViewProps) {
  const [selectedAlertId, setSelectedAlertId] = useState<string>(alerts[0]?.id || 'ALT-20261022-001');
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'critical' | 'warning' | 'treated'>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [isTabletMode, setIsTabletMode] = useState(false);
  
  // Clinical Video Player Controls State
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(0.5);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(10);

  const selectedAlert = alerts.find(a => a.id === selectedAlertId) || alerts[0];

  const filteredAlerts = alerts.filter(a => {
    if (filterSeverity === 'all') return true;
    if (filterSeverity === 'treated') return a.status === 'treated';
    return a.severity === filterSeverity;
  });

  const handleTogglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleChangeSpeed = (speed: number) => {
    setPlaybackSpeed(speed);
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  };

  const handleStepFrame = (frames: number) => {
    if (!videoRef.current) return;
    videoRef.current.pause();
    setIsPlaying(false);
    const frameDuration = 1 / 30; // 30 FPS
    videoRef.current.currentTime = Math.max(0, Math.min(videoRef.current.duration, videoRef.current.currentTime + frames * frameDuration));
    setCurrentTime(videoRef.current.currentTime);
  };

  const handleSeek = (time: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = time;
    setCurrentTime(time);
  };

  const handleTriggerDraftingGate = (targetCowId?: string) => {
    const alertToRoute = targetCowId ? alerts.find(a => a.cowId === targetCowId) : selectedAlert;
    if (!alertToRoute) return;

    const updated: CowAlert = {
      ...alertToRoute,
      draftingGateStatus: 'routed_to_treatment',
      treatmentNotes: `Đã kích hoạt cổng gạt phân đàn tự động sang Chuồng Thú Y T-02 lúc ${new Date().toLocaleTimeString('vi-VN')}`
    };
    onUpdateAlert?.(updated);
    onDispatchAction?.(`⚡ [PLC CỔNG GẠT PHÂN ĐÀN]: Đã kích hoạt lệnh gạt cho bò #${alertToRoute.cowId}! Bò sẽ tự động rẽ sang Ô Bệnh Xá T-02 khi bước qua đầu đọc RFID dàn vắt sữa.`);
  };

  const handleCompleteTreatment = () => {
    if (!selectedAlert) return;
    const updated: CowAlert = {
      ...selectedAlert,
      status: 'treated',
      draftingGateStatus: 'in_herd',
      treatmentNotes: `Đã hoàn tất phác đồ: Gọt móng kẽ ngón + Dán guốc gỗ + Tiêm Ketoprofen 10% bởi ${selectedAlert.assignedVet || 'BS. Lê Minh Tuấn'}`
    };
    onUpdateAlert?.(updated);
    onDispatchAction?.(`✅ Đã lưu phiếu điều trị bò #${selectedAlert.cowId}. Bò đã bình phục và được phép hòa nhập trở lại đàn sản xuất.`);
  };

  return (
    <div className={`flex-1 flex overflow-hidden p-4 sm:p-6 gap-6 bg-[#0c0e14] ${isTabletMode ? 'text-sm' : 'text-xs'}`}>
      {/* LEFT COLUMN: Cow Queue & Clinical Triage (Supports Card and Dense Table view) */}
      <div className="w-full lg:w-5/12 flex flex-col overflow-hidden space-y-3.5">
        {/* Top Controls: Mode Switch & Field Tablet Mode */}
        <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-amber-400" />
            <h2 className="text-xs font-bold text-white uppercase tracking-wider">
              Bệnh Xá Thú Y & Cổng Phân Đàn
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {/* View Mode Toggle: Cards vs Dense Table */}
            <div className="flex items-center bg-[#141721] p-0.5 rounded-lg border border-white/[0.08]">
              <button
                onClick={() => setViewMode('cards')}
                className={`p-1.5 rounded-md transition-all cursor-pointer ${
                  viewMode === 'cards' ? 'bg-white/10 text-white' : 'text-neutral-400 hover:text-white'
                }`}
                title="Dạng Thẻ Chi Tiết"
              >
                <LayoutList className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-md transition-all cursor-pointer ${
                  viewMode === 'table' ? 'bg-white/10 text-white' : 'text-neutral-400 hover:text-white'
                }`}
                title="Dạng Bảng Tinh Gọn (Quét nhanh 20 bò)"
              >
                <TableIcon className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Field Tablet Mode Toggle */}
            <button
              onClick={() => {
                setIsTabletMode(!isTabletMode);
                onDispatchAction?.(isTabletMode 
                  ? 'Đã chuyển về Giao diện Chuẩn.' 
                  : '[TABLET] Đã bật Chế Độ Máy Tính Bảng Thực Địa: Nút bấm lớn 1 chạm cho găng tay y tế.');
              }}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                isTabletMode 
                  ? 'bg-amber-500 text-black border-amber-400 font-bold shadow-md' 
                  : 'bg-white/[0.04] text-neutral-300 border-white/[0.08] hover:bg-white/[0.08]'
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
              <span>{isTabletMode ? 'Tablet: BẬT' : 'Tablet Thực Địa'}</span>
            </button>
          </div>
        </div>

        {/* Sprecher Clinical Scale Reference (Refined Monochrome Titanium) */}
        <div className="p-3.5 rounded-xl border border-white/[0.08] bg-[#141721] space-y-2 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-white">
            <span className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-amber-400" />
              <span>Thang Điểm Tật Nguyền Sprecher (Chuẩn 1 - 5)</span>
            </span>
            <span className="text-neutral-300 font-mono text-[10px] bg-white/[0.06] px-2 py-0.5 rounded border border-white/[0.08]">
              YOLO26m 18-Keypoints Pose
            </span>
          </div>

          <div className="grid grid-cols-5 gap-1.5 text-center text-xs">
            <div className="p-1.5 rounded-lg bg-white/[0.03] border border-white/[0.06] text-neutral-300">
              <div className="font-bold text-[11px]">Cấp 1</div>
              <div className="text-[9.5px] text-neutral-400">Thẳng lưng</div>
            </div>
            <div className="p-1.5 rounded-lg bg-white/[0.03] border border-white/[0.06] text-neutral-300">
              <div className="font-bold text-[11px]">Cấp 2</div>
              <div className="text-[9.5px] text-neutral-400">Gù khi đi</div>
            </div>
            <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 ring-1 ring-amber-500/20">
              <div className="font-bold text-[11px]">Cấp 3</div>
              <div className="text-[9.5px] text-neutral-300">Gù khi đứng</div>
            </div>
            <div className="p-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300">
              <div className="font-bold text-[11px]">Cấp 4</div>
              <div className="text-[9.5px] text-neutral-300">Khập khiễng</div>
            </div>
            <div className="p-1.5 rounded-lg bg-rose-950/40 border border-rose-500/50 text-rose-200">
              <div className="font-bold text-[11px]">Cấp 5</div>
              <div className="text-[9.5px] text-neutral-300">Liệt chân</div>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center justify-between text-xs px-1">
          <div className="text-neutral-400 font-medium uppercase tracking-wider text-[11px]">
            Hàng Đợi Ca Bệnh ({filteredAlerts.length})
          </div>
          <div className="flex items-center gap-1 bg-[#141721] p-1 rounded-lg border border-white/[0.06]">
            <button
              onClick={() => setFilterSeverity('all')}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-all cursor-pointer ${
                filterSeverity === 'all' ? 'bg-white/10 text-white' : 'text-neutral-400 hover:text-white'
              }`}
            >
              Tất Cả
            </button>
            <button
              onClick={() => setFilterSeverity('critical')}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-all cursor-pointer ${
                filterSeverity === 'critical' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold' : 'text-neutral-400 hover:text-rose-300'
              }`}
            >
              Khẩn Cấp
            </button>
            <button
              onClick={() => setFilterSeverity('treated')}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-all cursor-pointer ${
                filterSeverity === 'treated' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'text-neutral-400 hover:text-emerald-300'
              }`}
            >
              Đã Khỏi
            </button>
          </div>
        </div>

        {/* 1. DENSE TABLE VIEW (When viewMode === 'table') */}
        {viewMode === 'table' ? (
          <div className="flex-1 overflow-y-auto rounded-xl border border-white/[0.08] bg-[#141721] divide-y divide-white/[0.06]">
            <div className="sticky top-0 bg-[#0c0e14] px-3 py-2 text-[10px] font-mono text-neutral-400 uppercase tracking-wider grid grid-cols-12 gap-1 font-bold z-10 border-b border-white/[0.08]">
              <div className="col-span-3">Thẻ Tai / Vị Trí</div>
              <div className="col-span-2 text-center">Sprecher</div>
              <div className="col-span-2 text-center">Sụt Sữa</div>
              <div className="col-span-2 text-center">Kháng Sinh</div>
              <div className="col-span-3 text-right">Lệnh Cổng PLC</div>
            </div>

            {filteredAlerts.map(alert => {
              const isSelected = alert.id === selectedAlertId;
              const isRouted = alert.draftingGateStatus === 'routed_to_treatment';
              const hasAntibiotic = alert.pedigree && alert.pedigree.antibioticWithholdingDaysRemaining > 0;

              return (
                <div
                  key={alert.id}
                  onClick={() => setSelectedAlertId(alert.id)}
                  className={`px-3 py-2.5 grid grid-cols-12 gap-1 items-center transition-colors cursor-pointer text-xs ${
                    isSelected ? 'bg-amber-500/10 text-white font-semibold' : 'hover:bg-white/[0.03] text-neutral-300'
                  }`}
                >
                  <div className="col-span-3">
                    <div className="font-mono font-bold text-amber-400">#{alert.cowId}</div>
                    <div className="text-[10px] text-neutral-400 truncate">{alert.barnId}</div>
                  </div>

                  <div className="col-span-2 text-center font-mono font-bold text-rose-400">
                    {alert.metrics.lamenessScore ? `${alert.metrics.lamenessScore}` : '—'}
                  </div>

                  <div className="col-span-2 text-center font-mono text-amber-300">
                    {alert.metrics.milkDropPct ? `${alert.metrics.milkDropPct}%` : '—'}
                  </div>

                  <div className="col-span-2 text-center">
                    {hasAntibiotic ? (
                      <span className="text-[10px] font-mono text-rose-400 bg-rose-500/15 px-1 py-0.5 rounded border border-rose-500/20">
                        {alert.pedigree?.antibioticWithholdingDaysRemaining}d khóa
                      </span>
                    ) : (
                      <span className="text-[10px] text-neutral-500">—</span>
                    )}
                  </div>

                  <div className="col-span-3 text-right">
                    {isRouted ? (
                      <span className="text-[10px] font-mono text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                        Đã gạt T-02
                      </span>
                    ) : alert.status === 'treated' ? (
                      <span className="text-[10px] font-mono text-neutral-400">Đã khỏi</span>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTriggerDraftingGate(alert.cowId);
                        }}
                        className="px-2 py-1 bg-amber-500 hover:bg-amber-400 text-black font-bold text-[10px] rounded transition-all active:scale-95 cursor-pointer"
                        title="Kích hoạt cổng phân đàn"
                      >
                        Gạt Cổng
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* 2. CARD VIEW (When viewMode === 'cards') */
          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {filteredAlerts.map(alert => {
              const isSelected = alert.id === selectedAlertId;
              const isCrit = alert.severity === 'critical';
              const isTreated = alert.status === 'treated';
              const isRouted = alert.draftingGateStatus === 'routed_to_treatment';
              const hasAntibioticLock = alert.pedigree && alert.pedigree.antibioticWithholdingDaysRemaining > 0;

              return (
                <div
                  key={alert.id}
                  onClick={() => setSelectedAlertId(alert.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer space-y-2.5 relative ${
                    isSelected 
                      ? 'border-amber-500 bg-amber-500/[0.08] shadow-md ring-1 ring-amber-500/30' 
                      : (isTreated
                          ? 'border-white/[0.06] bg-[#141721]/50 opacity-70 hover:opacity-100'
                          : (isCrit 
                              ? 'border-rose-500/30 bg-rose-950/15 hover:border-rose-400/50' 
                              : 'border-white/[0.07] bg-[#141721] hover:border-white/[0.14]'))
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-white/[0.08] text-amber-400 border border-white/[0.06]">
                        #{alert.cowId}
                      </span>
                      <span className="text-xs font-semibold text-white truncate max-w-[200px]">
                        {alert.title}
                      </span>
                    </div>
                    <span className="text-[11px] text-neutral-400 font-mono">{alert.timestamp}</span>
                  </div>

                  <p className="text-xs text-neutral-300 line-clamp-2 leading-relaxed">
                    {alert.description}
                  </p>

                  {/* Triple Metric Badges */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="p-1.5 rounded bg-black/40 border border-white/[0.04] text-center">
                      <div className="text-[10px] text-neutral-400">Sprecher</div>
                      <div className="text-xs font-mono font-bold text-rose-400">
                        {alert.metrics.lamenessScore ? `${alert.metrics.lamenessScore}/5.0` : '—'}
                      </div>
                    </div>
                    <div className="p-1.5 rounded bg-black/40 border border-white/[0.04] text-center">
                      <div className="text-[10px] text-neutral-400">Sụt Sữa Afimilk</div>
                      <div className="text-xs font-mono font-bold text-amber-400">
                        {alert.metrics.milkDropPct ? `${alert.metrics.milkDropPct}%` : '—'}
                      </div>
                    </div>
                    <div className="p-1.5 rounded bg-black/40 border border-white/[0.04] text-center">
                      <div className="text-[10px] text-neutral-400">Nhai Lại SCR</div>
                      <div className="text-xs font-mono font-bold text-blue-400">
                        {alert.metrics.ruminationMinutes ? `${alert.metrics.ruminationMinutes} ph` : '—'}
                      </div>
                    </div>
                  </div>

                  {/* Gate & Vet Status Row */}
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-white/[0.06] text-neutral-400">
                    <span>Chuồng: <strong className="text-neutral-200">{alert.clusterId} · {alert.barnId}</strong></span>
                    
                    <div className="flex items-center gap-1.5">
                      {hasAntibioticLock && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" />
                          Chặn Sữa
                        </span>
                      )}

                      {isRouted ? (
                        <span className="flex items-center gap-1 text-[11px] font-mono text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                          <GitBranch className="w-3 h-3" />
                          Đã Gạt T-02
                        </span>
                      ) : alert.status === 'treated' ? (
                        <span className="flex items-center gap-1 text-[11px] font-mono text-neutral-400 bg-white/[0.04] px-2 py-0.5 rounded">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          Đã Khỏi
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[11px] font-mono text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                          <Clock className="w-3 h-3" />
                          Chờ Gạt
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* RIGHT COLUMN: Case File, Pedigree, Clinical Video Player, Anatomical Hoof Diagram, Gate & Prescriptions */}
      {selectedAlert ? (
        <div className="flex-1 flex flex-col justify-between p-6 rounded-xl border border-white/[0.08] bg-[#141721] overflow-y-auto shadow-xl space-y-6">
          <div className="space-y-6">
            {/* Case Header */}
            <div className="flex flex-wrap items-center justify-between pb-4 border-b border-white/[0.08] gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <span className={`${isTabletMode ? 'text-3xl' : 'text-2xl'} font-bold font-mono text-white tracking-tight`}>
                    Bò #{selectedAlert.cowId}
                  </span>
                  <span className="px-2.5 py-1 rounded text-xs font-mono font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    Cụm {selectedAlert.clusterId} · Chuồng {selectedAlert.barnId}
                  </span>
                  {selectedAlert.status === 'treated' ? (
                    <span className="px-2.5 py-1 rounded text-xs font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      Đã Hoàn Tất Điều Trị
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded text-xs font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30">
                      Cần Can Thiệp Y Tế
                    </span>
                  )}
                </div>
                <div className="text-xs text-neutral-400 mt-1 flex items-center gap-2">
                  <span>Ghi nhận: {selectedAlert.timestamp} hôm nay</span>
                  <span>•</span>
                  <span>Phụ trách: <strong className="text-white">{selectedAlert.assignedVet || 'BS. Lê Minh Tuấn (Ca 1)'}</strong></span>
                </div>
              </div>

              {/* Sprecher & Loss Badge */}
              <div className="flex items-center gap-4">
                <div className="text-right p-3 rounded-lg bg-black/40 border border-white/[0.06]">
                  <div className="text-[11px] text-neutral-400">Sprecher Score</div>
                  <div className="text-2xl font-bold text-rose-400 font-mono">
                    {selectedAlert.metrics.lamenessScore || '3.8'} <span className="text-xs text-neutral-400">/ 5.0</span>
                  </div>
                </div>
                <div className="text-right p-3 rounded-lg bg-black/40 border border-white/[0.06]">
                  <div className="text-[11px] text-neutral-400">Thiệt Hại Sữa Ước Tính</div>
                  <div className="text-2xl font-bold text-amber-400 font-mono">
                    {selectedAlert.metrics.milkDropPct 
                      ? `${Math.abs(Math.round(((selectedAlert.metrics.milkYieldNormal || 32.5) - (selectedAlert.metrics.milkYieldToday || 18.2)) * 30000)).toLocaleString('vi-VN')} đ` 
                      : '429.000 đ'}/ngày
                  </div>
                </div>
              </div>
            </div>

            {/* HOLSTEIN FRIESIAN PEDIGREE & LACTATION TELEMETRY */}
            {selectedAlert.pedigree && (
              <div className="p-4 rounded-xl border border-white/[0.08] bg-[#0c0e14] space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-white">
                  <span className="flex items-center gap-2">
                    <Dna className="w-4 h-4 text-amber-400" />
                    <span>Hồ Sơ Phả Hệ Thuần Chủng & Chu Kỳ Cho Sữa (DIM)</span>
                  </span>
                  <span className="text-[11px] font-mono text-neutral-300">
                    {selectedAlert.pedigree.breed}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                  <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.04]">
                    <div className="text-[10px] text-neutral-400">Bố giống (Sire)</div>
                    <div className="text-white font-bold truncate mt-0.5">{selectedAlert.pedigree.sireName}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.04]">
                    <div className="text-[10px] text-neutral-400">Lứa đẻ & Số ngày (DIM)</div>
                    <div className="text-amber-300 font-bold mt-0.5">
                      Lứa {selectedAlert.pedigree.lactation} · DIM {selectedAlert.pedigree.daysInMilk} ngày
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-black/40 border border-white/[0.04]">
                    <div className="text-[10px] text-neutral-400">Sản lượng đỉnh kỳ</div>
                    <div className="text-emerald-400 font-bold mt-0.5">{selectedAlert.pedigree.peakYieldLiters} Lít/ngày</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-black/40 border border-rose-500/30 bg-rose-950/20">
                    <div className="text-[10px] text-rose-300">Cách ly Kháng Sinh</div>
                    <div className="text-rose-400 font-bold mt-0.5">
                      {selectedAlert.pedigree.antibioticWithholdingDaysRemaining > 0 
                        ? `CÒN ${selectedAlert.pedigree.antibioticWithholdingDaysRemaining} NGÀY KHÓA SỮA` 
                        : 'Không có kháng sinh'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TRIPLE-SYSTEM TELEMETRY COMPARISON (AI + Afimilk + SCR) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-neutral-400 font-semibold uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Đối Chiếu Chéo 3 Hệ Thống Đo Đạc Độc Lập</span>
                </span>
                <span className="text-[11px] text-emerald-400 font-mono">Độ tin cậy liên hệ thống: 98.6%</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* 1. AI Vision Camera */}
                <div className="p-4 rounded-xl bg-black/50 border border-white/[0.08] space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-amber-400">
                    <span>1. Camera Thị Giác AI</span>
                    <span className="text-[10px] font-mono text-neutral-400">YOLO26m</span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-neutral-300">
                      <span>Độ cong gù sống lưng:</span>
                      <strong className="text-rose-400 font-mono">{selectedAlert.metrics.spineArchDegree || 15.2}°</strong>
                    </div>
                    <div className="flex justify-between text-neutral-300">
                      <span>Mức độ bất đối xứng sải:</span>
                      <strong className="text-amber-400 font-mono">34.8%</strong>
                    </div>
                    <div className="flex justify-between text-neutral-300">
                      <span>Chuẩn đoán thị giác:</span>
                      <strong className="text-white">Đau chân sau phải</strong>
                    </div>
                  </div>
                </div>

                {/* 2. Afimilk Milk Meter */}
                <div className="p-4 rounded-xl bg-black/50 border border-white/[0.08] space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-blue-400">
                    <span>2. Đồng Hồ Đo Sữa Afimilk</span>
                    <span className="text-[10px] font-mono text-neutral-400">Dàn Rotary</span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-neutral-300">
                      <span>Sản lượng sữa hôm nay:</span>
                      <strong className="text-amber-400 font-mono">{selectedAlert.metrics.milkYieldToday || 18.2} L</strong>
                    </div>
                    <div className="flex justify-between text-neutral-300">
                      <span>Mức bình thường 7 ngày:</span>
                      <strong className="text-neutral-400 font-mono">{selectedAlert.metrics.milkYieldNormal || 32.5} L</strong>
                    </div>
                    <div className="flex justify-between text-neutral-300">
                      <span>Mức sụt giảm đột ngột:</span>
                      <strong className="text-rose-400 font-mono">{selectedAlert.metrics.milkDropPct || -44.0}%</strong>
                    </div>
                  </div>
                </div>

                {/* 3. SCR Collar Sensor */}
                <div className="p-4 rounded-xl bg-black/50 border border-white/[0.08] space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-purple-400">
                    <span>3. Vòng Cổ Nhai Lại SCR</span>
                    <span className="text-[10px] font-mono text-neutral-400">Allflex IoT</span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-neutral-300">
                      <span>Thời gian nhai lại hôm nay:</span>
                      <strong className="text-amber-400 font-mono">{selectedAlert.metrics.ruminationMinutes || 140} phút</strong>
                    </div>
                    <div className="flex justify-between text-neutral-300">
                      <span>Định mức khỏe mạnh:</span>
                      <strong className="text-neutral-400 font-mono">480 phút</strong>
                    </div>
                    <div className="flex justify-between text-neutral-300">
                      <span>Mức sụt giảm nhai lại:</span>
                      <strong className="text-rose-400 font-mono">{selectedAlert.metrics.ruminationDropPct || -70.8}%</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 🔬 ANATOMICAL HOOF SOLE MAP & CLINICAL ZONES (Replaces camera bullet placeholder!) */}
            <HoofAnatomyDiagram 
              cowId={selectedAlert.cowId} 
              isTreated={selectedAlert.status === 'treated'} 
            />

            {/* 🎥 DEDICATED CLINICAL VIDEO PLAYER WITH FRAME-BY-FRAME SCRUBBING */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Video Player Box */}
              <div className="rounded-xl border border-white/[0.08] overflow-hidden bg-black shadow-inner flex flex-col justify-between">
                {/* Top Clean HUD (Never covers cow hooves) */}
                <div className="px-3.5 py-2 bg-[#181c28] flex items-center justify-between text-xs text-neutral-300 border-b border-white/[0.06]">
                  <span className="flex items-center gap-2">
                    <Activity className="w-3.5 h-3.5 text-amber-400" />
                    <span className="font-semibold text-white">Phân Tích Dáng Đi AI (Khớp Xương 18-kp)</span>
                  </span>
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span className="text-rose-400 font-bold">Lưng gù 15.2°</span>
                    <span>•</span>
                    <span className="text-amber-400 font-bold">{playbackSpeed}x</span>
                  </div>
                </div>

                {/* Video Frame */}
                <div className="relative aspect-video bg-black flex items-center justify-center">
                  <video
                    ref={videoRef}
                    src={selectedAlert.videoSnippetUrl || '/media/demo_pose.mp4'}
                    autoPlay
                    loop
                    muted
                    playsInline
                    onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                    onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 10)}
                    className="w-full h-full object-cover"
                  />

                  {/* Clean Minimalist Corner Badge (Unobtrusive) */}
                  <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/70 backdrop-blur border border-white/10 text-[10px] font-mono text-neutral-300 pointer-events-none">
                    Cam 01 · 1080p · Gait AI Model
                  </div>
                </div>

                {/* Clinical Scrubbing Controls Bar */}
                <div className="p-3 bg-[#11131a] border-t border-white/[0.06] space-y-2 select-none">
                  {/* Timeline Scrubber Slider */}
                  <div className="flex items-center gap-2 text-[10px] font-mono text-neutral-400">
                    <span>{currentTime.toFixed(2)}s</span>
                    <input
                      type="range"
                      min={0}
                      max={duration || 10}
                      step={0.033}
                      value={currentTime}
                      onChange={(e) => handleSeek(parseFloat(e.target.value))}
                      className="flex-1 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-amber-500"
                    />
                    <span>{(duration || 10).toFixed(2)}s</span>
                  </div>

                  {/* Buttons: Play, Step Frame, Speeds */}
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={handleTogglePlay}
                        className="p-1.5 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-white transition-colors cursor-pointer"
                        title={isPlaying ? 'Tạm Dừng' : 'Phát Tiếp'}
                      >
                        {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-white" />}
                      </button>

                      <button
                        onClick={() => handleStepFrame(-1)}
                        className="p-1.5 rounded-md bg-white/[0.04] hover:bg-white/[0.08] text-neutral-300 transition-colors cursor-pointer"
                        title="Lùi 1 Frame (-0.033s)"
                      >
                        <SkipBack className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleStepFrame(1)}
                        className="p-1.5 rounded-md bg-white/[0.04] hover:bg-white/[0.08] text-neutral-300 transition-colors cursor-pointer"
                        title="Tiến 1 Frame (+0.033s)"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Speed Selector Presets */}
                    <div className="flex items-center gap-1 font-mono text-[10px]">
                      {[0.25, 0.5, 1.0].map(s => (
                        <button
                          key={s}
                          onClick={() => handleChangeSpeed(s)}
                          className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                            playbackSpeed === s 
                              ? 'bg-amber-500 text-black font-bold shadow-sm' 
                              : 'bg-white/[0.04] text-neutral-400 hover:text-white'
                          }`}
                        >
                          {s}x
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* AUTO-DRAFTING GATE HARDWARE CONTROL PANEL */}
              <div className="p-4 rounded-xl border border-white/[0.08] bg-[#0c0e14] flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white flex items-center gap-2">
                      <GitBranch className="w-4 h-4 text-emerald-400" />
                      <span>Cổng Phân Đàn Tự Động (Auto-Drafting Gate)</span>
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                      PLC S7-1200 Online
                    </span>
                  </div>

                  <p className="text-xs text-neutral-400 leading-relaxed">
                    Cổng gạt đặt tại lối ra của dàn vắt sữa Rotary 80 chỗ. Khi bò #{selectedAlert.cowId} quét qua đầu đọc thẻ tai RFID, cổng tự động đóng lối về chuồng chính và mở lối sang Chuồng Bệnh Xá Thú Y T-02.
                  </p>

                  <div className="p-3 rounded-lg bg-[#141721] border border-white/[0.06] space-y-1.5 font-mono text-xs">
                    <div className="flex justify-between text-neutral-400">
                      <span>Cổng Gạt 01 (Về Đàn Chính):</span>
                      <strong className={selectedAlert.draftingGateStatus === 'routed_to_treatment' ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                        {selectedAlert.draftingGateStatus === 'routed_to_treatment' ? 'KHÉP LẠI (ĐÃ CHẶN)' : 'MỞ (THÔNG ĐÀN)'}
                      </strong>
                    </div>
                    <div className="flex justify-between text-neutral-400">
                      <span>Cổng Gạt 02 (Sang Chuồng T-02):</span>
                      <strong className={selectedAlert.draftingGateStatus === 'routed_to_treatment' ? 'text-emerald-400 font-bold' : 'text-neutral-500'}>
                        {selectedAlert.draftingGateStatus === 'routed_to_treatment' ? 'MỞ TỰ ĐỘNG (ROUTED)' : 'CHỜ LỆNH PLC'}
                      </strong>
                    </div>
                  </div>
                </div>

                {selectedAlert.draftingGateStatus === 'routed_to_treatment' ? (
                  <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2 font-medium">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span>Lệnh phân đàn đã sẵn sàng! Bò sẽ được gạt sang Chuồng Thú Y T-02 ngay khi kết thúc ca vắt sữa.</span>
                  </div>
                ) : (
                  <button
                    onClick={() => handleTriggerDraftingGate()}
                    className={`${isTabletMode ? 'py-4 text-sm' : 'py-2.5 text-xs'} w-full bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-lg flex items-center justify-center gap-2 transition-all shadow-md active:scale-[0.99] cursor-pointer`}
                  >
                    <GitBranch className="w-4 h-4" />
                    <span>KÍCH HOẠT CỔNG GẠT PHÂN ĐÀN (ROUTED TO PEN T-02)</span>
                  </button>
                )}
              </div>
            </div>

            {/* Clinical Assessment & Prescription Plan */}
            <div className="p-4 rounded-xl bg-[#0c0e14] border border-white/[0.08] space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                <span className="font-semibold text-neutral-200 flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-amber-400" />
                  <span>Phiếu Khám Lâm Sàng & Phác Đồ Điều Trị Thú Y</span>
                </span>
                <span className="text-neutral-400 font-mono text-[11px]">Mã hồ sơ: MED-20261022-{selectedAlert.cowId}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="text-neutral-400 text-[11px]">Chẩn Đoán Bệnh Học:</div>
                  <div className="text-neutral-200 font-medium">
                    Viêm kẽ móng bàn chân sau bên phải (Digital Dermatitis M2) kèm áp xe móng chân. Sức nhai lại giảm mạnh do đau đớn khi đứng tì lực.
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="text-neutral-400 text-[11px]">Phác Đồ Kê Đơn Can Thiệp:</div>
                  <ul className="text-neutral-300 space-y-1 list-disc list-inside">
                    <li>Gọt móng khử trùng, cố định guốc gỗ (Wooden block) nâng chân đau.</li>
                    <li>Tiêm kháng viêm Ketoprofen 10% (30ml) bắp thịt liên tục 3 ngày.</li>
                    <li>Sát trùng xịt Oxytetracycline tại kẽ móng 2 lần/ngày.</li>
                  </ul>
                </div>
              </div>

              {selectedAlert.treatmentNotes && (
                <div className="p-2.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-mono">
                  Ghi chú điều trị: {selectedAlert.treatmentNotes}
                </div>
              )}
            </div>
          </div>

          {/* Action Row */}
          <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3">
            <div className="text-xs text-neutral-400">
              Trạng thái ca: <strong className="text-white capitalize">{selectedAlert.status}</strong> · Cổng: <strong className="text-white capitalize">{selectedAlert.draftingGateStatus}</strong>
            </div>

            <div className="flex items-center gap-3">
              {selectedAlert.status !== 'treated' && (
                <button
                  onClick={handleCompleteTreatment}
                  className={`${isTabletMode ? 'py-3.5 px-6 text-sm' : 'py-2.5 px-4 text-xs'} bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg flex items-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Ký Xác Nhận Hoàn Tất Điều Trị — Cho Bò Về Đàn</span>
                </button>
              )}
              <button
                onClick={() => {
                  onDispatchAction?.(`Đã xuất hồ sơ bệnh án điện tử cho cá thể bò #${selectedAlert.cowId} ra tệp PDF bàn giao.`);
                }}
                className={`${isTabletMode ? 'py-3 px-5 text-sm' : 'py-2.5 px-4 text-xs'} bg-white/[0.06] hover:bg-white/[0.1] text-neutral-200 border border-white/[0.08] rounded-lg flex items-center gap-2 transition-all cursor-pointer`}
              >
                <FileText className="w-4 h-4 text-amber-400" />
                <span>Xuất Bệnh Án PDF</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-neutral-500 text-xs">
          Vui lòng chọn một ca bệnh từ danh sách bên trái để xem chẩn đoán chi tiết.
        </div>
      )}
    </div>
  );
}
