import React, { useState, useMemo } from 'react';
import { 
  Maximize2, 
  Search, 
  X, 
  ChevronLeft, 
  ChevronRight,
  Grid2X2,
  LayoutGrid
} from 'lucide-react';
import { 
  VideoWallCamera, 
  BARN_OPTIONS, 
  SECTION_OPTIONS, 
  INITIAL_VIDEO_WALL_CAMERAS 
} from '../data/videoWallData';
import { Device } from '../types';

interface VideoWallViewProps {
  devices?: Device[];
  onDispatchAction?: (msg: string) => void;
}

type LayoutGridType = '2x2' | '3x2' | '3x3';
type SeverityFilter = 'all' | 'critical' | 'warning' | 'normal';

export default function VideoWallView({ onDispatchAction: _onDispatchAction }: VideoWallViewProps) {
  // State filters
  const [selectedBarn, setSelectedBarn] = useState<string>('all');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [layout, setLayout] = useState<LayoutGridType>('3x2');

  // Focused camera modal
  const [focusedCamera, setFocusedCamera] = useState<VideoWallCamera | null>(null);

  // Filtered cameras
  const filteredCameras = useMemo(() => {
    return INITIAL_VIDEO_WALL_CAMERAS.filter((cam) => {
      // Barn filter
      if (selectedBarn !== 'all' && cam.barnId !== selectedBarn) return false;
      // Section filter
      if (selectedSection !== 'all' && cam.sectionId !== selectedSection) return false;
      // Severity filter
      if (severityFilter !== 'all' && cam.status !== severityFilter) return false;
      // Search query (Mã cam, Tên vị trí, hoặc Số tai bò)
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const matchCode = cam.code.toLowerCase().includes(q);
        const matchName = cam.name.toLowerCase().includes(q);
        const matchTag = cam.cowTag ? cam.cowTag.toLowerCase().includes(q) : false;
        const matchNote = cam.alertNote ? cam.alertNote.toLowerCase().includes(q) : false;
        if (!matchCode && !matchName && !matchTag && !matchNote) return false;
      }
      return true;
    });
  }, [selectedBarn, selectedSection, severityFilter, searchQuery]);

  // Counts by status
  const counts = useMemo(() => {
    let critical = 0;
    let warning = 0;
    let normal = 0;
    INITIAL_VIDEO_WALL_CAMERAS.forEach((cam) => {
      if (cam.status === 'critical') critical++;
      else if (cam.status === 'warning') warning++;
      else if (cam.status === 'normal') normal++;
    });
    return {
      all: INITIAL_VIDEO_WALL_CAMERAS.length,
      critical,
      warning,
      normal,
    };
  }, []);

  // Focused modal navigation
  const currentFocusedIndex = focusedCamera 
    ? filteredCameras.findIndex((c) => c.id === focusedCamera.id) 
    : -1;

  const handlePrevCamera = () => {
    if (currentFocusedIndex > 0) {
      setFocusedCamera(filteredCameras[currentFocusedIndex - 1]);
    } else {
      setFocusedCamera(filteredCameras[filteredCameras.length - 1]);
    }
  };

  const handleNextCamera = () => {
    if (currentFocusedIndex < filteredCameras.length - 1) {
      setFocusedCamera(filteredCameras[currentFocusedIndex + 1]);
    } else {
      setFocusedCamera(filteredCameras[0]);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0a0c] text-white overflow-hidden select-none">
      {/* 1. THANH ĐIỀU HƯỚNG VÀ BỘ LỌC (TỐI GIẢN - TRẮNG ĐEN XÁM) */}
      <header className="px-4 py-3 bg-[#121215] border-b border-[#222228] flex flex-wrap items-center justify-between gap-3 shrink-0">
        {/* Bộ lọc Chuồng & Khu vực & Tìm kiếm */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Lọc theo Chuồng */}
          <div className="flex items-center gap-1.5 text-xs text-[#8e8e93]">
            <span>Chuồng:</span>
            <select
              value={selectedBarn}
              onChange={(e) => setSelectedBarn(e.target.value)}
              className="bg-[#1c1c22] border border-[#2e2e38] text-white text-xs rounded px-2.5 py-1.5 focus:outline-none focus:border-[#4a4a58]"
            >
              {BARN_OPTIONS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Lọc theo Khu vực */}
          <div className="flex items-center gap-1.5 text-xs text-[#8e8e93]">
            <span>Khu vực:</span>
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className="bg-[#1c1c22] border border-[#2e2e38] text-white text-xs rounded px-2.5 py-1.5 focus:outline-none focus:border-[#4a4a58]"
            >
              {SECTION_OPTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Ô tìm kiếm theo Mã cam hoặc Số tai bò */}
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 absolute left-2.5 text-[#6e6e78]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Mã cam (CAM-01) hoặc số tai..."
              className="bg-[#1c1c22] border border-[#2e2e38] text-white text-xs rounded pl-8 pr-2.5 py-1.5 w-44 md:w-56 focus:outline-none focus:border-[#4a4a58] placeholder-[#6e6e78]"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-2 text-[#8e8e93] hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Bộ lọc Mức độ cảnh báo (Chỉ dùng Đỏ, Vàng, Xanh) & Chế độ lưới */}
        <div className="flex items-center gap-2">
          {/* Lọc Mức độ phát hiện */}
          <div className="flex items-center bg-[#18181f] p-0.5 rounded border border-[#282832] text-xs">
            <button
              onClick={() => setSeverityFilter('all')}
              className={`px-2.5 py-1 rounded transition-colors ${
                severityFilter === 'all'
                  ? 'bg-[#2a2a35] text-white font-medium'
                  : 'text-[#8e8e93] hover:text-white'
              }`}
            >
              Tất cả ({counts.all})
            </button>

            <button
              onClick={() => setSeverityFilter('critical')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors ${
                severityFilter === 'critical'
                  ? 'bg-red-950/70 text-red-300 border border-red-500/60 font-medium'
                  : 'text-[#8e8e93] hover:text-red-400'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-red-500"></span>
              Bệnh ({counts.critical})
            </button>

            <button
              onClick={() => setSeverityFilter('warning')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors ${
                severityFilter === 'warning'
                  ? 'bg-yellow-950/70 text-yellow-300 border border-yellow-500/60 font-medium'
                  : 'text-[#8e8e93] hover:text-yellow-400'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
              Nghi ngờ ({counts.warning})
            </button>

            <button
              onClick={() => setSeverityFilter('normal')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors ${
                severityFilter === 'normal'
                  ? 'bg-green-950/70 text-green-300 border border-green-500/60 font-medium'
                  : 'text-[#8e8e93] hover:text-green-400'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-green-500"></span>
              Bình thường ({counts.normal})
            </button>
          </div>

          {/* Chọn lưới */}
          <div className="hidden sm:flex items-center bg-[#18181f] p-0.5 rounded border border-[#282832]">
            <button
              onClick={() => setLayout('2x2')}
              title="Lưới 4 (2x2)"
              className={`p-1.5 rounded transition-colors ${
                layout === '2x2' ? 'bg-[#2a2a35] text-white' : 'text-[#8e8e93] hover:text-white'
              }`}
            >
              <Grid2X2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setLayout('3x2')}
              title="Lưới 6 (3x2)"
              className={`p-1.5 rounded transition-colors ${
                layout === '3x2' ? 'bg-[#2a2a35] text-white' : 'text-[#8e8e93] hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* 2. KHU VỰC LƯỚI CAMERA */}
      <main className="flex-1 overflow-y-auto p-3">
        {filteredCameras.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 text-[#8e8e93]">
            <p className="text-sm font-medium text-white mb-1">Không tìm thấy camera phù hợp</p>
            <p className="text-xs text-[#6e6e78] mb-3">Vui lòng điều chỉnh lại bộ lọc Chuồng, Khu vực hoặc Mức độ cảnh báo.</p>
            <button
              onClick={() => {
                setSelectedBarn('all');
                setSelectedSection('all');
                setSeverityFilter('all');
                setSearchQuery('');
              }}
              className="text-xs bg-[#1f1f26] border border-[#2e2e38] text-white px-3 py-1.5 rounded hover:bg-[#282833]"
            >
              Đặt lại bộ lọc
            </button>
          </div>
        ) : (
          <div
            className={`grid gap-3 ${
              layout === '2x2'
                ? 'grid-cols-1 md:grid-cols-2'
                : layout === '3x2'
                ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
                : 'grid-cols-1 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4'
            }`}
          >
            {filteredCameras.map((cam) => {
              const isCritical = cam.status === 'critical';
              const isWarning = cam.status === 'warning';

              // Viền theo cảnh báo
              const borderStyle = isCritical
                ? 'border-red-500/60 shadow-[0_0_12px_rgba(239,68,68,0.15)]'
                : isWarning
                ? 'border-yellow-500/60 shadow-[0_0_12px_rgba(234,179,8,0.15)]'
                : 'border-[#222228] hover:border-[#383842]';

              return (
                <div
                  key={cam.id}
                  onClick={() => setFocusedCamera(cam)}
                  className={`flex flex-col bg-[#121215] rounded border ${borderStyle} overflow-hidden cursor-pointer transition-all duration-150`}
                >
                  {/* TIÊU ĐỀ CAMERA: MÃ CAM · CHUỒNG & KHU VỰC */}
                  <div className="px-3 py-2 bg-[#16161a] border-b border-[#202026] flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 truncate">
                      <span className="font-mono font-bold text-white bg-[#22222a] px-1.5 py-0.5 rounded text-[11px]">
                        {cam.code}
                      </span>
                      <span className="text-[#a0a0a8] truncate">
                        {cam.barnName} · {cam.sectionName}
                      </span>
                    </div>

                    {/* BADGE TRẠNG THÁI */}
                    <div className="shrink-0 ml-2">
                      {isCritical ? (
                        <span className="flex items-center gap-1 text-[11px] font-semibold text-red-400 bg-red-950/60 border border-red-500/40 px-2 py-0.5 rounded">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                          BỆNH
                        </span>
                      ) : isWarning ? (
                        <span className="flex items-center gap-1 text-[11px] font-semibold text-yellow-400 bg-yellow-950/60 border border-yellow-500/40 px-2 py-0.5 rounded">
                          <span className="w-1.5 h-1.5 rounded-full bg-yellow-500"></span>
                          NGHI NGỜ
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[11px] text-green-400 bg-green-950/40 border border-green-500/30 px-2 py-0.5 rounded">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                          ỔN ĐỊNH
                        </span>
                      )}
                    </div>
                  </div>

                  {/* KHUNG VIDEO CAMERA */}
                  <div className="relative aspect-video bg-[#050507] overflow-hidden group">
                    <video
                      src={cam.videoUrl}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />

                    {/* Nút phóng to hiển thị khi hover */}
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                      <span className="bg-[#18181f]/90 text-white text-xs px-2.5 py-1.5 rounded flex items-center gap-1.5 border border-[#30303c]">
                        <Maximize2 className="w-3.5 h-3.5" />
                        Phóng to camera
                      </span>
                    </div>

                    {/* Nhãn thời gian góc dưới bên phải */}
                    <div className="absolute bottom-1.5 right-1.5 bg-black/70 text-[#a0a0a8] text-[10px] font-mono px-1.5 py-0.5 rounded">
                      {cam.timestamp}
                    </div>
                  </div>

                  {/* DÒNG THÔNG BÁO PHÁT HIỆN CỦA AI */}
                  <div className="px-3 py-2 bg-[#141418] border-t border-[#1e1e24] text-xs">
                    {cam.alertNote ? (
                      <div className="flex items-start gap-1.5">
                        <span className="font-semibold text-white shrink-0">
                          {cam.cowTag ? `Bò #${cam.cowTag}:` : 'Cảnh báo:'}
                        </span>
                        <span className={isCritical ? 'text-red-300 truncate' : 'text-yellow-300 truncate'}>
                          {cam.alertNote}
                        </span>
                      </div>
                    ) : (
                      <div className="text-[#6e6e78] text-[11px]">
                        Không phát hiện bất thường
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* 3. MODAL PHÓNG TO 1 CAMERA CHI TIẾT */}
      {focusedCamera && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121216] border border-[#2c2c36] rounded-lg w-full max-w-5xl overflow-hidden flex flex-col shadow-2xl">
            {/* Modal Header */}
            <div className="px-4 py-3 bg-[#18181e] border-b border-[#252530] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold text-white bg-[#262632] px-2 py-0.5 rounded text-sm">
                  {focusedCamera.code}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    {focusedCamera.name}
                  </h3>
                  <p className="text-xs text-[#8e8e93]">
                    {focusedCamera.barnName} · {focusedCamera.sectionName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {/* Badge trạng thái */}
                {focusedCamera.status === 'critical' ? (
                  <span className="text-xs font-semibold text-red-400 bg-red-950/70 border border-red-500/50 px-2.5 py-1 rounded flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
                    BỆNH CẦN XỬ LÝ
                  </span>
                ) : focusedCamera.status === 'warning' ? (
                  <span className="text-xs font-semibold text-yellow-400 bg-yellow-950/70 border border-yellow-500/50 px-2.5 py-1 rounded flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-yellow-400" />
                    NGHI NGỜ THEO DÕI
                  </span>
                ) : (
                  <span className="text-xs text-green-400 bg-green-950/60 border border-green-500/40 px-2.5 py-1 rounded flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-green-400" />
                    HOẠT ĐỘNG BÌNH THƯỜNG
                  </span>
                )}

                <button
                  onClick={() => setFocusedCamera(null)}
                  className="p-1.5 text-[#8e8e93] hover:text-white rounded bg-[#1e1e26] hover:bg-[#282834]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Video Player */}
            <div className="relative aspect-video bg-black flex items-center justify-center">
              <video
                src={focusedCamera.videoUrl}
                autoPlay
                loop
                muted
                playsInline
                controls
                className="w-full h-full object-contain"
              />

              {/* Phím điều hướng Prev / Next Cam */}
              <button
                onClick={handlePrevCamera}
                title="Camera trước"
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-black/60 hover:bg-black/80 text-white rounded-full border border-white/20 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <button
                onClick={handleNextCamera}
                title="Camera kế tiếp"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-black/60 hover:bg-black/80 text-white rounded-full border border-white/20 transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Footer: Thông tin phát hiện */}
            <div className="px-4 py-3 bg-[#15151a] border-t border-[#22222a] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-[#8e8e93]">Phát hiện AI:</span>
                {focusedCamera.alertNote ? (
                  <span className={focusedCamera.status === 'critical' ? 'text-red-400 font-medium' : 'text-yellow-400 font-medium'}>
                    {focusedCamera.cowTag ? `[Bò #${focusedCamera.cowTag}] ` : ''}{focusedCamera.alertNote}
                  </span>
                ) : (
                  <span className="text-green-400">
                    Khu vực bình thường, đàn bò di chuyển và sinh hoạt ổn định.
                  </span>
                )}
              </div>

              <div className="text-[#6e6e78] font-mono">
                Ghi nhận lúc: {focusedCamera.timestamp}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
