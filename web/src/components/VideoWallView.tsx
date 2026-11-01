import React, { useState, useMemo, useEffect } from 'react';
import { 
  Maximize2, 
  Minimize2, 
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
  theme?: 'dark' | 'light';
}

type LayoutGridType = '2x2' | '3x2' | '3x3';
type SeverityFilter = 'all' | 'critical' | 'warning' | 'normal';

export default function VideoWallView({ onDispatchAction: _onDispatchAction, theme = 'dark' }: VideoWallViewProps) {
  const isLight = theme === 'light';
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

  // Fullscreen trình duyệt và phím tắt điều hướng
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);

  const toggleNativeFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsNativeFullscreen(true);
      }).catch((err) => {
        console.warn('Cannot enter fullscreen:', err);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsNativeFullscreen(false);
      }).catch((err) => {
        console.warn('Cannot exit fullscreen:', err);
      });
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsNativeFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Lắng nghe phím ESC để đóng modal, mũi tên trái / phải để chuyển camera
  useEffect(() => {
    if (!focusedCamera) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFocusedCamera(null);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevCamera();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextCamera();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [focusedCamera, filteredCameras, currentFocusedIndex]);

  return (
    <div className={`flex-1 flex flex-col h-full ${isLight ? 'bg-[#f0f2f5] text-slate-800' : 'bg-[#0a0a0c] text-white'} overflow-hidden select-none`}>
      {/* 1. THANH ĐIỀU HƯỚNG VÀ BỘ LỌC */}
      <header className={`px-4 py-3 ${isLight ? 'bg-white border-slate-200' : 'bg-[#131418] border-[#24252a]'} border-b flex flex-wrap items-center justify-between gap-3 shrink-0`}>
        {/* Bộ lọc Chuồng & Khu vực & Tìm kiếm */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Lọc theo Chuồng */}
          <div className={`flex items-center gap-1.5 text-xs ${isLight ? 'text-slate-600' : 'text-[#8e8e93]'}`}>
            <span>Chuồng:</span>
            <select
              value={selectedBarn}
              onChange={(e) => setSelectedBarn(e.target.value)}
              className={`${isLight ? 'bg-slate-50 border-slate-200 text-slate-800' : 'bg-[#18191d] border-[#28292f] text-white'} border text-xs rounded px-2.5 py-1.5 focus:outline-none`}
            >
              {BARN_OPTIONS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Lọc theo Khu vực */}
          <div className={`flex items-center gap-1.5 text-xs ${isLight ? 'text-slate-600' : 'text-[#8e8e93]'}`}>
            <span>Khu vực:</span>
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className={`${isLight ? 'bg-slate-50 border-slate-200 text-slate-800' : 'bg-[#18191d] border-[#28292f] text-white'} border text-xs rounded px-2.5 py-1.5 focus:outline-none`}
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
            <Search className={`w-3.5 h-3.5 absolute left-2.5 ${isLight ? 'text-slate-400' : 'text-[#6e6e78]'}`} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Mã cam (CAM-01) hoặc số tai..."
              className={`${isLight ? 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400' : 'bg-[#18191d] border-[#28292f] text-white placeholder-neutral-400'} border text-xs rounded pl-8 pr-2.5 py-1.5 w-44 md:w-56 focus:outline-none`}
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className={`absolute right-2 ${isLight ? 'text-slate-400 hover:text-slate-700' : 'text-[#8e8e93] hover:text-white'}`}
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Bộ lọc Mức độ cảnh báo (Chỉ dùng Đỏ, Vàng, Xanh) & Chế độ lưới */}
        <div className="flex items-center gap-2">
          {/* Lọc Mức độ phát hiện */}
          <div className={`flex items-center ${isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#141519] border-[#28292f]'} p-0.5 rounded border text-xs`}>
            <button
              onClick={() => setSeverityFilter('all')}
              className={`px-2.5 py-1 rounded transition-colors ${
                severityFilter === 'all'
                  ? isLight ? 'bg-white text-slate-900 font-semibold shadow-xs' : 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md'
                  : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-neutral-400 hover:text-white hover:bg-[#25262c]'
              }`}
            >
              Tất cả ({counts.all})
            </button>

            <button
              onClick={() => setSeverityFilter('critical')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors ${
                severityFilter === 'critical'
                  ? isLight ? 'bg-rose-100 text-rose-800 border border-rose-300 font-semibold' : 'bg-red-950/70 text-red-300 border border-red-500/60 font-medium'
                  : isLight ? 'text-rose-700 hover:text-rose-900' : 'text-[#8e8e93] hover:text-red-400'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-red-500"></span>
              Bệnh ({counts.critical})
            </button>

            <button
              onClick={() => setSeverityFilter('warning')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors ${
                severityFilter === 'warning'
                  ? isLight ? 'bg-amber-100 text-amber-800 border border-amber-300 font-semibold' : 'bg-yellow-950/70 text-yellow-300 border border-yellow-500/60 font-medium'
                  : isLight ? 'text-amber-700 hover:text-amber-900' : 'text-[#8e8e93] hover:text-yellow-400'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
              Nghi ngờ ({counts.warning})
            </button>

            <button
              onClick={() => setSeverityFilter('normal')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors ${
                severityFilter === 'normal'
                  ? isLight ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 font-semibold' : 'bg-green-950/70 text-green-300 border border-green-500/60 font-medium'
                  : isLight ? 'text-emerald-700 hover:text-emerald-900' : 'text-[#8e8e93] hover:text-green-400'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-green-500"></span>
              Bình thường ({counts.normal})
            </button>
          </div>

          {/* Chọn lưới */}
          <div className={`hidden sm:flex items-center ${isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#141519] border-[#28292f]'} p-0.5 rounded border`}>
            <button
              onClick={() => setLayout('2x2')}
              title="Lưới 4 (2x2)"
              className={`p-1.5 rounded transition-colors ${
                layout === '2x2' ? (isLight ? 'bg-white text-slate-900 shadow-xs' : 'bg-[#45454a] text-white border-2 border-[#71717a] shadow-md') : (isLight ? 'text-slate-500 hover:text-slate-800' : 'text-neutral-400 hover:text-white hover:bg-[#25262c]')
              }`}
            >
              <Grid2X2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setLayout('3x2')}
              title="Lưới 6 (3x2)"
              className={`p-1.5 rounded transition-colors ${
                layout === '3x2' ? (isLight ? 'bg-white text-slate-900 shadow-xs' : 'bg-[#45454a] text-white border-2 border-[#71717a] shadow-md') : (isLight ? 'text-slate-500 hover:text-slate-800' : 'text-neutral-400 hover:text-white hover:bg-[#25262c]')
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
            <p className={`text-sm font-medium ${isLight ? "text-slate-800" : "text-white"} mb-1`}>Không tìm thấy camera phù hợp</p>
            <p className={`text-xs ${isLight ? "text-slate-500" : "text-[#6e6e78]"} mb-3`}>Vui lòng điều chỉnh lại bộ lọc Chuồng, Khu vực hoặc Mức độ cảnh báo.</p>
            <button
              onClick={() => {
                setSelectedBarn('all');
                setSelectedSection('all');
                setSeverityFilter('all');
                setSearchQuery('');
              }}
              className={`text-xs ${isLight ? "bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-sm" : "bg-[#363636] border border-[#666666] text-white hover:bg-[#666666] hover:border-[#838B83]"} px-3 py-1.5 rounded cursor-pointer`}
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
                : 'border border-[#24252a] hover:border-[#71717a]';

              return (
                <div
                  key={cam.id}
                  onClick={() => setFocusedCamera(cam)}
                  className={`flex flex-col ${isLight ? 'bg-white border-slate-200 shadow-2xs' : 'bg-[#111215]'} rounded border ${borderStyle} overflow-hidden cursor-pointer transition-all duration-150`}
                >
                  {/* TIÊU ĐỀ CAMERA: MÃ CAM · CHUỒNG & KHU VỰC */}
                  <div className={`px-3 py-2 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#141519] border-b border-[#24252a]'} border-b flex items-center justify-between text-xs`}>
                    <div className="flex items-center gap-2 truncate">
                      <span className={`font-mono font-bold ${isLight ? 'text-slate-800 bg-white border border-slate-200' : 'text-neutral-200 bg-[#18191d] border border-[#28292f]'} px-1.5 py-0.5 rounded text-[11px]`}>
                        {cam.code}
                      </span>
                      <span className={`${isLight ? 'text-slate-600' : 'text-[#a0a0a8]'} truncate`}>
                        {cam.barnName} · {cam.sectionName}
                      </span>
                    </div>

                    {/* BADGE TRẠNG THÁI */}
                    <div className="shrink-0 ml-2">
                      {isCritical ? (
                        <span className="flex items-center gap-1 text-[11px] font-semibold text-red-500 bg-red-500/10 border border-red-500/30 px-2 py-0.5 rounded">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                          BỆNH
                        </span>
                      ) : isWarning ? (
                        <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-600 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                          NGHI NGỜ
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[11px] text-emerald-600 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          ỔN ĐỊNH
                        </span>
                      )}
                    </div>
                  </div>

                  {/* KHUNG VIDEO CAMERA */}
                  <div className="relative aspect-video bg-black overflow-hidden group">
                    <video
                      src={cam.videoUrl}
                      poster={cam.videoUrl.replace('.mp4', '.jpg')}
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
                    <div className="absolute bottom-1.5 right-1.5 bg-black/70 text-neutral-200 text-[10px] font-mono px-1.5 py-0.5 rounded">
                      {cam.timestamp}
                    </div>
                  </div>

                  {/* DÒNG THÔNG BÁO PHÁT HIỆN CỦA AI */}
                  <div className={`px-3 py-2 ${isLight ? 'bg-slate-50/70 border-slate-200' : 'bg-[#141519] border-t border-[#24252a]'} border-t text-xs`}>
                    {cam.alertNote ? (
                      <div className="flex items-start gap-1.5">
                        <span className={`font-semibold ${isLight ? 'text-slate-900' : 'text-white'} shrink-0`}>
                          {cam.cowTag ? `Bò #${cam.cowTag}:` : 'Cảnh báo:'}
                        </span>
                        <span className={isCritical ? (isLight ? 'text-red-700 font-medium truncate' : 'text-red-300 truncate') : (isLight ? 'text-amber-700 font-medium truncate' : 'text-yellow-300 truncate')}>
                          {cam.alertNote}
                        </span>
                      </div>
                    ) : (
                      <div className={`${isLight ? 'text-slate-500' : 'text-[#6e6e78]'} text-[11px]`}>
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

      {/* 3. MODAL PHÓNG TO TOÀN BỘ MÀN HÌNH (FULL VIEWPORT - FULL WEB) */}
      {focusedCamera && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col w-screen h-screen overflow-hidden select-none animate-in fade-in duration-150">
          {/* Modal Header: Full width sleek bar */}
          <div className={`px-5 py-3 ${isLight ? 'bg-white/95 border-slate-200 text-slate-900' : 'bg-[#121316]/95 border-[#24252a] text-white'} border-b flex items-center justify-between z-10 backdrop-blur-md shrink-0 shadow-lg`}>
            <div className="flex items-center gap-3">
              <span className={`font-mono font-bold ${isLight ? 'text-blue-700 bg-blue-50 border-blue-200' : 'text-amber-400 bg-amber-400/10 border-amber-500/30'} px-2.5 py-1 rounded text-sm tracking-wide border`}>
                {focusedCamera.code}
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'} tracking-tight`}>
                    {focusedCamera.name}
                  </h3>
                  <span className="text-[10px] font-mono uppercase bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 px-1.5 py-0.5 rounded flex items-center gap-1 font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    RTSP LIVE · 1080P
                  </span>
                </div>
                <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-neutral-400'} mt-0.5`}>
                  {focusedCamera.barnName} · {focusedCamera.sectionName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Vị trí camera hiện tại / tổng số */}
              {currentFocusedIndex >= 0 && (
                <div className={`hidden sm:flex items-center gap-1.5 text-xs font-mono ${isLight ? 'bg-slate-100 border-slate-200 text-slate-700' : 'bg-[#18191d] border-[#28292f] text-neutral-300'} border px-2.5 py-1 rounded`}>
                  <span>CAM</span>
                  <span className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{currentFocusedIndex + 1}</span>
                  <span>/</span>
                  <span>{filteredCameras.length}</span>
                </div>
              )}

              {/* Phím tắt gợi ý */}
              <div className={`hidden lg:flex items-center gap-1.5 text-[11px] ${isLight ? 'text-slate-500 bg-slate-100 border-slate-200' : 'text-neutral-400 bg-[#16171b] border-[#232429]'} px-2.5 py-1 rounded border`}>
                <span>Phím:</span>
                <kbd className="px-1 py-0.2 bg-black/30 border border-neutral-600 rounded text-neutral-200 font-mono text-[10px]">←</kbd>
                <kbd className="px-1 py-0.2 bg-black/30 border border-neutral-600 rounded text-neutral-200 font-mono text-[10px]">→</kbd>
                <span>đổi cam ·</span>
                <kbd className="px-1 py-0.2 bg-black/30 border border-neutral-600 rounded text-neutral-200 font-mono text-[10px]">ESC</kbd>
                <span>thoát</span>
              </div>

              {/* Badge trạng thái */}
              {focusedCamera.status === 'critical' ? (
                <span className="text-xs font-semibold text-red-500 bg-red-500/10 border border-red-500/30 px-3 py-1.5 rounded flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                  BỆNH CẦN XỬ LÝ
                </span>
              ) : focusedCamera.status === 'warning' ? (
                <span className="text-xs font-semibold text-amber-600 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  NGHI NGỜ THEO DÕI
                </span>
              ) : (
                <span className="text-xs text-emerald-600 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  HOẠT ĐỘNG BÌNH THƯỜNG
                </span>
              )}

              {/* Nút Toàn màn hình F11 */}
              <button
                onClick={toggleNativeFullscreen}
                className={`p-2 rounded-lg cursor-pointer ${isLight ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700' : 'bg-[#222329] hover:bg-[#32333b] border-[#34353f] text-neutral-300 hover:text-white'} border transition-all flex items-center gap-1 text-xs`}
                title={isNativeFullscreen ? "Thoát toàn màn hình trình duyệt" : "Toàn màn hình trình duyệt (F11)"}
              >
                {isNativeFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                <span className="hidden xl:inline">{isNativeFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}</span>
              </button>

              {/* Nút Đóng */}
              <button
                onClick={() => setFocusedCamera(null)}
                className={`p-2 rounded-lg cursor-pointer ${isLight ? 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700' : 'bg-[#2a171a] hover:bg-[#3d1e23] border-[#5a232b] text-red-300 hover:text-white'} border transition-all flex items-center gap-1.5 font-medium text-xs`}
                title="Đóng chế độ xem lớn (ESC)"
              >
                <X className="w-4 h-4" />
                <span className="hidden sm:inline font-semibold">Đóng [ESC]</span>
              </button>
            </div>
          </div>

          {/* Modal Video Player: Chiếm toàn bộ không gian còn lại của màn hình */}
          <div className="flex-1 relative w-full h-full bg-black flex items-center justify-center overflow-hidden min-h-0">
            <video
              src={focusedCamera.videoUrl}
              poster={focusedCamera.videoUrl.replace('.mp4', '.jpg')}
              autoPlay
              loop
              muted
              playsInline
              controls
              className="w-full h-full object-contain"
            />

            {/* Phím điều hướng Prev / Next Cam to rõ nằm 2 bên lề */}
            <button
              onClick={handlePrevCamera}
              title="Camera trước (Phím mũi tên trái ←)"
              className="absolute left-4 top-1/2 -translate-y-1/2 p-3.5 bg-black/70 hover:bg-black/95 text-white/80 hover:text-white rounded-full border border-white/20 hover:border-white/40 backdrop-blur-md transition-all hover:scale-110 active:scale-95 shadow-2xl group cursor-pointer"
            >
              <ChevronLeft className="w-8 h-8 transition-transform group-hover:-translate-x-0.5" />
            </button>

            <button
              onClick={handleNextCamera}
              title="Camera kế tiếp (Phím mũi tên phải →)"
              className="absolute right-4 top-1/2 -translate-y-1/2 p-3.5 bg-black/70 hover:bg-black/95 text-white/80 hover:text-white rounded-full border border-white/20 hover:border-white/40 backdrop-blur-md transition-all hover:scale-110 active:scale-95 shadow-2xl group cursor-pointer"
            >
              <ChevronRight className="w-8 h-8 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>

          {/* Modal Footer: Thông tin phát hiện & telemetry */}
          <div className={`px-5 py-2.5 ${isLight ? 'bg-white/95 border-slate-200 text-slate-800' : 'bg-[#121316]/95 border-[#24252a] text-neutral-300'} border-t flex flex-wrap items-center justify-between gap-3 text-xs z-10 backdrop-blur-md shrink-0 shadow-lg`}>
            <div className="flex items-center gap-3">
              <span className={`font-semibold ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>Phát hiện AI:</span>
              {focusedCamera.alertNote ? (
                <span className={focusedCamera.status === 'critical' ? (isLight ? 'text-red-700 font-bold' : 'text-red-400 font-semibold') : (isLight ? 'text-amber-700 font-bold' : 'text-amber-400 font-semibold')}>
                  {focusedCamera.cowTag ? `[Bò #${focusedCamera.cowTag}] ` : ''}{focusedCamera.alertNote}
                </span>
              ) : (
                <span className={isLight ? 'text-emerald-700 font-medium' : 'text-emerald-400 font-medium'}>
                  Khu vực bình thường, đàn bò di chuyển và sinh hoạt ổn định.
                </span>
              )}
            </div>

            <div className={`flex items-center gap-4 ${isLight ? 'text-slate-500' : 'text-neutral-400'} font-mono text-[11px]`}>
              <span>Ghi nhận: <strong className={isLight ? 'text-slate-800' : 'text-neutral-200'}>{focusedCamera.timestamp}</strong></span>
              <span className="hidden sm:inline">|</span>
              <span className="hidden sm:inline">Chuẩn nén: <strong className={isLight ? 'text-slate-800' : 'text-neutral-200'}>H.264 / 30 FPS</strong></span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
