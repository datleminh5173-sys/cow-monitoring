import { useState } from 'react';
import { 
  Camera, 
  Maximize2, 
  Scan, 
  Activity, 
  Tag, 
  Grid2X2, 
  Grid3X3, 
  Square,
  Download,
  Eye,
  EyeOff
} from 'lucide-react';
import { Device } from '../types';

interface VideoWallViewProps {
  devices: Device[];
  onDispatchAction?: (msg: string) => void;
}

export default function VideoWallView({ devices, onDispatchAction }: VideoWallViewProps) {
  const [gridLayout, setGridLayout] = useState<'1x1' | '2x2' | '3x3'>('2x2');
  const [selectedCamId, setSelectedCamId] = useState<string>('DEV-CAM-01');
  const [showAiLabels, setShowAiLabels] = useState(false); // Default to clean, uncluttered video!

  const streamList = [
    {
      id: 'DEV-CAM-01',
      title: 'Cam 01 · Chuồng B142 (Lối đi chính)',
      videoUrl: '/media/demo_pose.mp4',
      fps: 30,
      location: 'Cụm Trang Trại #1 · Chuồng B142',
      tag: 'YOLO26m Pose 18-KP'
    },
    {
      id: 'DEV-CAM-02',
      title: 'Cam 02 · Máng Cỏ RGB-D Chuồng B142',
      videoUrl: '/media/demo_depth.mp4',
      fps: 28,
      location: 'Máng ăn trung tâm (Đo thể tích)',
      tag: 'Điểm mây 3D Máng Cỏ'
    },
    {
      id: 'DEV-CAM-03',
      title: 'Cam 03 · Cổng Vắt Sữa Tự Động',
      videoUrl: '/media/demo_eartag.mp4',
      fps: 30,
      location: 'Cụm 1 · Trạm vắt sữa Rotary',
      tag: 'OCR Đọc Số Thẻ Tai'
    },
    {
      id: 'DEV-CAM-04',
      title: 'Cam 04 · Khu Vực Nghỉ & Máng Nước',
      videoUrl: '/media/demo_behavior.mp4',
      fps: 30,
      location: 'Khu đệm cát chuồng B012',
      tag: 'Giám sát hành vi nằm'
    },
    {
      id: 'DEV-CAM-05',
      title: 'Cam 05 · Hành Lang Chuyển Đàn',
      videoUrl: '/media/demo_4in1.mp4',
      fps: 30,
      location: 'Khu vực chuyển tiếp chuồng B035',
      tag: 'Theo dõi đàn 4-in-1'
    },
    {
      id: 'DEV-CAM-06',
      title: 'Cam 06 · Trạm Cọ Lưng & Phun Sương',
      videoUrl: '/media/demo_seg.mp4',
      fps: 30,
      location: 'Chuồng B058',
      tag: 'Phân đoạn cơ thể bò'
    },
  ];

  const displayedStreams = 
    gridLayout === '1x1' 
      ? streamList.filter(s => s.id === selectedCamId).slice(0, 1) 
      : (gridLayout === '2x2' ? streamList.slice(0, 4) : streamList.slice(0, 6));

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-6 space-y-4">
      {/* Top Controls: Layout & Clean Mode */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-[#141721] border border-white/[0.08] rounded-lg p-1">
            <button
              onClick={() => setGridLayout('1x1')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
                gridLayout === '1x1' ? 'bg-amber-500 text-black font-semibold shadow-sm' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Square className="w-3.5 h-3.5" />
              <span>Xem 1 Camera</span>
            </button>
            <button
              onClick={() => setGridLayout('2x2')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
                gridLayout === '2x2' ? 'bg-amber-500 text-black font-semibold shadow-sm' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Grid2X2 className="w-3.5 h-3.5" />
              <span>Lưới 4 Camera</span>
            </button>
            <button
              onClick={() => setGridLayout('3x3')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
                gridLayout === '3x3' ? 'bg-amber-500 text-black font-semibold shadow-sm' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              <span>Lưới 6 Camera</span>
            </button>
          </div>

          {gridLayout === '1x1' && (
            <select
              value={selectedCamId}
              onChange={e => setSelectedCamId(e.target.value)}
              className="px-3 py-1.5 bg-[#141721] border border-white/[0.08] rounded-lg text-xs text-white focus:outline-none focus:border-amber-500/40"
            >
              {streamList.map(s => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
            </select>
          )}
        </div>

        {/* Clean View Toggle */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAiLabels(!showAiLabels)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-2 transition-all ${
              showAiLabels 
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' 
                : 'bg-[#141721] border-white/[0.08] text-neutral-400 hover:text-white'
            }`}
          >
            {showAiLabels ? <Eye className="w-3.5 h-3.5 text-amber-400" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{showAiLabels ? 'Đang bật nhãn AI' : 'Chế độ xem video sạch (Dịu mắt)'}</span>
          </button>
        </div>
      </div>

      {/* Video Grid Viewport */}
      <div className={`flex-1 grid gap-4 overflow-hidden ${
        gridLayout === '1x1' 
          ? 'grid-cols-1' 
          : (gridLayout === '2x2' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3')
      }`}>
        {displayedStreams.map(stream => (
          <div
            key={stream.id}
            className="flex flex-col rounded-xl border border-white/[0.08] bg-[#141721] overflow-hidden group shadow-md"
          >
            {/* Camera Header */}
            <div className="h-10 px-4 bg-[#181c28] border-b border-white/[0.06] flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5 truncate">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="text-white font-medium truncate">{stream.title}</span>
              </div>
              <div className="flex items-center gap-2 text-neutral-400 font-mono text-[11px] shrink-0">
                <span className="text-neutral-300">{stream.tag}</span>
                <span className="text-neutral-500">·</span>
                <span className="text-emerald-400">{stream.fps} FPS</span>
              </div>
            </div>

            {/* Video Player Frame */}
            <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden">
              <video
                src={stream.videoUrl}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
              />

              {/* Optional Minimal AI Overlay Badge */}
              {showAiLabels && (
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-black/70 backdrop-blur-md border border-white/10 text-xs font-mono text-white flex items-center gap-2 pointer-events-none">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span>AI Tracking: Active</span>
                </div>
              )}

              {/* Action buttons on hover */}
              <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => onDispatchAction?.(`Đã lưu ảnh snapshot sự cố của ${stream.title}`)}
                  className="p-1.5 rounded-lg bg-black/70 hover:bg-black/90 border border-white/20 text-neutral-200 hover:text-white transition-colors"
                  title="Chụp ảnh bằng chứng"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setSelectedCamId(stream.id);
                    setGridLayout('1x1');
                  }}
                  className="p-1.5 rounded-lg bg-black/70 hover:bg-black/90 border border-white/20 text-neutral-200 hover:text-white transition-colors"
                  title="Phóng to"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
