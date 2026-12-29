import React, { useState } from 'react';
import {
  X,
  Settings,
  Sliders,
  Cpu,
  Layers,
  Video,
  Check,
  RotateCcw,
  Sparkles,
  Eye,
  Activity,
  Box,
  Bone,
  Tag,
  Zap,
  ShieldCheck,
  Flame,
  Info
} from 'lucide-react';
import {
  AiVisionConfig,
  AiVisionMode,
  AiViewMode,
  AiVideoSourceKey,
  DEFAULT_AI_VISION_CONFIG,
  saveStoredAiVisionConfig
} from '../lib/settingsStore';
import BreakParen from './BreakParen';
import { aiUrl } from '../lib/apiConfig';

interface AiVisionSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: AiVisionConfig;
  onUpdateConfig: (newCfg: AiVisionConfig) => void;
  theme?: 'dark' | 'light';
  cameraCode?: string;
  cameraName?: string;
}

export default function AiVisionSettingsModal({
  isOpen,
  onClose,
  config,
  onUpdateConfig,
  theme,
  cameraCode,
  cameraName
}: AiVisionSettingsModalProps) {
  const isLight = theme === 'light' || (typeof document !== 'undefined' && document.documentElement.classList.contains('theme-light'));
  const [activeTab, setActiveTab] = useState<'mode' | 'video' | 'layers' | 'params'>('mode');
  const [localCfg, setLocalCfg] = useState<AiVisionConfig>(config);

  if (!isOpen) return null;

  const handleChange = <K extends keyof AiVisionConfig>(key: K, value: AiVisionConfig[K]) => {
    const updated = { ...localCfg, [key]: value };
    setLocalCfg(updated);
    onUpdateConfig(updated);
    saveStoredAiVisionConfig(updated);
    fetch(aiUrl('/api/settings'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: updated.mode,
        conf: updated.conf,
        conf_kpt: updated.confKpt,
        iou_filter_thresh: updated.iou,
        imgsz: updated.imgsz,
        crop_imgsz: updated.cropImgsz,
        crop_zoom_pose: updated.cropZoomPose,
        turbo_mode: updated.turboMode,
        layer_box: updated.layerBox,
        layer_skeleton: updated.layerSkeleton,
        layer_mask: updated.layerMask,
        layer_depth: updated.layerDepth,
        layer_health: updated.layerHealth,
        layer_eartag: updated.layerEartag,
      }),
    }).catch(() => {});
  };

  const handleApplyPreset = (presetName: 'max_recall' | 'balanced' | 'anti_jitter') => {
    let partial: Partial<AiVisionConfig> = {};
    if (presetName === 'max_recall') {
      partial = { preset: 'max_recall', conf: 0.15, confKpt: 0.15, iou: 0.50, imgsz: 1080, cropImgsz: 600, mode: 'all_in_one' };
    } else if (presetName === 'balanced') {
      partial = { preset: 'balanced', conf: 0.25, confKpt: 0.20, iou: 0.55, imgsz: 1080, cropImgsz: 600, cropZoomPose: true, mode: 'all_in_one' };
    } else if (presetName === 'anti_jitter') {
      partial = { preset: 'anti_jitter', conf: 0.35, confKpt: 0.25, iou: 0.60, imgsz: 1080, cropImgsz: 600, mode: 'all_in_one' };
    }
    const updated = { ...localCfg, ...partial };
    setLocalCfg(updated);
    onUpdateConfig(updated);
    saveStoredAiVisionConfig(updated);
    fetch(aiUrl('/api/settings'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: updated.mode,
        conf: updated.conf,
        conf_kpt: updated.confKpt,
        iou_filter_thresh: updated.iou,
        imgsz: updated.imgsz,
        crop_imgsz: updated.cropImgsz,
        crop_zoom_pose: updated.cropZoomPose,
        turbo_mode: updated.turboMode,
        layer_box: updated.layerBox,
        layer_skeleton: updated.layerSkeleton,
        layer_mask: updated.layerMask,
        layer_depth: updated.layerDepth,
        layer_health: updated.layerHealth,
        layer_eartag: updated.layerEartag,
      }),
    }).catch(() => {});
  };

  const handleReset = () => {
    setLocalCfg(DEFAULT_AI_VISION_CONFIG);
    onUpdateConfig(DEFAULT_AI_VISION_CONFIG);
    saveStoredAiVisionConfig(DEFAULT_AI_VISION_CONFIG);
  };

  const modeOptions: {
    id: AiVisionMode;
    title: string;
    badge: string;
    desc: string;
    features: string[];
    icon: any;
  }[] = [
    {
      id: 'all_in_one',
      title: '🌟 4-IN-1 Hybrid Engine (Detect + Pose + Seg + Depth)',
      badge: 'TOP-DOWN FUSION · KHUYÊN DÙNG',
      desc: 'Mô hình kết hợp đa luồng toàn diện nhất trang trại: Phát hiện cá thể, dựng khung xương 16 khớp giải phẫu, phủ mặt nạ thực thể và ước lượng độ sâu 3D thời gian thực.',
      features: ['Khung xương 16 khớp giải phẫu', 'Bounding Box bám vết cá thể', 'Nhận diện hành vi ăn cỏ / nằm nghỉ', 'HUD chẩn đoán lâm sàng tích hợp'],
      icon: Sparkles
    },
    {
      id: 'detect',
      title: '🎯 Phát Hiện Đàn & Định Vị Cá Thể (Độ Nhạy Cao)',
      badge: 'BÁM ĐÀN TỐC ĐỘ CAO · 60+ FPS',
      desc: 'Tập trung phát hiện bounding box tất cả bò trong chuồng với độ nhạy cao (Ultra-high recall), chống bỏ sót bò nằm khuất hoặc bò đứng chen chúc.',
      features: ['Bắt nét 100% cá thể trong đàn', 'Lọc trùng lặp thông minh Herd-Aware NMS', 'Hiển thị thẻ mã số RFID và thân nhiệt'],
      icon: Box
    },
    {
      id: 'pose',
      title: '🦴 Phân Tích Khung Xương & Dáng Đi (16 Mốc Giải Phẫu)',
      badge: 'CHẨN ĐOÁN DÁNG ĐI SPRECHER 1-5',
      desc: 'Trích xuất 16 mốc giải phẫu cốt lõi: Đỉnh đầu, Cổ, Sống lưng, Bả vai, 4 Gốc chân, 4 Khớp gối, 4 Móng guốc và Gốc đuôi để chấm điểm dáng đi.',
      features: ['Độ lệch góc gù sống lưng', 'Khoảng cách sải bước chân sau', 'Phát hiện sớm què móng khập khiễng'],
      icon: Bone
    },
    {
      id: 'seg',
      title: '🔮 Phân Tách Biên Dạng Cơ Thể & Thể Trạng BCS',
      badge: 'MẶT NẠ PHÂN ĐOẠN ĐA GIÁC',
      desc: 'Tách lớp đa giác thân bò, máng ăn TMR và rào headlock nhằm đo chính xác thể tích chiếm chỗ và diện tích tiếp xúc với lớp đệm cát.',
      features: ['Mặt nạ thực thể thân bò', 'Đo diện tích rải cỏ máng TMR', 'Ước tính sinh khối bò'],
      icon: Layers
    },
    {
      id: 'behavior',
      title: '🐄 CBVD-5 Realtime Behavior Classification',
      badge: 'CHUẨN DỮ LIỆU CBVD-5 BÒ SỮA',
      desc: 'Phân loại 4 hành vi cốt lõi của đàn bò TH True Milk: Nằm nhai lại trên đệm cát (Lying), Ăn cỏ tại rào Headlock (Feeding), Đứng nghỉ (Standing), Đi lại (Walking).',
      features: ['Đo thời gian nằm nghỉ (12-14h/ngày)', 'Tần số nhịp nhai lại', 'Cảnh báo bò nằm quá lâu hoặc stress nhiệt'],
      icon: Activity
    }
  ];

  const videoSourceOptions: {
    id: AiVideoSourceKey;
    title: string;
    barnTag: string;
    fpsInfo: string;
    path: string;
    desc: string;
    cowsCount: number;
  }[] = [
    {
      id: 'cbvd100_housing',
      title: 'Chuồng Nuôi (CBVD-5 Housing Barn #100 · Model AI Thật)',
      barnTag: 'CHUỒNG NUÔI · AI THỜI GIAN THỰC',
      fpsInfo: '1080P · 25 FPS · H.264',
      path: '/media/real_model_cbvd100_ai.mp4',
      desc: 'Dữ liệu thực tế chuồng nuôi bò sữa qua thị giác AI 16 mốc xương giải phẫu + Định danh cá thể + Đọc mã thẻ tai: Dãy rào tự khóa Headlock rải cỏ TMR, 3 hàng ô nằm đệm cát.',
      cowsCount: 5
    },
    {
      id: 'cbvd700_milking',
      title: 'Chuồng Vắt Sữa (CBVD-5 Milking Barn #700 · Model AI Thật)',
      barnTag: 'CHUỒNG VẮT · AI THỜI GIAN THỰC',
      fpsInfo: '1080P · 25 FPS · H.264',
      path: '/media/real_model_cbvd700_ai.mp4',
      desc: 'Dữ liệu thực tế đàn bò Holstein tại máng nước phao cơ phía Nam và hành lang dồn bò, đã qua mô hình AI thật bám vết dáng đi và thẻ tai.',
      cowsCount: 6
    },
    {
      id: 'cbvd800_feedline',
      title: 'Dãy Máng Ăn TMR (CBVD-5 Feedline #800)',
      barnTag: 'MÁNG ĂN TMR · RÀO HEADLOCK',
      fpsInfo: '1080P · 25 FPS · H.264',
      path: '/media/cbvd5_feedline.mp4',
      desc: 'Góc quay cận cảnh bò thò đầu qua rào ăn cỏ TMR, giám sát lượng thức ăn còn lại và nhịp ăn của từng cá thể.',
      cowsCount: 4
    },
    {
      id: 'cow_4in1_real',
      title: 'Mô Hình 4-IN-1 Hybrid AI Overlay (Khung Xương 16 Khớp)',
      barnTag: 'AI STREAM · FULL HUD',
      fpsInfo: '800x600 · 20 FPS · H.264',
      path: '/media/cow_ai_all_in_one_real.mp4',
      desc: 'Stream đầu ra từ hệ thống thị giác thông minh 4-trong-1 chạy trực tiếp trên GPU: Khung xương 16 khớp giải phẫu đa màu, định vị cá thể và bộ đếm đàn trực tiếp.',
      cowsCount: 5
    },
    {
      id: 'cow_detect_1792',
      title: 'Định Danh & Theo Dõi Đàn Thực Tế (#1792979772)',
      barnTag: 'ĐÀN BÒ BƯỚC ĐI · VIDEO THỰC',
      fpsInfo: '1080P · 23.98 FPS · H.264',
      path: '/media/cow_ai_detect_overlay_1792979772_h264.mp4',
      desc: 'Đàn bò di chuyển sải bước: Soi dáng đi từng cá thể Cow #30 (Què chân Sprecher 3.8), Cow #27 (Nghi sốt 39.9°C), Cow #19, #22, #18, #28, #29.',
      cowsCount: 7
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className={`relative w-full max-w-4xl max-h-[92vh] border rounded-2xl shadow-2xl flex flex-col overflow-hidden font-sans ${isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#141519] border-white/15 text-neutral-200"}`}>

        
        {/* Top Header */}
        <div className={`px-5 py-3.5 border-b flex items-center justify-between shrink-0 ${isLight ? "bg-slate-50 border-slate-200 text-slate-900" : "bg-[#141519] border-[#28292f] text-white"}`}>

          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Settings className="w-4.5 h-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white font-mono tracking-wide uppercase">
                  {cameraCode ? `TÙY CHỈNH AI · ${cameraCode} ${cameraName ? `(${cameraName})` : ''}` : 'TÙY CHỈNH THỊ GIÁC AI & PIPELINE 4-IN-1 HYBRID'}
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  {cameraCode ? 'CAMERA TARGET' : 'LIVE VISION'}
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 font-mono">
                {cameraCode 
                  ? `Cấu hình thuật toán suy luận, ngưỡng độ tin cậy & các lớp hiển thị cho camera ${cameraCode}`
                  : <>Đồng bộ 1:1 với cấu hình lõi <code className="text-emerald-300">src/live_stream/config.py</code> · RTX GPU</>
                }
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleReset}
              className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer border border-[#28292f]"
              title="Khôi phục cài đặt gốc mặc định"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">MẶC ĐỊNH</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-neutral-300 hover:text-white transition-all cursor-pointer border border-[#28292f]"
              title="Đóng cửa sổ"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-5 pt-3 bg-[#141519] border-b border-[#28292f] flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          <button
            onClick={() => setActiveTab('mode')}
            className={`pb-2.5 px-3 text-xs font-mono font-bold flex items-center gap-1.5 border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'mode'
                ? 'border-emerald-400 text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-left"><BreakParen text="1. CHẾ ĐỘ MÔ HÌNH (MODE)" /></span>
          </button>

          <button
            onClick={() => setActiveTab('video')}
            className={`pb-2.5 px-3 text-xs font-mono font-bold flex items-center gap-1.5 border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'video'
                ? 'border-emerald-400 text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            <Video className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-left"><BreakParen text="2. NGUỒN VIDEO THỰC TẾ (VIDEO FEED)" /></span>
          </button>

          <button
            onClick={() => setActiveTab('layers')}
            className={`pb-2.5 px-3 text-xs font-mono font-bold flex items-center gap-1.5 border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'layers'
                ? 'border-emerald-400 text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-left"><BreakParen text="3. LỚP ĐỒ HỌA (LAYERS)" /></span>
          </button>

          <button
            onClick={() => setActiveTab('params')}
            className={`pb-2.5 px-3 text-xs font-mono font-bold flex items-center gap-1.5 border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'params'
                ? 'border-emerald-400 text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 text-indigo-400" />
            <span className="text-left"><BreakParen text="4. SIÊU THAM SỐ & NPU (PARAMETERS)" /></span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 min-h-[380px]">
          
          {/* TAB 1: CHẾ ĐỘ MÔ HÌNH */}
          {activeTab === 'mode' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/25 flex items-start gap-2.5 text-xs text-emerald-200">
                <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Lựa chọn thuật toán AI suy luận chính. Hệ thống tự động chuyển đổi pipeline hiển thị tương ứng trên màn hình giám sát camera và màn hình chẩn đoán cận cảnh.
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {modeOptions.map((opt) => {
                  const isSelected = localCfg.mode === opt.id;
                  const Icon = opt.icon;
                  return (
                    <div
                      key={opt.id}
                      onClick={() => handleChange('mode', opt.id)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#182028] border-emerald-400 ring-1 ring-emerald-400/50 shadow-lg'
                          : 'bg-[#141519] border-[#28292f] hover:bg-[#18191d] hover:border-[#71717a]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className={`p-2 rounded-lg ${isSelected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-neutral-400'}`}>
                            <Icon className="w-4.5 h-4.5" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-start gap-x-2 gap-y-1">
                              <span className="font-bold text-sm text-white font-mono">
                                <BreakParen text={opt.title} />
                              </span>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-neutral-300 whitespace-nowrap">
                                {opt.badge}
                              </span>
                            </div>
                            <p className="text-xs text-neutral-400 mt-1">
                              {opt.desc}
                            </p>
                          </div>
                        </div>

                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                          isSelected ? 'border-emerald-400 bg-emerald-500 text-black' : 'border-white/30'
                        }`}>
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                      </div>

                      {/* Feature pills */}
                      <div className="mt-2.5 pl-9 flex flex-wrap items-center gap-1.5">
                        {opt.features.map((f, i) => (
                          <span key={i} className="text-[10.5px] font-mono px-2 py-0.5 rounded bg-black/40 text-neutral-300 border border-white/5">
                            ✓ {f}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* View Mode: Overlay vs Split-Screen vs Black Canvas */}
              <div className="mt-4 p-4 rounded-xl bg-[#141519] border border-[#28292f]">
                <label className="text-xs font-mono font-bold text-white uppercase block mb-2">
                  <BreakParen text="KIỂU HIỂN THỊ TRỰC QUAN (VIEW MODE)" />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'overlay', title: 'Vẽ Trực Tiếp (Overlay)', desc: 'Vẽ BBox & Skeleton lên video camera' },
                    { id: 'split_screen', title: 'Song Song 1:1 (Split)', desc: 'Nửa trái video · Nửa phải AI CAD canvas' },
                    { id: 'black_canvas', title: 'Màn Hình Đen 1:1 (Black)', desc: 'Xóa phông nền, chỉ hiện vector khung xương' },
                  ].map((vm) => (
                    <button
                      key={vm.id}
                      onClick={() => handleChange('viewMode', vm.id as AiViewMode)}
                      className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                        localCfg.viewMode === vm.id
                          ? 'bg-emerald-500/15 border-emerald-400 text-white'
                          : 'bg-black/30 border-[#28292f] text-neutral-300 hover:bg-white/5'
                      }`}
                    >
                      <div className="font-bold text-xs font-mono"><BreakParen text={vm.title} /></div>
                      <div className="text-[10px] text-neutral-400 mt-0.5">{vm.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: NGUỒN VIDEO THỰC TẾ */}
          {activeTab === 'video' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-cyan-950/20 border border-cyan-500/25 flex items-start gap-2.5 text-xs text-cyan-200">
                <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>
                  Các video thực tế từ tập dữ liệu CBVD-5 (Dairy Cow Behavior) và video bám đàn thực nghiệm. Tất cả video đã được chuẩn hóa codec H.264 High-Profile giúp phát mượt mà trên trình duyệt.
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {videoSourceOptions.map((v) => {
                  const isSelected = localCfg.videoSource === v.id;
                  return (
                    <div
                      key={v.id}
                      onClick={() => handleChange('videoSource', v.id)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#15242b] border-cyan-400 ring-1 ring-cyan-400/50 shadow-lg'
                          : 'bg-[#141519] border-[#28292f] hover:bg-[#18191d] hover:border-[#71717a]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-white font-mono">
                              <BreakParen text={v.title} />
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                              {v.barnTag}
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.2 rounded bg-white/10 text-neutral-300">
                              {v.fpsInfo}
                            </span>
                          </div>
                          <p className="text-xs text-neutral-400 mt-1">
                            {v.desc}
                          </p>
                          <div className="mt-2 text-[10.5px] font-mono text-cyan-400/80 flex items-center gap-3">
                            <span>Đường dẫn: <code>{v.path}</code></span>
                            <span>·</span>
                            <span>{v.cowsCount} cá thể bám vết</span>
                          </div>
                        </div>

                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                          isSelected ? 'border-cyan-400 bg-cyan-500 text-black' : 'border-white/30'
                        }`}>
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: CÁC LỚP ĐỒ HỌA */}
          {activeTab === 'layers' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/25 flex items-start gap-2.5 text-xs text-amber-200">
                <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Bật/tắt từng lớp hiển thị đồ họa trực quan (Layer Toggles) theo thời gian thực trên video trực tiếp và màn hình chẩn đoán zoom cận cảnh.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  {
                    key: 'layerBox' as const,
                    title: 'Bounding Box Nhận Diện Bò',
                    desc: 'Khung chữ nhật bao quanh cá thể, đổi màu theo mức độ cảnh báo (Bệnh / Nghi ngờ / Ổn định)',
                    icon: Box
                  },
                  {
                    key: 'layerSkeleton' as const,
                    title: 'Khung Xương 16 Khớp Giải Phẫu',
                    desc: 'Bộ khung xương 16 khớp: Sống lưng vàng, chân trước cam/xanh, chân sau lam/tím theo chuẩn CBVD-5',
                    icon: Bone
                  },
                  {
                    key: 'layerMask' as const,
                    title: 'Mặt Nạ Phân Đoạn Thực Thể (Seg)',
                    desc: 'Phủ màu bán trong suốt lên thân bò và máng cỏ TMR để đo diện tích chiếm chỗ',
                    icon: Layers
                  },
                  {
                    key: 'layerEartag' as const,
                    title: 'Thẻ Tai Điện Tử RFID & OCR',
                    desc: 'Khung định vị thẻ tai màu vàng trên đầu và nhận diện chuỗi số RFID 15 chữ số',
                    icon: Tag
                  },
                  {
                    key: 'layerBehavior' as const,
                    title: 'Nhãn Phân Loại Hành Vi',
                    desc: 'Hiển thị trạng thái: Ăn cỏ TMR, Nằm đệm cát, Đứng nhai lại, Di chuyển',
                    icon: Activity
                  },
                  {
                    key: 'layerHealth' as const,
                    title: 'HUD Sức Khỏe & Sprecher Điểm Đi',
                    desc: 'Hiển thị thẻ thân nhiệt động học (°C), điểm dáng đi Sprecher 1-5 và nhịp nhai lại',
                    icon: ShieldCheck
                  },
                  {
                    key: 'layerMastitis' as const,
                    title: 'Cảnh Báo Viêm Vú & Bầu Vú',
                    desc: 'Tầm soát thể trạng 4 núm vú, phát hiện sưng đỏ, phù nề và nguy cơ tế bào soma SCC cao',
                    icon: Flame
                  },
                  {
                    key: 'layerDepth' as const,
                    title: 'Bản Đồ Độ Sâu 3D (Depth Relief)',
                    desc: 'Hiển thị độ sâu trường ảnh 3D để ước tính thể tích và chiều cao sống lưng',
                    icon: Eye
                  }
                ].map((layer) => {
                  const isChecked = localCfg[layer.key];
                  const Icon = layer.icon;
                  return (
                    <div
                      key={layer.key}
                      onClick={() => handleChange(layer.key, !isChecked)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                        isChecked
                          ? 'bg-[#18191d] border-emerald-400/60 shadow-sm'
                          : 'bg-[#141519] border-[#28292f] opacity-70 hover:opacity-100 hover:border-[#71717a]'
                      }`}
                    >
                      <div className={`p-2 rounded-lg shrink-0 ${isChecked ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5 text-neutral-500'}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className={`text-xs font-mono font-bold ${isChecked ? 'text-white' : 'text-neutral-400'}`}>
                            <BreakParen text={layer.title} />
                          </span>
                          <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold uppercase ${
                            isChecked ? 'bg-emerald-400 text-black' : 'bg-white/10 text-neutral-400'
                          }`}>
                            {isChecked ? 'ON' : 'OFF'}
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-400 mt-0.5 line-clamp-2">
                          {layer.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: SIÊU THAM SỐ & NPU */}
          {activeTab === 'params' && (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-indigo-950/20 border border-indigo-500/25 flex items-start gap-2.5 text-xs text-indigo-200">
                <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <span>
                  Các siêu tham số NMS, ngưỡng tin cậy xác suất và cấu hình phần cứng tăng tốc inference trên GPU RTX / Jetson Orin NPU.
                </span>
              </div>

              {/* 3 Preset Nhanh */}
              <div className="p-3.5 rounded-xl bg-[#141519] border border-[#28292f] space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono font-bold text-white uppercase">
                    <BreakParen text="CẤU HÌNH NHANH (AI PRESET PROFILE)" />
                  </label>
                  <span className="text-[11px] text-amber-400 font-mono font-bold">
                    {localCfg.conf === 0.25 && localCfg.imgsz === 1080 ? '⭐ CÂN BẰNG (1080P/600P)' : localCfg.conf <= 0.18 ? 'BẮT HẾT BÒ' : 'CHỐNG NHIỄU'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => handleApplyPreset('max_recall')}
                    className={`py-2 px-2 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                      localCfg.conf === 0.15
                        ? 'bg-rose-500 text-white border-rose-400 shadow'
                        : 'bg-black/40 text-neutral-300 border-[#28292f] hover:bg-white/5'
                    }`}
                  >
                    Bắt Hết Bò (0.15)
                  </button>

                  <button
                    onClick={() => handleApplyPreset('balanced')}
                    className={`py-2 px-2 rounded-lg text-xs font-mono font-extrabold border transition-all cursor-pointer ${
                      localCfg.conf === 0.25 && localCfg.imgsz === 1080
                        ? 'bg-amber-400 text-black border-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.4)]'
                        : 'bg-amber-950/40 text-amber-300 border-amber-500/40 hover:bg-amber-900/50'
                    }`}
                  >
                    ⭐ Cân Bằng (1080/600)
                  </button>

                  <button
                    onClick={() => handleApplyPreset('anti_jitter')}
                    className={`py-2 px-2 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                      localCfg.conf === 0.35
                        ? 'bg-sky-500 text-white border-sky-400 shadow'
                        : 'bg-black/40 text-neutral-300 border-[#28292f] hover:bg-white/5'
                    }`}
                  >
                    Chống Nhiễu (0.35)
                  </button>
                </div>
              </div>

              {/* Confidence Thresholds */}
              <div className="p-4 rounded-xl bg-[#141519] border border-[#28292f] space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs font-mono mb-1">
                    <span className="font-bold text-white"><BreakParen text="NGƯỠNG TIN CẬY DETECT (CONF THRESHOLD)" /></span>
                    <span className="text-emerald-400 font-bold">{localCfg.conf.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.10"
                    max="0.90"
                    step="0.02"
                    value={localCfg.conf}
                    onChange={(e) => handleChange('conf', parseFloat(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-neutral-500 mt-0.5">
                    <span>0.10 (Độ nhạy tối đa - High Recall)</span>
                    <span>0.50</span>
                    <span>0.90 (Chính xác tuyệt đối)</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-mono mb-1">
                    <span className="font-bold text-white"><BreakParen text="NGƯỠNG KHỚP XƯƠNG POSE (CONF_KPT THRESHOLD)" /></span>
                    <span className="text-cyan-400 font-bold">{localCfg.confKpt.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.10"
                    max="0.90"
                    step="0.02"
                    value={localCfg.confKpt}
                    onChange={(e) => handleChange('confKpt', parseFloat(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-neutral-500 mt-0.5">
                    <span>0.10 (Hiện tất cả khớp gối/móng)</span>
                    <span>0.28 (Chuẩn)</span>
                    <span>0.90 (Chỉ hiện khớp rõ nét)</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-mono mb-1">
                    <span className="font-bold text-white"><BreakParen text="NGƯỠNG GIAO NHAU NMS (IOU FILTER THRESHOLD)" /></span>
                    <span className="text-amber-400 font-bold">{localCfg.iou.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.10"
                    max="0.90"
                    step="0.05"
                    value={localCfg.iou}
                    onChange={(e) => handleChange('iou', parseFloat(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-neutral-500 mt-0.5">
                    <span>0.10 (Lọc đè gắt)</span>
                    <span>0.45 (Chuẩn NMS)</span>
                    <span>0.90 (Cho phép đứng sát nhau)</span>
                  </div>
                </div>
              </div>

              {/* Hardware Accelerator & Resolution */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#141519] border border-[#28292f]">
                  <label className="text-xs font-mono font-bold text-white uppercase block mb-2">
                    <BreakParen text="1080 TOÀN CẢNH (IMGSZ)" />
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([640, 896, 1024, 1080] as const).map((sz) => (
                      <button
                        key={sz}
                        onClick={() => handleChange('imgsz', sz)}
                        className={`py-2 px-1 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                          localCfg.imgsz === sz
                            ? 'bg-emerald-500 text-black border-emerald-400 shadow'
                            : 'bg-black/40 text-neutral-300 border-[#28292f] hover:bg-white/5'
                        }`}
                      >
                        {sz}px
                      </button>
                    ))}
                  </div>
                  <span className="text-[10px] text-neutral-400 block mt-1.5 font-mono">
                    {localCfg.imgsz === 640 && 'Tốc độ tối đa 60+ FPS · Tiết kiệm GPU'}
                    {localCfg.imgsz === 896 && 'Cân bằng 896px · 55-60 FPS'}
                    {localCfg.imgsz === 1024 && 'Siêu nét 1024px'}
                    {localCfg.imgsz === 1080 && '⭐ 1080P Toàn Cảnh Siêu Nét · Chuẩn Full HD Panoramic'}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#141519] border border-[#28292f]">
                  <label className="text-xs font-mono font-bold text-white uppercase block mb-2">
                    <BreakParen text="600 ZOOM-IN CROP (CROP_IMGSZ)" />
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([384, 480, 600, 720] as const).map((sz) => (
                      <button
                        key={sz}
                        onClick={() => handleChange('cropImgsz', sz)}
                        className={`py-2 px-1 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                          localCfg.cropImgsz === sz
                            ? 'bg-cyan-400 text-black border-cyan-300 shadow'
                            : 'bg-black/40 text-neutral-300 border-[#28292f] hover:bg-white/5'
                        }`}
                      >
                        {sz}px
                      </button>
                    ))}
                  </div>
                  <span className="text-[10px] text-neutral-400 block mt-1.5 font-mono">
                    {localCfg.cropImgsz === 384 && 'Crop 384px nhẹ nhàng'}
                    {localCfg.cropImgsz === 480 && 'Crop 480px tiêu chuẩn'}
                    {localCfg.cropImgsz === 600 && '⭐ 600px Cân Bằng · Chi tiết móng guốc & thẻ tai'}
                    {localCfg.cropImgsz === 720 && '720px Siêu nét · Yêu cầu RTX GPU'}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#141519] border border-[#28292f]">
                  <label className="text-xs font-mono font-bold text-white uppercase block mb-2">
                    <BreakParen text="BACKEND TĂNG TỐC (ENGINE)" />
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'standard', label: 'Tiêu Chuẩn' },
                      { id: 'gpu_tensor', label: 'GPU Tensor' },
                      { id: 'edge_npu', label: 'Edge NPU' },
                    ].map((eng) => (
                      <button
                        key={eng.id}
                        onClick={() => handleChange('engineType', eng.id as any)}
                        className={`py-2 px-1 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                          localCfg.engineType === eng.id
                            ? 'bg-indigo-500 text-white border-indigo-400'
                            : 'bg-black/40 text-neutral-300 border-[#28292f] hover:bg-white/5'
                        }`}
                      >
                        {eng.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-[10px] text-neutral-400 block mt-1.5 font-mono">
                    {localCfg.engineType === 'standard' && 'Bộ gia tốc thị giác chuyên dụng FP16 Native'}
                    {localCfg.engineType === 'gpu_tensor' && 'Tăng tốc phần cứng GPU Tensor Core FP16 / INT8'}
                    {localCfg.engineType === 'edge_npu' && 'Bộ tăng tốc xử lý biên Edge NPU / iGPU Accelerator'}
                  </span>
                </div>
              </div>

              {/* Turbo Mode Toggle */}
              <div className="p-3.5 rounded-xl bg-[#141519] border border-[#28292f] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-amber-500/15 text-amber-400">
                    <Zap className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white font-mono uppercase">
                      <BreakParen text="CHẾ ĐỘ TURBO TỐC ĐỘ CAO (INTERLEAVED INFERENCE)" />
                    </div>
                    <div className="text-[11px] text-neutral-400">
                      Tự động xen kẽ khung hình phân tích Pose và Detect để duy trì tốc độ stream 45-60 FPS mượt mà
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleChange('turboMode', !localCfg.turboMode)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer border ${
                    localCfg.turboMode
                      ? 'bg-amber-400 text-black border-amber-300 shadow-md'
                      : 'bg-white/5 text-neutral-400 border-[#28292f]'
                  }`}
                >
                  {localCfg.turboMode ? 'BẬT (60 FPS)' : 'TẮT'}
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 bg-[#141519] border-t border-[#28292f] flex items-center justify-between shrink-0">
          <div className="text-xs font-mono text-neutral-400 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Đang hoạt động: <strong className="text-white font-mono">{localCfg.mode.toUpperCase()}</strong></span>
            <span className="text-neutral-600">|</span>
            <span>Nguồn: <strong className="text-cyan-300 font-mono">{localCfg.videoSource}</strong></span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-mono font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-lg hover:shadow-emerald-500/20"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>ÁP DỤNG & ĐÓNG</span>
          </button>
        </div>

      </div>
    </div>
  );
}

