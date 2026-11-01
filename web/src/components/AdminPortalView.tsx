import React, { useState } from 'react';
import { 
  Warehouse, 
  Disc, 
  Stethoscope, 
  Building2, 
  Trash2, 
  Cpu, 
  Server, 
  HardDrive, 
  Sliders, 
  Upload, 
  Check, 
  Zap, 
  Layers, 
  Video, 
  Database, 
  ShieldCheck, 
  AlertCircle, 
  Activity, 
  Sparkles, 
  Plus, 
  CheckCircle2, 
  Play, 
  Pause, 
  RefreshCw,
  X,
  FileCode,
  Gauge,
  ArrowRight
} from 'lucide-react';

import { getStoredBarns, saveStoredBarns, deleteBarn, resetBarnsToDefault, calculateBarnStats, BarnMeta } from '../lib/barnStore';
import BarnManagerModal from './BarnManagerModal';

interface AIModelConfig {
  id: string;
  name: string;
  task: 'pose' | 'detect' | 'ocr' | 'behavior' | 'mastitis';
  taskLabel: string;
  filename: string;
  version: string;
  sizeMb: number;
  accuracy: string;
  framework: 'GPU Accelerated (Tensor Core)' | 'Edge NPU Engine' | 'Standard Engine';
  inputResolution: string;
  isActive: boolean;
  recommendedFps: number;
  latencyMs: number;
}

const INITIAL_MODELS: AIModelConfig[] = [
  {
    id: 'pose-v8.8.3',
    name: 'Mô Hình Khảo Sát Dáng Đi 18 Khớp (Chẩn Đoán Tật Móng)',
    task: 'pose',
    taskLabel: 'Dáng Đi & Viêm Móng',
    filename: 'models/pose/gait_pose_18kp_v8.8.bin',
    version: 'v8.8.3-master',
    sizeMb: 48.7,
    accuracy: 'mAP@50-95: 92.4%',
    framework: 'Standard Engine',
    inputResolution: '896 × 896',
    isActive: true,
    recommendedFps: 30,
    latencyMs: 14.2
  },
  {
    id: 'pose-v8.8-ultra',
    name: 'Mô Hình Khảo Sát Dáng Đi Độ Phân Giải Cao (Ultra 896)',
    task: 'pose',
    taskLabel: 'Dáng Đi & Viêm Móng',
    filename: 'models/pose/gait_pose_ultra_896.bin',
    version: 'v8.8-ultra',
    sizeMb: 503.2,
    accuracy: 'mAP@50-95: 94.8%',
    framework: 'GPU Accelerated (Tensor Core)',
    inputResolution: '896 × 896',
    isActive: false,
    recommendedFps: 25,
    latencyMs: 18.6
  },
  {
    id: 'detect-v6.4',
    name: 'Mô Hình Định Danh Cá Thể & Thể Trạng BCS',
    task: 'detect',
    taskLabel: 'Nhận Diện Cá Thể',
    filename: 'models/detect/cow_detection_bcs_v6.4.bin',
    version: 'v6.4-master',
    sizeMb: 44.0,
    accuracy: 'mAP@50: 95.1%',
    framework: 'Standard Engine',
    inputResolution: '640 × 640',
    isActive: true,
    recommendedFps: 30,
    latencyMs: 9.8
  },
  {
    id: 'detect-v6.3',
    name: 'Mô Hình Định Danh Chuồng Trại Chuẩn Hóa',
    task: 'detect',
    taskLabel: 'Nhận Diện Cá Thể',
    filename: 'models/detect/cow_detection_std_v6.3.bin',
    version: 'v6.3-master',
    sizeMb: 44.0,
    accuracy: 'mAP@50: 93.6%',
    framework: 'GPU Accelerated (Tensor Core)',
    inputResolution: '640 × 640',
    isActive: false,
    recommendedFps: 30,
    latencyMs: 7.4
  },
  {
    id: 'ocr-eartag',
    name: 'Mô Hình Nhận Diện Thẻ Tai Tự Động (RFID / OCR)',
    task: 'ocr',
    taskLabel: 'Số Thẻ Tai RFID / OCR',
    filename: 'models/ocr/eartag_rfid_ocr_best.bin',
    version: 'v2.1-best',
    sizeMb: 32.8,
    accuracy: 'Character Accuracy: 99.4%',
    framework: 'Standard Engine',
    inputResolution: '128 × 32',
    isActive: true,
    recommendedFps: 20,
    latencyMs: 5.6
  },
  {
    id: 'behavior-v4',
    name: 'Mô Hình Phân Tích Hành Vi & Chu Kỳ Động Dục',
    task: 'behavior',
    taskLabel: 'Hành Vi & Động Dục',
    filename: 'models/stage4/behavior_cycle_best.bin',
    version: 'v4.0-best',
    sizeMb: 44.0,
    accuracy: 'F1-Score: 96.2%',
    framework: 'Standard Engine',
    inputResolution: '640 × 640',
    isActive: true,
    recommendedFps: 15,
    latencyMs: 12.1
  },
  {
    id: 'mastitis-v2',
    name: 'Mastitis Thermal Diagnostic AI',
    task: 'mastitis',
    taskLabel: 'Tầm Soát Viêm Vú & Sốt',
    filename: 'models/mastitis/mastitis_thermal_best.bin',
    version: 'v2.0-best',
    sizeMb: 20.8,
    accuracy: 'Sensitivity: 91.0%',
    framework: 'Standard Engine',
    inputResolution: '640 × 640',
    isActive: false,
    recommendedFps: 15,
    latencyMs: 11.4
  }
];

interface AdminPortalViewProps {
  onDispatchAction?: (msg: string) => void;
  theme?: 'dark' | 'light';
}

export default function AdminPortalView({ onDispatchAction, theme = 'dark' }: AdminPortalViewProps) {
  const isLight = theme === 'light';
  const [activeTab, setActiveTab] = useState<'models' | 'tuning' | 'streams' | 'barns' | 'cloud'>('models');
  const [barns, setBarns] = useState<BarnMeta[]>(() => getStoredBarns());
  const [isBarnManagerModalOpen, setIsBarnManagerModalOpen] = useState(false);
  const barnStats = calculateBarnStats(barns);
  const [models, setModels] = useState<AIModelConfig[]>(INITIAL_MODELS);
  const [selectedEngine, setSelectedEngine] = useState<'gpu_tensor' | 'dedicated' | 'edge_npu'>('gpu_tensor');
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  // New Model Form State
  const [newModelName, setNewModelName] = useState('');
  const [newModelTask, setNewModelTask] = useState<'pose' | 'detect' | 'ocr' | 'behavior'>('pose');
  const [newModelFilename, setNewModelFilename] = useState('');
  const [newModelVersion, setNewModelVersion] = useState('v1.0');
  const [newModelResolution, setNewModelResolution] = useState('896 × 896');

  // Tuning Parameters
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.55);
  const [iouThreshold, setIouThreshold] = useState(0.45);
  const [sprecherThreshold, setSprecherThreshold] = useState(3.0);
  const [feverThreshold, setFeverThreshold] = useState(39.5);
  const [fpsCap, setFpsCap] = useState(30);

  // Layer Toggles
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [showBbox, setShowBbox] = useState(true);
  const [showGaitTrail, setShowGaitTrail] = useState(true);
  const [showEarTagOcr, setShowEarTagOcr] = useState(true);
  const [showThermalOverlay, setShowThermalOverlay] = useState(false);

  // Video Streaming State
  const [selectedStreamSource, setSelectedStreamSource] = useState('demo_behavior.mp4');
  const [isPlaying, setIsPlaying] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);

  const handleActivateModel = (id: string, task: string) => {
    setModels(prev =>
      prev.map(m => {
        if (m.task === task) {
          return { ...m, isActive: m.id === id };
        }
        return m;
      })
    );
    const active = models.find(m => m.id === id);
    onDispatchAction?.(`⚡ Đã kích hoạt mô hình: ${active?.name}`);
  };

  const handleRegisterModel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModelName.trim()) return;

    const taskLabels: Record<string, string> = {
      pose: 'Dáng Đi & Viêm Móng',
      detect: 'Nhận Diện Cá Thể',
      ocr: 'Số Thẻ Tai RFID / OCR',
      behavior: 'Hành Vi & Động Dục'
    };

    const newModel: AIModelConfig = {
      id: `model-${Date.now()}`,
      name: newModelName,
      task: newModelTask,
      taskLabel: taskLabels[newModelTask] || 'Thị Giác AI',
      filename: newModelFilename || `models/${newModelTask}/${newModelName.toLowerCase().replace(/\s+/g, '_')}.pt`,
      version: newModelVersion,
      sizeMb: 45.2,
      accuracy: 'mAP@50: 95.8% (Mới)',
      framework: 'Standard Engine',
      inputResolution: newModelResolution,
      isActive: false,
      recommendedFps: 30,
      latencyMs: 13.5
    };

    setModels(prev => [newModel, ...prev]);
    setIsUploadOpen(false);
    setNewModelName('');
    setNewModelFilename('');
    onDispatchAction?.(`✓ Đã đăng ký mô hình AI mới: ${newModel.name}`);
  };

  return (
    <div className={`flex-1 flex flex-col h-full ${isLight ? 'bg-[#f0f2f5] text-slate-800' : 'bg-[#0a0a0c] text-white'} overflow-hidden select-none`}>
      
      {/* 1. TOP HEADER & TABS NAVIGATION */}
      <header className={`px-5 py-3.5 ${isLight ? 'bg-white border-slate-200' : 'bg-[#131418] border-[#24252a]'} border-b flex flex-wrap items-center justify-between gap-3 shrink-0`}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-500 shadow-sm">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h1 className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'} flex items-center gap-2`}>
              <span>Trung Tâm Quản Trị Hệ Thống & Mô Hình AI</span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-400 text-black uppercase">
                Admin Control
              </span>
            </h1>
            <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-neutral-400'} mt-0.5`}>
              Quản lý mô hình thị giác máy tính, tinh chỉnh tham số AI sinh học & hạ tầng máy chủ
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className={`flex items-center rounded-xl ${isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#141519] border-[#28292f]'} p-1 border text-xs font-mono`}>
          {[
            { id: 'models', label: 'Mô Hình AI', icon: Cpu },
            { id: 'tuning', label: 'Tinh Chỉnh Tham Số', icon: Sliders },
            { id: 'streams', label: 'Luồng Video', icon: Video },
            { id: 'barns', label: 'Chuồng Nuôi & Vắt Sữa', icon: Warehouse },
            { id: 'cloud', label: 'Hạ Tầng Cloud & DB', icon: Database }
          ].map(tab => {
            const Icon = tab.icon;
            const isCur = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition font-medium cursor-pointer ${
                  isCur
                    ? isLight ? 'bg-white text-slate-900 font-bold shadow-xs' : 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md'
                    : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-neutral-400 hover:text-white hover:bg-[#25262c]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* 2. BODY CHÍNH CỦA ADMIN PORTAL */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">

        {/* =================================================================== */}
        {/* TAB 1: QUẢN LÝ & CẬP NHẬT MÔ HÌNH AI (MODEL HUB)                   */}
        {/* =================================================================== */}
        {activeTab === 'models' && (
          <div className="space-y-4">
            
            {/* Thanh công cụ: Tăng tốc phần cứng + Nút Đăng ký Model Mới */}
            <div className={`flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border shadow-2xs ${
              isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#111215] border border-[#24252a] text-white"
            }`}>
              <div className="flex items-center gap-3">
                <span className={`text-xs font-mono font-bold flex items-center gap-1.5 ${isLight ? "text-slate-800" : "text-neutral-300"}`}>
                  <Zap className="w-4 h-4 text-amber-500" />
                  <span>Bộ Tăng Tốc Gia Tốc AI:</span>
                </span>
                <div className="flex items-center gap-1.5 text-xs font-mono">
                  {[
                    { id: 'gpu_tensor', name: 'Tăng Tốc Phần Cứng GPU (Siêu tốc 4.2ms)' },
                    { id: 'dedicated', name: 'Bộ Xử Lý Thị Giác Chuyên Dụng (12.8ms)' },
                    { id: 'edge_npu', name: 'Bộ Xử Lý Biên Edge NPU (24.5ms)' }
                  ].map(eng => (
                    <button
                      key={eng.id}
                      onClick={() => {
                        setSelectedEngine(eng.id as any);
                        onDispatchAction?.(`⚡ Đã chuyển sang Engine: ${eng.name}`);
                      }}
                      className={`px-3 py-1.5 rounded-lg border transition cursor-pointer text-[11px] ${
                        selectedEngine === eng.id
                          ? (isLight ? 'bg-amber-400 text-slate-900 font-bold border-amber-500 shadow-xs' : 'bg-amber-400 text-black font-bold border-amber-300 shadow-sm')
                          : (isLight ? 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200 hover:text-slate-900' : 'bg-[#18191d] text-neutral-400 border border-[#28292f] hover:text-white hover:bg-[#25262c]')
                      }`}
                    >
                      {eng.name}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setIsUploadOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#45454a] hover:bg-[#525258] text-white border border-[#71717a] text-xs font-mono font-bold transition shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Cập Nhật / Đăng Ký Model Mới</span>
              </button>
            </div>

            {/* Danh sách các mô hình AI đang triển khai */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {models.map(m => (
                <div
                  key={m.id}
                  className={`p-3.5 rounded-xl border flex flex-col justify-between transition-all relative shadow-2xs ${
                    m.isActive
                      ? (isLight ? 'bg-emerald-50/80 border-emerald-400 shadow-sm ring-1 ring-emerald-400/30 text-slate-800' : 'bg-[#2a2b30] border-2 border-[#71717a] shadow-md ring-1 ring-white/10 text-white')
                      : (isLight ? 'bg-white border-slate-200 hover:border-slate-300 text-slate-800' : 'bg-[#111215] border border-[#24252a] hover:border-[#71717a] text-white')
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase border ${
                        isLight ? "bg-slate-100 text-slate-700 border-slate-200" : "bg-black/40 text-neutral-300 border-white/10"
                      }`}>
                        {m.taskLabel}
                      </span>
                      {m.isActive ? (
                        <span className={`flex items-center gap-1 text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${
                          isLight ? "text-emerald-700 bg-emerald-100 border-emerald-300" : "text-emerald-400 bg-emerald-950/40 border-emerald-500/30"
                        }`}>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Đang Sử Dụng</span>
                        </span>
                      ) : (
                        <span className={`text-[10.5px] font-mono ${isLight ? "text-slate-400" : "text-neutral-500"}`}>Sẵn sàng</span>
                      )}
                    </div>

                    <div>
                      <h3 className={`text-sm font-bold leading-tight ${isLight ? "text-slate-900" : "text-white"}`}>
                        {m.name}
                      </h3>
                      <p className={`text-[11px] font-mono truncate mt-1 ${isLight ? "text-slate-500" : "text-neutral-400"}`} title={m.filename}>
                        {m.filename}
                      </p>
                    </div>

                    <div className={`grid grid-cols-2 gap-2 text-[11px] font-mono pt-2 border-t ${isLight ? "border-slate-200" : "border-white/5"}`}>
                      <div>
                        <span className={`block ${isLight ? "text-slate-400" : "text-neutral-500"}`}>Độ chính xác:</span>
                        <span className={`font-bold ${isLight ? "text-emerald-700" : "text-emerald-400"}`}>{m.accuracy}</span>
                      </div>
                      <div>
                        <span className={`block ${isLight ? "text-slate-400" : "text-neutral-500"}`}>Độ phân giải:</span>
                        <span className={isLight ? "text-slate-700 font-semibold" : "text-neutral-200"}>{m.inputResolution}</span>
                      </div>
                      <div>
                        <span className={`block ${isLight ? "text-slate-400" : "text-neutral-500"}`}>Định dạng file:</span>
                        <span className={isLight ? "text-amber-700 font-semibold" : "text-amber-300"}>{m.framework}</span>
                      </div>
                      <div>
                        <span className={`block ${isLight ? "text-slate-400" : "text-neutral-500"}`}>Độ trễ xử lý:</span>
                        <span className={isLight ? "text-slate-700 font-semibold" : "text-neutral-200"}>{m.latencyMs} ms / frame</span>
                      </div>
                    </div>
                  </div>

                  <div className={`pt-3 mt-3 border-t flex items-center justify-between ${isLight ? "border-slate-200" : "border-white/10"}`}>
                    <span className={`text-[10.5px] font-mono ${isLight ? "text-slate-500" : "text-neutral-400"}`}>
                      Dung lượng: <strong className={isLight ? "text-slate-800" : "text-neutral-200"}>{m.sizeMb} MB</strong>
                    </span>
                    {!m.isActive && (
                      <button
                        onClick={() => handleActivateModel(m.id, m.task)}
                        className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition cursor-pointer border ${
                          isLight
                            ? "bg-slate-100 hover:bg-emerald-600 hover:text-white text-emerald-700 border-slate-300"
                            : "bg-[#242430] hover:bg-emerald-600 hover:text-white text-emerald-400 border-emerald-500/30"
                        }`}
                      >
                        Kích Hoạt Model
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 2: TINH CHỈNH THAM SỐ THỊ GIÁC AI (INFERENCE TUNING)            */}
        {/* =================================================================== */}
        {activeTab === 'tuning' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            
            {/* Khối Trượt Tham Số */}
            <div className={`p-4 rounded-xl border space-y-4 shadow-2xs ${isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#111215] border border-[#24252a] text-white"}`}>
              <div className="flex items-center gap-2 pb-2 border-b border-white/10">
                <Sliders className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold uppercase tracking-wider font-mono text-neutral-300">
                  1. Ngưỡng Nhận Diện & Điểm Chẩn Đoán
                </span>
              </div>

              {/* Confidence */}
              <div className="space-y-1.5 font-mono text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-neutral-300">Ngưỡng Tin Cậy (Confidence Threshold):</span>
                  <strong className="text-emerald-400 text-sm font-bold">{(confidenceThreshold * 100).toFixed(0)}%</strong>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="0.95"
                  step="0.05"
                  value={confidenceThreshold}
                  onChange={e => setConfidenceThreshold(parseFloat(e.target.value))}
                  className="w-full accent-emerald-400 cursor-pointer h-1.5 bg-[#242430] rounded"
                />
                <div className="flex justify-between text-[10px] text-neutral-500">
                  <span>10% (Nhạy nhất, dễ nhận nhầm)</span>
                  <span>55% (Chuẩn thực tế)</span>
                  <span>95% (Khắt khe nhất)</span>
                </div>
              </div>

              {/* IoU NMS */}
              <div className="space-y-1.5 font-mono text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-neutral-300">Ngưỡng Lọc Trùng Khung (NMS IoU):</span>
                  <strong className="text-amber-400 text-sm font-bold">{(iouThreshold * 100).toFixed(0)}%</strong>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="0.8"
                  step="0.05"
                  value={iouThreshold}
                  onChange={e => setIouThreshold(parseFloat(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer h-1.5 bg-[#242430] rounded"
                />
                <div className="flex justify-between text-[10px] text-neutral-500">
                  <span>20% (Lọc mạnh, tránh khung đè)</span>
                  <span>45% (Tối ưu chuồng trại)</span>
                  <span>80% (Giữ nhiều khung)</span>
                </div>
              </div>

              {/* Sprecher threshold */}
              <div className="space-y-1.5 font-mono text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-neutral-300">Ngưỡng Báo Đau Móng (Điểm Sprecher):</span>
                  <strong className="text-rose-400 text-sm font-bold">≥ {sprecherThreshold.toFixed(1)} / 5.0</strong>
                </div>
                <input
                  type="range"
                  min="2.0"
                  max="4.0"
                  step="0.1"
                  value={sprecherThreshold}
                  onChange={e => setSprecherThreshold(parseFloat(e.target.value))}
                  className="w-full accent-rose-400 cursor-pointer h-1.5 bg-[#242430] rounded"
                />
                <div className="flex justify-between text-[10px] text-neutral-500">
                  <span>2.0 (Nhẹ, đi chậm)</span>
                  <span>3.0 (Điểm cong gù - Chuẩn khám)</span>
                  <span>4.0 (Què nặng, 3 chân)</span>
                </div>
              </div>

              {/* Fever threshold */}
              <div className="space-y-1.5 font-mono text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-neutral-300">Ngưỡng Nghi Sốt Thân Nhiệt:</span>
                  <strong className="text-yellow-400 text-sm font-bold">≥ {feverThreshold.toFixed(1)}°C</strong>
                </div>
                <input
                  type="range"
                  min="38.5"
                  max="40.5"
                  step="0.1"
                  value={feverThreshold}
                  onChange={e => setFeverThreshold(parseFloat(e.target.value))}
                  className="w-full accent-yellow-400 cursor-pointer h-1.5 bg-[#242430] rounded"
                />
                <div className="flex justify-between text-[10px] text-neutral-500">
                  <span>38.5°C (Bình thường)</span>
                  <span>39.5°C (Ngưỡng báo động)</span>
                  <span>40.5°C (Sốt nguy kịch)</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => onDispatchAction?.('✓ Đã cập nhật và đồng bộ toàn bộ tham số suy luận AI!')}
                  className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-bold text-xs transition cursor-pointer"
                >
                  Áp Dụng Tham Số Lên Toàn Bộ Camera
                </button>
              </div>
            </div>

            {/* Bật/Tắt Các Lớp Hiển Thị Thị Giác (Overlays) */}
            <div className={`p-4 rounded-xl border space-y-4 shadow-2xs ${isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#111215] border border-[#24252a] text-white"}`}>
              <div className="flex items-center gap-2 pb-2 border-b border-white/10">
                <Layers className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-bold uppercase tracking-wider font-mono text-neutral-300">
                  2. Lớp Hiển Thị Trực Quan (Vision Overlays)
                </span>
              </div>

              <div className="space-y-2.5">
                {[
                  { label: 'Khung xương dáng đi (17 Khớp Pose)', desc: 'Vẽ sơ đồ nối sống lưng và 4 chân bò', state: showSkeleton, setter: setShowSkeleton },
                  { label: 'Khung nhận diện cá thể (Bounding Box)', desc: 'Đóng khung viền tracking từng con bò', state: showBbox, setter: setShowBbox },
                  { label: 'Vệt di chuyển phân tích bước chân (Gait Trail)', desc: 'Vẽ quỹ đạo chân bước để đo pha chịu lực', state: showGaitTrail, setter: setShowGaitTrail },
                  { label: 'Nhận diện số thẻ tai tự động (Ear Tag OCR)', desc: 'Hiển thị mã số RFID trên đầu bò', state: showEarTagOcr, setter: setShowEarTagOcr },
                  { label: 'Lớp phủ camera nhiệt (Thermal Heatmap)', desc: 'Phổ màu nhiệt hồng ngoại vùng trán và hốc mắt', state: showThermalOverlay, setter: setShowThermalOverlay }
                ].map((item, idx) => (
                  <label key={idx} className="flex items-center justify-between p-2.5 rounded-lg bg-[#363636] border border-[#262632] cursor-pointer hover:bg-[#20202a] transition">
                    <div>
                      <div className="text-xs font-bold text-white">{item.label}</div>
                      <div className="text-[11px] text-neutral-400">{item.desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={item.state}
                      onChange={e => item.setter(e.target.checked)}
                      className="w-4 h-4 accent-emerald-400 rounded cursor-pointer"
                    />
                  </label>
                ))}
              </div>

              {/* Tốc độ xử lý khung hình (FPS Cap) */}
              <div className="pt-2 border-t border-white/10 space-y-2">
                <div className="text-xs font-mono text-neutral-300">Tốc độ xử lý khung hình (FPS Cap):</div>
                <div className="grid grid-cols-4 gap-2 font-mono text-xs">
                  {[15, 25, 30, 60].map(fps => (
                    <button
                      key={fps}
                      onClick={() => {
                        setFpsCap(fps);
                        onDispatchAction?.(`Đã đặt tốc độ xử lý: ${fps} FPS`);
                      }}
                      className={`py-1.5 rounded-lg border transition cursor-pointer font-bold ${
                        fpsCap === fps
                          ? 'bg-cyan-500 text-black border-cyan-400'
                          : 'bg-[#1e1e24] text-neutral-400 hover:text-white border-[#2e2e38]'
                      }`}
                    >
                      {fps} FPS
                    </button>
                  ))}
                </div>
              </div>
            </div>

          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 3: NGUỒN VIDEO & LUỒNG CAMERA (STREAMS & RTSP)                 */}
        {/* =================================================================== */}
        {activeTab === 'streams' && (
          <div className="space-y-4">
            
            <div className={`p-4 rounded-xl border space-y-3 shadow-2xs ${isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#111215] border border-[#24252a] text-white"}`}>
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Video className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold uppercase tracking-wider font-mono text-neutral-300">
                    Nguồn Phát Video Kiểm Thử & Luồng RTSP Trực Tiếp
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setIsPlaying(!isPlaying);
                      onDispatchAction?.(isPlaying ? 'Đã tạm dừng phát' : 'Đang tiếp tục phát');
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono font-bold cursor-pointer transition ${
                      isPlaying ? 'bg-amber-500 text-black' : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? 'Tạm Dừng' : 'Phát Tiếp'}</span>
                  </button>
                </div>
              </div>

              {/* Danh sách video mẫu có sẵn */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 font-mono text-xs">
                {[
                  { file: 'demo_behavior.mp4', title: 'Video Khảo Sát Hành Vi Chuồng 166m', dur: '56.5 phút · 67,760 frames', resolution: '1920 × 1080' },
                  { file: 'demo_pose.mp4', title: 'Video Lối Đi Bê Tông (Bắt Dáng Đi)', dur: '12.4 phút · 14,880 frames', resolution: '2688 × 1520' },
                  { file: 'demo_eartag.mp4', title: 'Video Cổng Vắt Sữa (Đọc Số Tai)', dur: '08.2 phút · 9,840 frames', resolution: '3840 × 2160' },
                  { file: 'rtsp_live_stream', title: 'Luồng RTSP 24 Camera Trực Tiếp', dur: 'Realtime Live 24/7', resolution: '4K PoE' }
                ].map(v => (
                  <button
                    key={v.file}
                    onClick={() => {
                      setSelectedStreamSource(v.file);
                      onDispatchAction?.(`Đã chuyển sang nguồn phát: ${v.title}`);
                    }}
                    className={`p-3 rounded-xl border text-left transition flex flex-col justify-between cursor-pointer ${
                      selectedStreamSource === v.file
                        ? 'bg-[#181a24] border-emerald-500 shadow-md ring-1 ring-emerald-500/40 text-white'
                        : 'bg-[#18181e] border-[#26262e] text-neutral-300 hover:bg-[#1e1e24]'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-xs truncate">{v.title}</div>
                      <div className="text-[10px] text-neutral-400 mt-1">{v.dur}</div>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-emerald-400 mt-2 pt-2 border-t border-white/5">
                      <span>{v.resolution}</span>
                      <span>{selectedStreamSource === v.file ? '● Đang chọn' : 'Chọn'}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 4: HẠ TẦNG CLOUD & DATABASE ARCHITECTURE                         */}
        {/* =================================================================== */}
        {activeTab === 'cloud' && (
          <div className="space-y-4">
            
            {/* Kiến Trúc 3 Tầng Cloud Thực Tế */}
            <div className={`p-4 rounded-xl border space-y-4 shadow-2xs ${isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#111215] border border-[#24252a] text-white"}`}>
              <div className="flex items-center gap-2 pb-2 border-b border-white/10">
                <Database className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold uppercase tracking-wider font-mono text-neutral-300">
                  Kiến Trúc Toàn Diện Hệ Thống (Frontend — Backend AI — Database)
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono">
                
                {/* Tầng 1: Frontend */}
                <div className="p-3.5 rounded-xl bg-[#18191d] border border-[#28292f] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">1. Frontend Web Client</span>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      Port 5174 · Active
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-400 font-sans">
                    React 19 + TypeScript + Tailwind CSS (PWA Offline-First, hỗ trợ chế độ Sáng/Tối, biểu đồ Bento).
                  </p>
                  <div className="text-[10.5px] text-neutral-400 space-y-1 pt-2 border-t border-white/5">
                    <div>· Single Source of Truth: 1,840 con</div>
                    <div>· Điều hướng 7 phân vùng chuồng</div>
                    <div>· Kết nối WebSocket & RTSP Player</div>
                  </div>
                </div>

                {/* Tầng 2: Backend AI */}
                <div className="p-3.5 rounded-xl bg-[#18191d] border border-[#28292f] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">2. Backend AI Gateway</span>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                      Port 8090 · Live Server
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-400 font-sans">
                    Máy chủ AI Gateway xử lý luồng camera độ trễ thấp, bóc tách 18 khớp dáng đi & nhận diện thẻ tai tự động.
                  </p>
                  <div className="text-[10.5px] text-neutral-400 space-y-1 pt-2 border-t border-white/5">
                    <div>· Multi-thread Frame Ingestion</div>
                    <div>· Dynamic Model Hot-Reloading</div>
                    <div>· RESTful APIs: `/api/state`, `/api/health`</div>
                  </div>
                </div>

                {/* Tầng 3: Database */}
                <div className="p-3.5 rounded-xl bg-[#18191d] border border-[#28292f] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">3. Database Schema</span>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      SQLite / PostgreSQL
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-400 font-sans">
                    Cơ sở dữ liệu lưu trữ lịch sử theo dõi (`database/schema.sql`): Đàn bò, Dấu vết Camera, Lịch sử bệnh Sprecher.
                  </p>
                  <div className="text-[10.5px] text-neutral-400 space-y-1 pt-2 border-t border-white/5">
                    <div>· Table `cows`, `cameras`, `tracks`</div>
                    <div>· Table `behavior_events`, `health_alerts`</div>
                    <div>· Tương thích Cloud Database / Docker</div>
                  </div>
                </div>

              </div>
            </div>

            {/* Giám Sát Tài Nguyên Máy Chủ */}
            <div className="p-4 rounded-xl bg-[#18191d] border border-[#28292f] space-y-3 font-mono">
              <div className="text-xs font-bold uppercase tracking-wider text-neutral-300 pb-2 border-b border-white/10">
                Tài Nguyên Phần Cứng Máy Chủ Hiện Tại (Server Hardware Telemetry)
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#18191d] border border-[#28292f]">
                  <span className="text-neutral-400 block text-[11px]">NVIDIA GPU VRAM</span>
                  <strong className="text-emerald-400 text-base mt-1 block">7.8 GB / 24 GB</strong>
                  <span className="text-[10px] text-neutral-500">RTX 4090 · Đang tải 32.5%</span>
                </div>
                <div className="p-3 rounded-lg bg-[#18191d] border border-[#28292f]">
                  <span className="text-neutral-400 block text-[11px]">CPU Usage</span>
                  <strong className="text-cyan-400 text-base mt-1 block">18.4%</strong>
                  <span className="text-[10px] text-neutral-500">16 Cores · 32 Threads</span>
                </div>
                <div className="p-3 rounded-lg bg-[#18191d] border border-[#28292f]">
                  <span className="text-neutral-400 block text-[11px]">Độ Trễ Suy Luận</span>
                  <strong className="text-amber-400 text-base mt-1 block">14.2 ms</strong>
                  <span className="text-[10px] text-neutral-500">FPS thực tế: 70.4 FPS</span>
                </div>
                <div className="p-3 rounded-lg bg-[#18191d] border border-[#28292f]">
                  <span className="text-neutral-400 block text-[11px]">Trạng Thái Kết Nối</span>
                  <strong className="text-emerald-400 text-base mt-1 block">100% ONLINE</strong>
                  <span className="text-[10px] text-neutral-500">Đồng bộ 30/30 Camera</span>
                </div>
              </div>
            </div>

          </div>
        )}

      </div>

      {/* =================================================================== */}
      {/* MODAL: ĐĂNG KÝ / CẬP NHẬT MODEL MỚI                                 */}
      {/* =================================================================== */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className={`border rounded-2xl w-full max-w-lg p-5 space-y-4 shadow-2xl ${
            isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#111215] border border-[#24252a] text-white"
          }`}>
            <div className={`flex items-center justify-between pb-3 border-b ${isLight ? "border-slate-200" : "border-white/10"}`}>
              <div className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-emerald-500" />
                <h3 className={`text-sm font-bold ${isLight ? "text-slate-900" : "text-white"}`}>Đăng Ký & Cập Nhật Mô Hình AI Mới</h3>
              </div>
              <button
                onClick={() => setIsUploadOpen(false)}
                className={`p-1 rounded-lg transition ${isLight ? "text-slate-500 hover:text-slate-900 hover:bg-slate-100" : "text-neutral-400 hover:text-white hover:bg-white/10"}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRegisterModel} className="space-y-3 font-mono text-xs">
              <div>
                <label className="block text-neutral-300 mb-1">Tên Mô Hình AI:</label>
                <input
                  type="text"
                  required
                  value={newModelName}
                  onChange={e => setNewModelName(e.target.value)}
                  placeholder="Ví dụ: AI Khảo Sát Dáng Đi v9.0..."
                  className="w-full bg-[#1c1c24] border border-[#2e2e38] rounded-lg px-3 py-2 text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-300 mb-1">Loại Bài Toán AI:</label>
                  <select
                    value={newModelTask}
                    onChange={e => setNewModelTask(e.target.value as any)}
                    className="w-full bg-[#1c1c24] border border-[#2e2e38] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="pose">Dáng Đi & Khung Xương (Pose)</option>
                    <option value="detect">Nhận Diện Thể Trạng (Detection)</option>
                    <option value="ocr">Đọc Số Thẻ Tai (OCR)</option>
                    <option value="behavior">Hành Vi & Động Dục (Behavior)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-neutral-300 mb-1">Phiên Bản (Version):</label>
                  <input
                    type="text"
                    value={newModelVersion}
                    onChange={e => setNewModelVersion(e.target.value)}
                    placeholder="v9.0-rc1"
                    className="w-full bg-[#1c1c24] border border-[#2e2e38] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-neutral-300 mb-1">Độ Phân Giải Đầu Vào (Input Res):</label>
                <select
                  value={newModelResolution}
                  onChange={e => setNewModelResolution(e.target.value)}
                  className="w-full bg-[#1c1c24] border border-[#2e2e38] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="640 × 640">640 × 640 (Tiêu chuẩn - Tốc độ cao)</option>
                  <option value="896 × 896">896 × 896 (Khuyến nghị cho Dáng Đi 17 Khớp)</option>
                  <option value="1024 × 1024">1024 × 1024 (Độ nét cao - Thẻ tai nhỏ xa)</option>
                </select>
              </div>

              <div>
                <label className="block text-neutral-300 mb-1">Đường Dẫn File Checkpoint (.pt / .onnx / .engine):</label>
                <input
                  type="text"
                  value={newModelFilename}
                  onChange={e => setNewModelFilename(e.target.value)}
                  placeholder="models/pose/my_trained_model_best.pt"
                  className="w-full bg-[#1c1c24] border border-[#2e2e38] rounded-lg px-3 py-2 text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  className="px-4 py-2 rounded-lg bg-neutral-800 text-neutral-300 hover:text-white"
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition"
                >
                  Lưu & Đăng Ký Vào Hệ Thống
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Quản Lý Chuồng Trại */}
      <BarnManagerModal
        isOpen={isBarnManagerModalOpen}
        onClose={() => setIsBarnManagerModalOpen(false)}
        barns={barns}
        onBarnsChange={(newBarns) => {
          setBarns(newBarns);
        }}
        onDispatchAction={onDispatchAction}
      />
    </div>
  );
}

