import React, { useState, useEffect } from 'react';
import { 
  Edit3, 
  Check, 
  ArrowLeft, 
  Volume2, 
  VolumeX
} from 'lucide-react';
import {
  CameraDef,
  BarnType,
  getStoredCameras,
  getStoredBarnNames,
  saveStoredBarnNames,
  CAMERA_UPDATE_EVENT
} from '../lib/cameraStore';

export default function BarnOverview() {
  // Tab state: 'housing' (Chuồng nuôi) | 'milking' (Chuồng vắt sữa)
  const [barnType, setBarnType] = useState<BarnType>(() => {
    return new URLSearchParams(window.location.search).get('tab') === 'milking' ? 'milking' : 'housing';
  });

  // Barn number selection ('01', '02', '03', '04', '05', '06')
  const [barnNumber, setBarnNumber] = useState<string>('01');

  // Barn names dictionary persisted in localStorage
  const [barnNames, setBarnNames] = useState<Record<string, string>>(() => getStoredBarnNames());

  // Inline rename states
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const currentKey = `${barnType}-${barnNumber}`;
  const currentBarnName = barnNames[currentKey] || (barnType === 'housing' ? `Chuồng Nuôi ${barnNumber}` : `Chuồng Vắt Sữa ${barnNumber}`);
  const [tempName, setTempName] = useState<string>(currentBarnName);

  // Active Camera selection: null = viewing 2D overview, CameraDef = watching live cam + right stats panel
  const [selectedCam, setSelectedCam] = useState<CameraDef | null>(() => {
    const camId = new URLSearchParams(window.location.search).get('cam');
    if (camId) {
      return getStoredCameras().find(c => c.id === camId) || null;
    }
    return null;
  });

  // Hovered Camera (for FOV cone and orientation angle display on 2D diagram)
  const [hoveredCam, setHoveredCam] = useState<CameraDef | null>(null);

  // Sound mute state for live video
  const [isMuted, setIsMuted] = useState<boolean>(true);

  // Cameras list loaded from shared store
  const [allCameras, setAllCameras] = useState<CameraDef[]>(() => getStoredCameras());

  const refreshCameras = () => {
    setAllCameras(getStoredCameras());
  };

  useEffect(() => {
    const handleUpdate = () => refreshCameras();
    window.addEventListener(CAMERA_UPDATE_EVENT, handleUpdate);
    return () => window.removeEventListener(CAMERA_UPDATE_EVENT, handleUpdate);
  }, []);

  // Filter cameras according to current barn type and barn number
  // If no custom camera matches the specific barn number, fall back to matching barnType
  const barnCameras = allCameras.filter(c => c.barnType === barnType && c.barnNumber === barnNumber);
  const activeCameras = barnCameras.length > 0 ? barnCameras : allCameras.filter(c => c.barnType === barnType);

  const handleSaveName = () => {
    if (tempName.trim()) {
      const updated = { ...barnNames, [currentKey]: tempName.trim() };
      setBarnNames(updated);
      saveStoredBarnNames(updated);
    }
    setIsEditingName(false);
  };

  const handleBarnTypeChange = (type: BarnType) => {
    setBarnType(type);
    setSelectedCam(null);
    setHoveredCam(null);
    setIsEditingName(false);
    const newKey = `${type}-${barnNumber}`;
    setTempName(barnNames[newKey] || (type === 'housing' ? `Chuồng Nuôi ${barnNumber}` : `Chuồng Vắt Sữa ${barnNumber}`));
  };

  const handleBarnNumberChange = (num: string) => {
    setBarnNumber(num);
    setSelectedCam(null);
    setHoveredCam(null);
    setIsEditingName(false);
    const newKey = `${barnType}-${num}`;
    setTempName(barnNames[newKey] || (barnType === 'housing' ? `Chuồng Nuôi ${num}` : `Chuồng Vắt Sữa ${num}`));
  };

  // Helper to compute SVG path for FOV frustum/cone
  const getFovConePath = (cam: CameraDef) => {
    const { x, y, dirAngle, fovArc } = cam.pos2d;
    const radius = 150; // length of FOV ray
    const halfArc = fovArc / 2;
    const a1 = ((dirAngle - halfArc) * Math.PI) / 180;
    const a2 = ((dirAngle + halfArc) * Math.PI) / 180;

    const p1x = x + radius * Math.cos(a1);
    const p1y = y + radius * Math.sin(a1);
    const p2x = x + radius * Math.cos(a2);
    const p2y = y + radius * Math.sin(a2);

    return `M ${x} ${y} L ${p1x} ${p1y} A ${radius} ${radius} 0 0 1 ${p2x} ${p2y} Z`;
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0a0a] text-white select-none overflow-hidden relative font-sans">
      
      {/* ============================================================== */}
      {/* 1. TOP BAR: 2 TABS + CHỌN SỐ CHUỒNG + ĐẶT/SỬA TÊN              */}
      {/* ============================================================== */}
      <div className="px-4 py-2 bg-[#0e0e0e] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 shrink-0">
        
        {/* Left: 2 Tabs (Chuồng nuôi | Chuồng vắt sữa) */}
        <div className="flex items-center gap-1.5 bg-[#141414] p-1 rounded-xl">
          <button
            onClick={() => handleBarnTypeChange('housing')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border-0 ${
              barnType === 'housing'
                ? 'bg-[#282828] text-white shadow-[0_6px_16px_rgba(0,0,0,0.85)]'
                : 'bg-[#181818] hover:bg-[#222222] text-neutral-300 hover:text-white shadow-[0_2px_8px_rgba(0,0,0,0.5)] hover:shadow-[0_6px_16px_rgba(0,0,0,0.7)] hover:-translate-y-0.5'
            }`}
          >
            CHUỒNG NUÔI
          </button>

          <button
            onClick={() => handleBarnTypeChange('milking')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border-0 ${
              barnType === 'milking'
                ? 'bg-[#282828] text-white shadow-[0_6px_16px_rgba(0,0,0,0.85)]'
                : 'bg-[#181818] hover:bg-[#222222] text-neutral-300 hover:text-white shadow-[0_2px_8px_rgba(0,0,0,0.5)] hover:shadow-[0_6px_16px_rgba(0,0,0,0.7)] hover:-translate-y-0.5'
            }`}
          >
            CHUỒNG VẮT SỮA
          </button>
        </div>

        {/* Center: Chọn chuồng số mấy + Đặt & Sửa tên chuồng */}
        <div className="flex items-center gap-3">
          {/* Barn number selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-neutral-400 font-mono">Chuồng:</span>
            <div className="flex items-center gap-1">
              {['01', '02', '03', '04', '05', '06'].map((num) => (
                <button
                  key={num}
                  onClick={() => handleBarnNumberChange(num)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer border-0 ${
                    barnNumber === num
                      ? 'bg-[#2c2c2c] text-white shadow-[0_6px_14px_rgba(0,0,0,0.85)]'
                      : 'bg-[#181818] hover:bg-[#242424] text-neutral-300 hover:text-white shadow-[0_2px_6px_rgba(0,0,0,0.5)] hover:shadow-[0_6px_14px_rgba(0,0,0,0.7)] hover:-translate-y-0.5'
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          <div className="h-4 w-[1px] bg-white/10 hidden sm:block" />

          {/* Sửa tên chuồng trực tiếp */}
          <div className="flex items-center gap-2">
            {isEditingName ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                  className="bg-[#181818] text-white px-2.5 py-1 rounded-lg text-xs border-0 focus:outline-none focus:ring-1 focus:ring-white/40 w-56 font-medium shadow-inner"
                  autoFocus
                />
                <button
                  onClick={handleSaveName}
                  className="px-2.5 py-1 bg-[#242424] hover:bg-[#303030] text-white text-xs font-bold rounded-lg shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_6px_16px_rgba(0,0,0,0.8)] hover:-translate-y-0.5 cursor-pointer border-0 transition-all"
                  title="Lưu tên"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-bold text-white tracking-wide">
                  {currentBarnName}
                </span>
                <button
                  onClick={() => {
                    setTempName(currentBarnName);
                    setIsEditingName(true);
                  }}
                  className="p-1.5 rounded-lg bg-[#181818] hover:bg-[#242424] text-neutral-300 hover:text-white transition-all cursor-pointer border-0 shadow-[0_2px_6px_rgba(0,0,0,0.5)] hover:shadow-[0_6px_14px_rgba(0,0,0,0.7)] hover:-translate-y-0.5"
                  title="Sửa tên chuồng"
                >
                  <Edit3 className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right status info */}
        <div className="hidden xl:flex items-center gap-3 text-xs font-mono text-neutral-400">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>{activeCameras.length} Camera trực tuyến</span>
          </span>
          <span>·</span>
          <span>Sức khỏe đàn: 98.6%</span>
        </div>

      </div>

      {/* ============================================================== */}
      {/* 2. MAIN WORKSPACE: 2D DIAGRAM OR LIVE STREAM + RIGHT PANEL     */}
      {/* ============================================================== */}
      <div className="flex-1 flex overflow-hidden p-3 gap-3">
        
        {/* ========================================================== */}
        {/* VIEW A: CHẾ ĐỘ SƠ ĐỒ 2D TO BẢN                             */}
        {/* ========================================================== */}
        {!selectedCam && (
          <div className="flex-1 flex flex-col bg-[#101010] rounded-2xl border border-white/[0.08] overflow-hidden shadow-2xl relative">
            
            {/* Header của Sơ đồ */}
            <div className="px-4 py-2 bg-[#141414] border-b border-white/[0.08] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                  SƠ ĐỒ BỐ CỤC KIẾN TRÚC · {barnType === 'housing' ? 'CHUỒNG NUÔI' : 'CHUỒNG VẮT SỮA'}
                </span>
                <span className="text-[11px] text-neutral-400 font-mono hidden sm:inline">
                  (Rê chuột xem góc quét camera · Nhấn vào camera để xem luồng trực tiếp)
                </span>
              </div>

              {hoveredCam ? (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#1c1c1c] border border-amber-400/40 text-xs font-mono text-white shadow-lg shrink-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <span className="font-bold text-emerald-400 shrink-0">{hoveredCam.code}</span>
                  <span className="text-neutral-500 shrink-0">·</span>
                  <span className="text-white font-sans font-semibold shrink-0">{hoveredCam.name}</span>
                  <span className="text-neutral-600 hidden sm:inline">|</span>
                  <span className="text-amber-300 font-sans font-bold flex items-center gap-1">
                    <span>🎯</span>
                    <span>{hoveredCam.functionDesc}</span>
                  </span>
                </div>
              ) : (
                <div className="text-[11px] font-mono text-neutral-400 flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>Rê chuột vào camera để xem chức năng chuyên biệt</span>
                </div>
              )}
            </div>

            {/* Sơ đồ 2D dạng SVG kỹ thuật cao, trực quan, đen tuyền than xám chuẩn */}
            <div className="flex-1 w-full h-full relative p-2 flex items-center justify-center overflow-auto">
              {/* THẺ THÔNG TIN NỔI KHỐI CAO CẤP GÓC TRÊN BÊN PHẢI KHI DI CHUỘT VÀO CAMERA */}
              {hoveredCam && (
                <div className="absolute top-4 right-4 z-30 max-w-sm sm:max-w-md bg-[#181818]/95 backdrop-blur-md border border-white/20 rounded-xl p-3.5 sm:p-4 shadow-[0_20px_50px_rgba(0,0,0,0.95)] pointer-events-none transition-all duration-150 animate-in fade-in zoom-in-95">
                  {/* Dòng 1: Mã camera + Tên camera + Khu vực + Góc quét */}
                  <div className="flex items-center gap-2 pb-2 mb-2.5 border-b border-white/10 text-xs font-mono">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold text-[11px]">
                      {hoveredCam.code}
                    </span>
                    <strong className="text-white font-sans text-xs sm:text-[13px] tracking-wide truncate">
                      {hoveredCam.name}
                    </strong>
                    <span className="text-neutral-500">·</span>
                    <span className="text-amber-400 font-bold text-[11px] shrink-0 ml-auto font-mono">
                      (Góc {hoveredCam.pos2d.dirAngle}°)
                    </span>
                  </div>

                  {/* Khu vực chi tiết */}
                  <div className="text-[11px] text-neutral-300 font-mono mb-2.5 flex items-center gap-1.5">
                    <span className="text-neutral-500">📍</span>
                    <span className="truncate">{hoveredCam.zone}</span>
                  </div>

                  {/* Dòng 2: CHỨC NĂNG CỦA CAMERA - Hiển thị nổi bật, rõ ràng */}
                  <div className="bg-[#101010] p-3 rounded-xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-[#161616] to-[#101010] space-y-1.5 shadow-inner">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-amber-400 uppercase tracking-wider">
                      <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                      <span>CHỨC NĂNG TỐI ƯU CỦA CAMERA:</span>
                    </div>
                    <p className="text-xs sm:text-[13px] font-bold text-white leading-relaxed pl-3.5 border-l-2 border-amber-400/70">
                      {hoveredCam.functionDesc}
                    </p>
                  </div>

                  {/* Gợi ý tương tác */}
                  <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-neutral-400">
                    <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      RTSP H.264 Sẵn sàng
                    </span>
                    <span className="text-neutral-300 font-sans font-medium text-[11px]">
                      Nhấn vào camera để mở Video Trực Tiếp ↗
                    </span>
                  </div>
                </div>
              )}

              <svg
                viewBox="0 0 1000 520"
                className="w-full h-full max-h-[750px] object-contain select-none"
              >
                <defs>
                  {/* Subtle Technical CAD Grid */}
                  <pattern id="cadGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <line x1="0" y1="0" x2="20" y2="0" stroke="rgba(255,255,255,0.025)" strokeWidth="0.8" />
                    <line x1="0" y1="0" x2="0" y2="20" stroke="rgba(255,255,255,0.025)" strokeWidth="0.8" />
                  </pattern>

                  {/* Gradient for FOV light cone anchored at camera coordinates */}
                  {hoveredCam && (
                    <radialGradient
                      id="fovGlow"
                      gradientUnits="userSpaceOnUse"
                      cx={hoveredCam.pos2d.x}
                      cy={hoveredCam.pos2d.y}
                      r={150}
                    >
                      <stop offset="0%" stopColor="rgba(255, 255, 255, 0.45)" />
                      <stop offset="50%" stopColor="rgba(255, 255, 255, 0.18)" />
                      <stop offset="100%" stopColor="rgba(255, 255, 255, 0.0)" />
                    </radialGradient>
                  )}
                </defs>

                {/* Floor background - Pure Jet Black */}
                <rect x="20" y="20" width="960" height="480" rx="14" fill="#0c0c0c" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
                <rect x="20" y="20" width="960" height="480" fill="url(#cadGrid)" />

                {/* ==================================================== */}
                {/* 2D LAYOUT 1: CHUỒNG NUÔI (HOUSING BARN)              */}
                {/* ==================================================== */}
                {barnType === 'housing' && (
                  <g>
                    {/* KHU VỰC CỬA ĐẦU HỒI CHUỒNG (WEST ENTRANCE) */}
                    <rect x="35" y="35" width="75" height="450" rx="6" fill="#121212" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                    <rect x="42" y="45" width="60" height="18" rx="3" fill="#1f1f1f" stroke="rgba(255,255,255,0.15)" strokeWidth="0.8" />
                    <text x="72" y="57" textAnchor="middle" fill="#d4d4d4" fontSize="8" fontWeight="800">ĐẦU HỒI</text>

                    {/* Cửa cuốn công nghiệp xe TMR vào rải cỏ */}
                    <rect x="40" y="215" width="65" height="90" rx="4" fill="#171717" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
                    {/* Các thanh nan cửa cuốn */}
                    {Array.from({ length: 9 }).map((_, i) => (
                      <line
                        key={`shutter-${i}`}
                        x1="43"
                        y1={224 + i * 9}
                        x2="102"
                        y2={224 + i * 9}
                        stroke="rgba(255,255,255,0.1)"
                        strokeWidth="1.2"
                      />
                    ))}
                    <text x="72" y="322" textAnchor="middle" fill="#a3a3a3" fontSize="8" fontWeight="800" fontFamily="monospace">CỬA TMR</text>

                    {/* DÃY Ô NẰM CÁT BẮC (NORTH CUBICLES) */}
                    <rect x="120" y="35" width="720" height="110" rx="6" fill="#141414" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                    
                    {/* Nhãn phân khu Bắc - Góc trái an toàn */}
                    <rect x="128" y="44" width="145" height="18" rx="4" fill="#222222" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
                    <text x="136" y="56" fill="#ffffff" fontSize="9.5" fontWeight="800">DÃY Ô NẰM CÁT (BẮC)</text>
                    <text x="250" y="56" fill="#888888" fontSize="8" fontFamily="monospace">60 Ô</text>

                    {/* Vách ngăn chữ U inox uốn cong DeLaval & Bò Holstein nằm nghỉ */}
                    {Array.from({ length: 22 }).map((_, i) => {
                      const cx = 145 + i * 31.5;
                      const hasCow = [2, 5, 10, 13, 17, 21].includes(i);
                      return (
                        <g key={`cub-top-${i}`}>
                          {/* Loop divider partition */}
                          <path
                            d={`M ${cx} 38 L ${cx} 122 A 4.5 4.5 0 0 0 ${cx + 7} 122 L ${cx + 7} 38`}
                            stroke="rgba(255,255,255,0.22)"
                            strokeWidth="1.3"
                            fill="none"
                          />
                          {/* Top-down Holstein dairy cow resting */}
                          {hasCow && (
                            <g transform={`translate(${cx + 14}, 94)`}>
                              {/* White body */}
                              <ellipse cx="0" cy="0" rx="7.5" ry="16" fill="#dedede" stroke="#999999" strokeWidth="0.6" />
                              {/* Black spots */}
                              <path d="M -5 -8 Q -1 -12 4 -6 Q 2 -2 -3 -3 Z" fill="#1c1c1c" />
                              <path d="M 2 2 Q 7 5 5 11 Q 0 9 2 2 Z" fill="#1c1c1c" />
                              <path d="M -6 5 Q -2 7 -4 12 Q -7 10 -6 5 Z" fill="#1c1c1c" />
                              {/* Cow Head */}
                              <ellipse cx="0" cy="-15" rx="4" ry="3.5" fill="#dedede" />
                              <circle cx="-1.5" cy="-16" r="1.2" fill="#1c1c1c" />
                              {/* Muzzle */}
                              <ellipse cx="0" cy="-18" rx="2.8" ry="1.6" fill="#b08968" opacity="0.65" />
                            </g>
                          )}
                        </g>
                      );
                    })}
                    {/* Thanh cản vai (Neck rail) */}
                    <line x1="130" y1="75" x2="830" y2="75" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
                    {/* Thanh chặn ngực (Brisket board) */}
                    <line x1="130" y1="112" x2="830" y2="112" stroke="rgba(255,255,255,0.14)" strokeWidth="1" strokeDasharray="3 3" />

                    {/* HÀNH LANG CÀO PHÂN & MÁNG NƯỚC BẮC */}
                    <rect x="120" y="145" width="720" height="60" fill="#101010" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                    {/* Sàn bê tông xẻ rãnh chống trượt */}
                    {Array.from({ length: 18 }).map((_, i) => (
                      <line
                        key={`groove-top-${i}`}
                        x1={135 + i * 40}
                        y1="148"
                        x2={135 + i * 40}
                        y2="202"
                        stroke="rgba(255,255,255,0.03)"
                        strokeWidth="1"
                      />
                    ))}
                    {/* Rãnh & Cánh cào phân tự động (Automatic Scraper) */}
                    <line x1="125" y1="175" x2="835" y2="175" stroke="rgba(255,255,255,0.12)" strokeWidth="1.2" strokeDasharray="6 4" />
                    <path d="M 610 160 L 625 175 L 610 190" stroke="rgba(255,255,255,0.3)" strokeWidth="2" fill="none" strokeLinecap="round" />

                    {/* Máng nước uống tự động inox có phao cơ Bắc 1 & 2 */}
                    <g transform="translate(460, 153)">
                      <rect width="55" height="18" rx="3" fill="#1c1c1c" stroke="#666666" strokeWidth="1.2" />
                      <rect x="3" y="3" width="49" height="12" rx="2" fill="#242424" />
                      <line x1="8" y1="9" x2="47" y2="9" stroke="#888888" strokeWidth="0.8" strokeDasharray="3 2" />
                      <text x="27" y="11" textAnchor="middle" fill="#cccccc" fontSize="7" fontWeight="700">MÁNG NƯỚC</text>
                    </g>

                    <g transform="translate(720, 153)">
                      <rect width="55" height="18" rx="3" fill="#1c1c1c" stroke="#666666" strokeWidth="1.2" />
                      <rect x="3" y="3" width="49" height="12" rx="2" fill="#242424" />
                      <line x1="8" y1="9" x2="47" y2="9" stroke="#888888" strokeWidth="0.8" strokeDasharray="3 2" />
                      <text x="27" y="11" textAnchor="middle" fill="#cccccc" fontSize="7" fontWeight="700">MÁNG NƯỚC</text>
                    </g>

                    {/* TRỤC ĂN TMR TRUNG TÂM (CENTRAL FEED ALLEY & AGV ROBOT) */}
                    <rect x="120" y="205" width="720" height="110" fill="#151515" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" />
                    
                    {/* Tuyến xe rải cỏ trung tâm (Polished concrete lane) */}
                    <rect x="125" y="232" width="710" height="56" fill="#111111" />
                    <line x1="125" y1="260" x2="835" y2="260" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" strokeDasharray="8 6" />

                    {/* Thảm cỏ tươi TMR dọc 2 mép máng ăn */}
                    <rect x="125" y="217" width="710" height="15" fill="#1a2718" />
                    <rect x="125" y="288" width="710" height="15" fill="#1a2718" />
                    {/* Hạt cỏ xanh tự nhiên */}
                    {Array.from({ length: 30 }).map((_, i) => (
                      <g key={`grass-${i}`}>
                        <circle cx={140 + i * 23} cy="224" r="1.2" fill="#22c55e" opacity="0.35" />
                        <circle cx={145 + i * 23} cy="295" r="1.2" fill="#22c55e" opacity="0.35" />
                      </g>
                    ))}

                    {/* Rào tự khóa đầu Headlock trên & dưới (Self-locking Headlocks) */}
                    {Array.from({ length: 44 }).map((_, i) => {
                      const hx = 132 + i * 16;
                      return (
                        <g key={`headlock-${i}`}>
                          <line x1={hx} y1="205" x2={hx + 4} y2="217" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" />
                          <line x1={hx + 8} y1="205" x2={hx + 4} y2="217" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" />
                          <line x1={hx} y1="315" x2={hx + 4} y2="303" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" />
                          <line x1={hx + 8} y1="315" x2={hx + 4} y2="303" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" />
                        </g>
                      );
                    })}

                    {/* Một số bò đứng ăn ở rào Headlock */}
                    {[180, 280, 360, 490, 600].map((bx) => (
                      <g key={`cow-eat-top-${bx}`} transform={`translate(${bx}, 188)`}>
                        <ellipse cx="0" cy="0" rx="7" ry="15" fill="#dedede" stroke="#999999" strokeWidth="0.6" />
                        <path d="M -4 -6 Q 0 -9 3 -5 Q 1 -1 -3 -2 Z" fill="#1c1c1c" />
                        <path d="M 2 3 Q 6 6 4 10 Q -1 8 2 3 Z" fill="#1c1c1c" />
                        <ellipse cx="0" cy="15" rx="3.5" ry="3" fill="#dedede" />
                        <ellipse cx="0" cy="18" rx="2.5" ry="1.5" fill="#b08968" opacity="0.65" />
                      </g>
                    ))}

                    {[220, 380, 500, 740].map((bx) => (
                      <g key={`cow-eat-bot-${bx}`} transform={`translate(${bx}, 332)`}>
                        <ellipse cx="0" cy="0" rx="7" ry="15" fill="#dedede" stroke="#999999" strokeWidth="0.6" />
                        <path d="M -4 -6 Q 0 -9 3 -5 Q 1 -1 -3 -2 Z" fill="#1c1c1c" />
                        <path d="M 2 3 Q 6 6 4 10 Q -1 8 2 3 Z" fill="#1c1c1c" />
                        <ellipse cx="0" cy="-15" rx="3.5" ry="3" fill="#dedede" />
                        <ellipse cx="0" cy="-18" rx="2.5" ry="1.5" fill="#b08968" opacity="0.65" />
                      </g>
                    ))}

                    {/* Nhãn trục giữa - Tọa độ an toàn, không camera nào che */}
                    <rect x="495" y="251" width="135" height="18" rx="4" fill="#222222" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />
                    <text x="562" y="263" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="800">TRỤC ĂN TMR</text>

                    {/* Robot AGV vun cỏ tự động (DeLaval OptiDuo) */}
                    <g transform="translate(680, 260)">
                      <circle r="16" fill="#202020" stroke="#ffffff" strokeWidth="1.3" />
                      <circle r="8" fill="#2c2c2c" />
                      <circle cx="0" cy="0" r="2.5" fill="#10b981" />
                      <text x="0" y="26" textAnchor="middle" fill="#a3a3a3" fontSize="8" fontWeight="800" fontFamily="monospace">ROBOT AGV</text>
                    </g>

                    {/* HÀNH LANG CÀO PHÂN & MÁNG NƯỚC NAM */}
                    <rect x="120" y="315" width="720" height="60" fill="#101010" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                    {Array.from({ length: 18 }).map((_, i) => (
                      <line
                        key={`groove-bot-${i}`}
                        x1={135 + i * 40}
                        y1="318"
                        x2={135 + i * 40}
                        y2="372"
                        stroke="rgba(255,255,255,0.03)"
                        strokeWidth="1"
                      />
                    ))}
                    <line x1="125" y1="345" x2="835" y2="345" stroke="rgba(255,255,255,0.12)" strokeWidth="1.2" strokeDasharray="6 4" />
                    <path d="M 610 330 L 625 345 L 610 360" stroke="rgba(255,255,255,0.3)" strokeWidth="2" fill="none" strokeLinecap="round" />

                    {/* Máng nước uống tự động inox Nam 1 & 2 */}
                    <g transform="translate(460, 345)">
                      <rect width="55" height="18" rx="3" fill="#1c1c1c" stroke="#666666" strokeWidth="1.2" />
                      <rect x="3" y="3" width="49" height="12" rx="2" fill="#242424" />
                      <line x1="8" y1="9" x2="47" y2="9" stroke="#888888" strokeWidth="0.8" strokeDasharray="3 2" />
                      <text x="27" y="11" textAnchor="middle" fill="#cccccc" fontSize="7" fontWeight="700">MÁNG NƯỚC</text>
                    </g>

                    <g transform="translate(720, 345)">
                      <rect width="55" height="18" rx="3" fill="#1c1c1c" stroke="#666666" strokeWidth="1.2" />
                      <rect x="3" y="3" width="49" height="12" rx="2" fill="#242424" />
                      <line x1="8" y1="9" x2="47" y2="9" stroke="#888888" strokeWidth="0.8" strokeDasharray="3 2" />
                      <text x="27" y="11" textAnchor="middle" fill="#cccccc" fontSize="7" fontWeight="700">MÁNG NƯỚC</text>
                    </g>

                    {/* DÃY Ô NẰM CÁT NAM (SOUTH CUBICLES) */}
                    <rect x="120" y="375" width="720" height="110" rx="6" fill="#141414" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                    
                    {/* Nhãn phân khu Nam */}
                    <rect x="128" y="460" width="145" height="18" rx="4" fill="#222222" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
                    <text x="136" y="472" fill="#ffffff" fontSize="9.5" fontWeight="800">DÃY Ô NẰM CÁT (NAM)</text>
                    <text x="250" y="472" fill="#888888" fontSize="8" fontFamily="monospace">60 Ô</text>

                    {/* Vách ngăn chữ U inox & Bò nằm hàng dưới */}
                    {Array.from({ length: 22 }).map((_, i) => {
                      const cx = 145 + i * 31.5;
                      const hasCow = [1, 4, 7, 10, 13, 18].includes(i);
                      return (
                        <g key={`cub-bot-${i}`}>
                          <path
                            d={`M ${cx} 482 L ${cx} 398 A 4.5 4.5 0 0 1 ${cx + 7} 398 L ${cx + 7} 482`}
                            stroke="rgba(255,255,255,0.22)"
                            strokeWidth="1.3"
                            fill="none"
                          />
                          {hasCow && (
                            <g transform={`translate(${cx + 14}, 426)`}>
                              <ellipse cx="0" cy="0" rx="7.5" ry="16" fill="#dedede" stroke="#999999" strokeWidth="0.6" />
                              <path d="M -5 -8 Q -1 -12 4 -6 Q 2 -2 -3 -3 Z" fill="#1c1c1c" />
                              <path d="M 2 2 Q 7 5 5 11 Q 0 9 2 2 Z" fill="#1c1c1c" />
                              <path d="M -6 5 Q -2 7 -4 12 Q -7 10 -6 5 Z" fill="#1c1c1c" />
                              <ellipse cx="0" cy="15" rx="4" ry="3.5" fill="#dedede" />
                              <circle cx="-1.5" cy="16" r="1.2" fill="#1c1c1c" />
                              <ellipse cx="0" cy="18" rx="2.8" ry="1.6" fill="#b08968" opacity="0.65" />
                            </g>
                          )}
                        </g>
                      );
                    })}
                    <line x1="130" y1="445" x2="830" y2="445" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
                    <line x1="130" y1="408" x2="830" y2="408" stroke="rgba(255,255,255,0.14)" strokeWidth="1" strokeDasharray="3 3" />

                    {/* HỆ THỐNG QUẠT TRẦN CÔNG NGHIỆP HVLS (7m) */}
                    {[240, 420, 600, 780].map((fx) => (
                      <g key={`fan-top-${fx}`} transform={`translate(${fx}, 90)`}>
                        <circle r="14" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="0.8" strokeDasharray="3 2" />
                        <line x1="-12" y1="0" x2="12" y2="0" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
                        <line x1="0" y1="-12" x2="0" y2="12" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
                        <circle r="3" fill="#444444" stroke="#ffffff" strokeWidth="0.8" />
                      </g>
                    ))}

                    {[240, 420, 600, 780].map((fx) => (
                      <g key={`fan-bot-${fx}`} transform={`translate(${fx}, 430)`}>
                        <circle r="14" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="0.8" strokeDasharray="3 2" />
                        <line x1="-12" y1="0" x2="12" y2="0" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
                        <line x1="0" y1="-12" x2="0" y2="12" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
                        <circle r="3" fill="#444444" stroke="#ffffff" strokeWidth="0.8" />
                      </g>
                    ))}

                    {/* TRẠM CHỔI CỌ LƯNG & MÁNG CÁM TINH (EAST STATION) */}
                    <rect x="850" y="35" width="115" height="450" rx="6" fill="#121212" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
                    
                    {/* Nhãn trạm chổi */}
                    <rect x="856" y="44" width="102" height="18" rx="4" fill="#222222" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
                    <text x="907" y="56" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="800">TRẠM CHỔI & CÁM</text>

                    {/* Chổi massage xoay 1 */}
                    <g transform="translate(907, 140)">
                      <circle r="22" fill="#1b1b1b" stroke="rgba(255,255,255,0.25)" strokeWidth="1.2" />
                      {Array.from({ length: 12 }).map((_, i) => (
                        <line
                          key={`brush-1-${i}`}
                          x1="0"
                          y1="0"
                          x2={22 * Math.cos((i * 30 * Math.PI) / 180)}
                          y2={22 * Math.sin((i * 30 * Math.PI) / 180)}
                          stroke="rgba(255,255,255,0.18)"
                          strokeWidth="1"
                        />
                      ))}
                      <circle r="8" fill="#2c2c2c" stroke="#ffffff" strokeWidth="1" />
                      <text x="0" y="34" textAnchor="middle" fill="#a3a3a3" fontSize="8" fontWeight="700">CHỔI #1</text>
                    </g>

                    {/* Máng cám tinh thông minh RFID */}
                    <g transform="translate(907, 260)">
                      <rect x="-22" y="-14" width="44" height="28" rx="4" fill="#202020" stroke="#777777" strokeWidth="1" />
                      <line x1="-16" y1="0" x2="16" y2="0" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
                      <circle cx="0" cy="0" r="3" fill="#10b981" />
                      <text x="0" y="24" textAnchor="middle" fill="#a3a3a3" fontSize="8" fontWeight="700">MÁNG CÁM</text>
                    </g>

                    {/* Chổi massage xoay 2 */}
                    <g transform="translate(907, 380)">
                      <circle r="22" fill="#1b1b1b" stroke="rgba(255,255,255,0.25)" strokeWidth="1.2" />
                      {Array.from({ length: 12 }).map((_, i) => (
                        <line
                          key={`brush-2-${i}`}
                          x1="0"
                          y1="0"
                          x2={22 * Math.cos((i * 30 * Math.PI) / 180)}
                          y2={22 * Math.sin((i * 30 * Math.PI) / 180)}
                          stroke="rgba(255,255,255,0.18)"
                          strokeWidth="1"
                        />
                      ))}
                      <circle r="8" fill="#2c2c2c" stroke="#ffffff" strokeWidth="1" />
                      <text x="0" y="34" textAnchor="middle" fill="#a3a3a3" fontSize="8" fontWeight="700">CHỔI #2</text>
                    </g>

                    {/* Cột thép kết cấu I-Beam chính của chuồng */}
                    {[120, 360, 600, 840].map((cx) => (
                      <g key={`col-top-${cx}`}>
                        <rect x={cx - 5} y="33" width="10" height="10" rx="1.5" fill="#303030" stroke="#777777" strokeWidth="0.8" />
                        <rect x={cx - 5} y="477" width="10" height="10" rx="1.5" fill="#303030" stroke="#777777" strokeWidth="0.8" />
                      </g>
                    ))}
                  </g>
                )}

                {/* ==================================================== */}
                {/* 2D LAYOUT 2: CHUỒNG VẮT SỮA (MILKING PARLOR / BARN)  */}
                {/* ==================================================== */}
                {barnType === 'milking' && (
                  <g>
                    {/* KHU 1: TRẠM ROBOT VẮT SỮA AMS (DELAVAL VMS) */}
                    <rect x="35" y="35" width="380" height="215" rx="6" fill="#131313" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
                    
                    <rect x="45" y="45" width="155" height="18" rx="4" fill="#222222" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
                    <text x="55" y="57" fill="#ffffff" fontSize="9.5" fontWeight="800">ROBOT VẮT SỮA AMS</text>

                    {/* Robot stall 1 (DeLaval VMS #1) */}
                    <g transform="translate(50, 75)">
                      <rect width="165" height="160" rx="5" fill="#181818" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                      {/* Bò đang được vắt */}
                      <g transform="translate(82, 70)">
                        <ellipse cx="0" cy="0" rx="10" ry="24" fill="#dedede" stroke="#999999" strokeWidth="0.8" />
                        <path d="M -6 -12 Q -1 -16 5 -8 Q 2 -3 -4 -4 Z" fill="#1c1c1c" />
                        <path d="M 3 3 Q 9 7 7 15 Q 0 12 3 3 Z" fill="#1c1c1c" />
                        <ellipse cx="0" cy="-22" rx="5" ry="4" fill="#dedede" />
                        <circle cx="-2" cy="-23" r="1.5" fill="#1c1c1c" />
                      </g>
                      {/* Robotic Arm assembly */}
                      <path d="M 25 115 L 75 90 L 105 105" stroke="#ffffff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                      <circle cx="105" cy="105" r="6" fill="#444444" stroke="#ffffff" strokeWidth="1" />
                      {/* Teat spray cups */}
                      <circle cx="95" cy="125" r="3" fill="#10b981" />
                      <circle cx="103" cy="125" r="3" fill="#10b981" />
                      <circle cx="111" cy="125" r="3" fill="#10b981" />
                      <circle cx="119" cy="125" r="3" fill="#10b981" />
                      <text x="82" y="24" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700">ROBOT VMS #1</text>
                    </g>

                    {/* Robot stall 2 (DeLaval VMS #2) */}
                    <g transform="translate(235, 75)">
                      <rect width="165" height="160" rx="5" fill="#181818" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                      <g transform="translate(82, 70)">
                        <ellipse cx="0" cy="0" rx="10" ry="24" fill="#dedede" stroke="#999999" strokeWidth="0.8" />
                        <path d="M -6 -12 Q -1 -16 5 -8 Q 2 -3 -4 -4 Z" fill="#1c1c1c" />
                        <path d="M 3 3 Q 9 7 7 15 Q 0 12 3 3 Z" fill="#1c1c1c" />
                        <ellipse cx="0" cy="-22" rx="5" ry="4" fill="#dedede" />
                        <circle cx="-2" cy="-23" r="1.5" fill="#1c1c1c" />
                      </g>
                      <path d="M 25 115 L 75 90 L 105 105" stroke="#ffffff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                      <circle cx="105" cy="105" r="6" fill="#444444" stroke="#ffffff" strokeWidth="1" />
                      <circle cx="95" cy="125" r="3" fill="#10b981" />
                      <circle cx="103" cy="125" r="3" fill="#10b981" />
                      <circle cx="111" cy="125" r="3" fill="#10b981" />
                      <circle cx="119" cy="125" r="3" fill="#10b981" />
                      <text x="82" y="24" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700">ROBOT VMS #2</text>
                    </g>

                    {/* Đường ống inox dẫn sữa vô trùng từ Robot sang bồn lạnh */}
                    <path d="M 132 235 L 132 255 L 245 255 L 245 325" stroke="#666666" strokeWidth="2.5" fill="none" strokeDasharray="4 2" />

                    {/* KHU 5: PHÒNG BỒN LẠNH SỮA TRUNG TÂM */}
                    <rect x="35" y="265" width="380" height="220" rx="6" fill="#111111" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
                    
                    <rect x="45" y="275" width="165" height="18" rx="4" fill="#222222" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
                    <text x="55" y="287" fill="#ffffff" fontSize="9.5" fontWeight="800">BỒN LẠNH SỮA 10.000L</text>

                    {/* Bồn Inox nằm ngang 10.000 Lít cách nhiệt */}
                    <g transform="translate(180, 335)">
                      <rect width="210" height="115" rx="18" fill="#1a1a1a" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
                      {/* Vệt phản chiếu kim loại inox */}
                      <rect x="8" y="10" width="194" height="14" rx="7" fill="rgba(255,255,255,0.06)" />
                      {/* Cửa kiểm tra manhole trên nóc */}
                      <rect x="85" y="-8" width="40" height="9" rx="3" fill="#2c2c2c" stroke="#666666" strokeWidth="1" />
                      {/* Motor cánh khuấy */}
                      <circle cx="105" cy="-14" r="5" fill="#3a3a3a" />

                      {/* Đồng hồ LED hiển thị nhiệt độ & Dung tích */}
                      <rect x="65" y="40" width="80" height="34" rx="4" fill="#0a0a0a" stroke="#444444" strokeWidth="1" />
                      <text x="105" y="62" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="800" fontFamily="monospace">3.8°C</text>
                      <text x="105" y="95" textAnchor="middle" fill="#a3a3a3" fontSize="8.5" fontWeight="700">10.000 LÍT · INOX 316L</text>
                    </g>

                    {/* KHU 2: SÂN CHỜ VẮT SỮA (HOLDING YARD) */}
                    <rect x="430" y="35" width="250" height="215" rx="6" fill="#121212" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
                    
                    <rect x="440" y="45" width="120" height="18" rx="4" fill="#222222" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
                    <text x="450" y="57" fill="#ffffff" fontSize="9.5" fontWeight="800">SÂN CHỜ VẮT</text>

                    {/* Rãnh sàn chống trượt & Cửa lùa đàn tự động */}
                    {Array.from({ length: 7 }).map((_, i) => (
                      <line
                        key={`hold-slot-${i}`}
                        x1="450"
                        y1={85 + i * 20}
                        x2="660"
                        y2={85 + i * 20}
                        stroke="rgba(255,255,255,0.05)"
                        strokeWidth="1.5"
                      />
                    ))}
                    {/* Bò chờ xếp hàng trong sân */}
                    {[480, 550, 620].map((cx, i) => (
                      <g key={`waiting-cow-${i}`} transform={`translate(${cx}, ${135 + (i % 2) * 25})`}>
                        <ellipse cx="0" cy="0" rx="6.5" ry="14" fill="#cccccc" stroke="#888888" strokeWidth="0.6" />
                        <path d="M -4 -6 Q 0 -8 3 -4 Q 1 -1 -3 -2 Z" fill="#1c1c1c" />
                      </g>
                    ))}
                    <line x1="450" y1="210" x2="660" y2="210" stroke="#777777" strokeWidth="2" strokeDasharray="5 3" />
                    <text x="555" y="226" textAnchor="middle" fill="#888888" fontSize="8" fontWeight="700" fontFamily="monospace">CỬA LÙA ĐÀN TỰ ĐỘNG</text>

                    {/* KHU 6: LỐI HỒI CHUỒNG & HỐ NHÚNG MÓNG CuSO4 */}
                    <rect x="430" y="265" width="250" height="220" rx="6" fill="#101010" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                    
                    <rect x="440" y="275" width="155" height="18" rx="4" fill="#222222" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
                    <text x="450" y="287" fill="#ffffff" fontSize="9.5" fontWeight="800">LỐI HỒI CHUỒNG 1 CHIỀU</text>

                    {/* Hố nhúng móng CuSO4 trung tính kỹ thuật */}
                    <rect x="525" y="348" width="135" height="42" rx="4" fill="#181818" stroke="#4a4a4a" strokeWidth="1.2" />
                    <line x1="530" y1="369" x2="655" y2="369" stroke="#2c2c2c" strokeWidth="1" strokeDasharray="4 2" />
                    <text x="592" y="373" textAnchor="middle" fill="#d4d4d4" fontSize="9" fontWeight="800">HỐ NHÚNG MÓNG CuSO4</text>
                    <line x1="465" y1="415" x2="645" y2="415" stroke="rgba(255,255,255,0.15)" strokeWidth="1.2" strokeDasharray="4 4" />
                    <text x="555" y="430" textAnchor="middle" fill="#888888" fontSize="8" fontFamily="monospace">CỬA 1 CHIỀU VỀ CHUỒNG</text>

                    {/* KHU 3: CỔNG TÁCH ĐÀN 3 NGẢ TỰ ĐỘNG (PNEUMATIC DRAFTING GATE) */}
                    <rect x="695" y="35" width="270" height="215" rx="6" fill="#141414" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
                    
                    <rect x="705" y="45" width="155" height="18" rx="4" fill="#222222" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
                    <text x="715" y="57" fill="#ffffff" fontSize="9.5" fontWeight="800">CỔNG TÁCH ĐÀN 3 NGẢ</text>

                    {/* Khung quét RFID và 3 luồng ngả rẽ khí nén */}
                    <g transform="translate(715, 95)">
                      <rect width="230" height="135" rx="4" fill="#191919" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
                      
                      {/* Ngả A */}
                      <path d="M 20 30 L 90 30 L 210 18" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" strokeDasharray="4 3" fill="none" />
                      <text x="135" y="14" fill="#a3a3a3" fontSize="8.5" fontWeight="700">Ngả 1: Về chuồng nuôi</text>
                      
                      {/* Ngả B */}
                      <path d="M 20 65 L 90 65 L 210 65" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" strokeDasharray="4 3" fill="none" />
                      <text x="135" y="60" fill="#a3a3a3" fontSize="8.5" fontWeight="700">Ngả 2: Tách sang Bệnh Xá</text>
                      
                      {/* Ngả C */}
                      <path d="M 20 100 L 90 100 L 210 112" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" strokeDasharray="4 3" fill="none" />
                      <text x="135" y="108" fill="#a3a3a3" fontSize="8.5" fontWeight="700">Ngả 3: Phối giống</text>

                      {/* Cụm van pít-tông khí nén xoay */}
                      <circle cx="90" cy="65" r="7" fill="#2a2a2a" stroke="#ffffff" strokeWidth="1" />
                      <line x1="86" y1="65" x2="94" y2="65" stroke="#ffffff" strokeWidth="1.5" />
                    </g>

                    {/* KHU 4: BỆNH XÁ & BÀN ÉP GỌT MÓNG */}
                    <rect x="695" y="265" width="270" height="220" rx="6" fill="#121212" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
                    
                    <rect x="705" y="275" width="155" height="18" rx="4" fill="#222222" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
                    <text x="715" y="287" fill="#ffffff" fontSize="9.5" fontWeight="800">BỆNH XÁ & GỌT MÓNG</text>

                    {/* Bàn ép thủy lực khám gọt móng */}
                    <g transform="translate(720, 325)">
                      <rect width="95" height="115" rx="5" fill="#1a1a1a" stroke="#555555" strokeWidth="1.2" />
                      <line x1="12" y1="40" x2="83" y2="40" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
                      <line x1="12" y1="75" x2="83" y2="75" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
                      <circle cx="47.5" cy="58" r="11" fill="#2c2c2c" stroke="#ffffff" strokeWidth="1" />
                      <text x="47.5" y="98" textAnchor="middle" fill="#cccccc" fontSize="8" fontWeight="700">BÀN ÉP MÓNG</text>
                    </g>

                    {/* Ô cách ly hồi phục */}
                    <rect x="830" y="325" width="120" height="115" rx="5" fill="#181818" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
                    <text x="890" y="380" textAnchor="middle" fill="#d4d4d4" fontSize="9" fontWeight="700">Ô THEO DÕI</text>
                    <text x="890" y="395" textAnchor="middle" fill="#777777" fontSize="8">Chăm sóc sau gọt</text>
                  </g>
                )}

                {/* ==================================================== */}
                {/* FOV CONE / FRUSTUM LAYER (HIỂN THỊ KHI RÊ CHUỘT)     */}
                {/* ==================================================== */}
                {hoveredCam && (
                  <g pointerEvents="none" className="transition-all duration-150">
                    {/* Glowing Cone */}
                    <path
                      d={getFovConePath(hoveredCam)}
                      fill="url(#fovGlow)"
                      stroke="rgba(255,255,255,0.4)"
                      strokeWidth="1.5"
                      strokeDasharray="4 2"
                    />

                    {/* Direction Arrow from camera center */}
                    {(() => {
                      const rad = (hoveredCam.pos2d.dirAngle * Math.PI) / 180;
                      const len = 75;
                      const tx = hoveredCam.pos2d.x + len * Math.cos(rad);
                      const ty = hoveredCam.pos2d.y + len * Math.sin(rad);
                      return (
                        <line
                          x1={hoveredCam.pos2d.x}
                          y1={hoveredCam.pos2d.y}
                          x2={tx}
                          y2={ty}
                          stroke="#ffffff"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                      );
                    })()}
                  </g>
                )}

                {/* ==================================================== */}
                {/* CAMERA CCTV NODES LAYER (HÌNH CAM THỰC TẾ + GÓC XOAY)*/}
                {/* ==================================================== */}
                {activeCameras.map((cam) => {
                  const isHovered = hoveredCam?.id === cam.id;
                  return (
                    <g
                      key={cam.id}
                      transform={`translate(${cam.pos2d.x}, ${cam.pos2d.y})`}
                      onMouseEnter={() => setHoveredCam(cam)}
                      onMouseLeave={() => setHoveredCam(null)}
                      onClick={() => setSelectedCam(cam)}
                      className="cursor-pointer group"
                    >
                      {/* Vùng cảm ứng chuột mở rộng (Generous hover hit target) */}
                      <circle r="28" fill="transparent" />

                      {/* Pulse ring on hover */}
                      {isHovered && (
                        <circle
                          r="30"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="1.5"
                          className="animate-ping"
                          opacity="0.4"
                        />
                      )}

                      {/* 1. Chân đế gắn cột thép / xà gồ chuồng (Mounting base post with rivets) */}
                      <circle
                        r="7.5"
                        fill="#1a1a1a"
                        stroke="#525252"
                        strokeWidth="1.5"
                      />
                      <circle cx="-3.5" cy="-3.5" r="0.9" fill="#888888" />
                      <circle cx="3.5" cy="-3.5" r="0.9" fill="#888888" />
                      <circle cx="0" cy="4.5" r="0.9" fill="#888888" />
                      {/* Khớp xoay cầu nối */}
                      <circle
                        r="3.2"
                        fill="#2c2c2c"
                        stroke="#999999"
                        strokeWidth="1"
                      />

                      {/* 2. Cụm thân camera an ninh công nghiệp (Rotated by dirAngle) */}
                      <g transform={`rotate(${cam.pos2d.dirAngle})`}>
                        {/* Tay đòn khớp xoay (Articulating arm) */}
                        <path
                          d="M 0 0 L 10 0"
                          stroke="#555555"
                          strokeWidth="4"
                          strokeLinecap="round"
                        />
                        {/* Núm xiết ốc điều chỉnh góc */}
                        <rect
                          x="7"
                          y="-3.5"
                          width="3"
                          height="7"
                          rx="1"
                          fill="#888888"
                        />

                        {/* Nắp đuôi cáp tín hiệu chống nước (Waterproof rear cable boot) */}
                        <path
                          d="M 10 -3 L 13 -4 L 13 4 L 10 3 Z"
                          fill="#222222"
                          stroke="#444444"
                          strokeWidth="0.8"
                        />

                        {/* Thân camera hình trụ bo viền kỹ thuật (Bullet casing) */}
                        <rect
                          x="13"
                          y="-8"
                          width="24"
                          height="16"
                          rx="3"
                          fill={isHovered ? "#2b2b2b" : "#171717"}
                          stroke={isHovered ? "#ffffff" : "#6e6e6e"}
                          strokeWidth="1.4"
                          filter="drop-shadow(0 4px 8px rgba(0,0,0,0.9))"
                        />

                        {/* Mái che nắng mưa công nghiệp nhô dài (Weather hood overhang) */}
                        <path
                          d="M 11 -9.5 L 42 -9.5 L 39 -5.5 L 11 -5.5 Z"
                          fill={isHovered ? "#383838" : "#242424"}
                          stroke={isHovered ? "#ffffff" : "#777777"}
                          strokeWidth="1"
                        />
                        <line x1="16" y1="-7.5" x2="33" y2="-7.5" stroke="#111111" strokeWidth="1" />

                        {/* Vành mặt kính ống kính phía trước (Front lens bezel) */}
                        <rect
                          x="36"
                          y="-7"
                          width="4"
                          height="14"
                          rx="1.5"
                          fill="#0a0a0a"
                          stroke={isHovered ? "#ffffff" : "#555555"}
                          strokeWidth="1"
                        />

                        {/* Mặt kính lõm màu đen tuyền */}
                        <rect
                          x="38.5"
                          y="-6"
                          width="2"
                          height="12"
                          rx="1"
                          fill="#050505"
                        />

                        {/* Thấu kính quang học trung tính chống lóa (Optic lens) */}
                        <circle
                          cx="39.5"
                          cy="0"
                          r="3"
                          fill="#080808"
                          stroke="#333333"
                          strokeWidth="0.8"
                        />
                        <circle
                          cx="39.5"
                          cy="0"
                          r="1.8"
                          fill="#141414"
                        />
                        {/* Vệt sáng cong phản quang trắng trên kính (Không ánh xanh) */}
                        <path
                          d="M 39 -1.8 A 2 2 0 0 1 40.8 0"
                          stroke="#ffffff"
                          strokeWidth="0.8"
                          strokeLinecap="round"
                          fill="none"
                          opacity="0.85"
                        />

                        {/* Đèn LED hồng ngoại nhìn đêm xung quanh mắt cam */}
                        <circle cx="38" cy="-4.5" r="0.7" fill="#ef4444" opacity="0.9" />
                        <circle cx="38" cy="4.5" r="0.7" fill="#ef4444" opacity="0.9" />
                        <circle cx="38" cy="-2.5" r="0.6" fill="#888888" />
                        <circle cx="38" cy="2.5" r="0.6" fill="#888888" />

                        {/* Đèn LED báo trạng thái trực tuyến trên thân cam */}
                        <circle
                          cx="16"
                          cy="6"
                          r="1.3"
                          fill="#10b981"
                        />
                      </g>

                      {/* 3. Tag nhãn Camera gọn gàng, KHÔNG XOAY, KHÔNG CHE CHỮ KHU VỰC */}
                      <g transform="translate(0, -22)">
                        <rect
                          x="-24"
                          y="-9"
                          width="48"
                          height="18"
                          rx="9"
                          fill={isHovered ? "#282828" : "#141414"}
                          stroke={isHovered ? "#ffffff" : "rgba(255,255,255,0.25)"}
                          strokeWidth="1.2"
                          filter="drop-shadow(0 4px 8px rgba(0,0,0,0.9))"
                        />
                        <circle
                          cx="-15"
                          cy="0"
                          r="2.5"
                          fill="#10b981"
                          className={isHovered ? "animate-pulse" : ""}
                        />
                        <text
                          x="3"
                          y="3.5"
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="9.5"
                          fontWeight="800"
                          fontFamily="monospace"
                          letterSpacing="0.5px"
                        >
                          {cam.code}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Bottom Quick Camera Selector Bar */}
            <div className="p-2.5 bg-[#0e0e0e] border-t border-white/[0.08] flex items-center justify-between gap-2 overflow-x-auto shrink-0">
              <span className="text-xs font-mono text-neutral-400 pl-2 shrink-0">
                CHỌN NHANH CAMERA:
              </span>
              <div className="flex items-center gap-2">
                {activeCameras.map((cam) => (
                  <button
                    key={cam.id}
                    onClick={() => setSelectedCam(cam)}
                    onMouseEnter={() => setHoveredCam(cam)}
                    onMouseLeave={() => setHoveredCam(null)}
                    className="px-3 py-1.5 rounded-xl bg-[#181818] hover:bg-[#242424] text-white text-xs font-mono font-bold shadow-[0_2px_8px_rgba(0,0,0,0.5)] hover:shadow-[0_6px_16px_rgba(0,0,0,0.7)] hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer border-0 flex items-center gap-1.5 shrink-0"
                  >
                    <span>{cam.code}:</span>
                    <span className="text-neutral-300 font-sans font-normal truncate max-w-[130px]">{cam.name}</span>
                  </button>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* ========================================================== */}
        {/* VIEW B: CHẾ ĐỘ XEM CAMERA TRỰC TIẾP + BẢNG DỌC NHỎ BÊN PHẢI */}
        {/* ========================================================== */}
        {selectedCam && (
          <div className="flex-1 flex flex-col lg:flex-row h-full gap-3 overflow-hidden">
            
            {/* CỘT TRÁI (LỚN): MÀN HÌNH VIDEO CAMERA TRỰC TIẾP */}
            <div className="flex-1 flex flex-col bg-[#101010] rounded-2xl border border-white/[0.08] overflow-hidden shadow-2xl relative min-w-0">
              
              {/* Top video control bar */}
              <div className="px-4 py-2 bg-[#141414] border-b border-white/[0.08] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setSelectedCam(null)}
                    className="px-3 py-1.5 rounded-xl bg-[#181818] hover:bg-[#242424] text-white text-xs font-mono font-bold flex items-center gap-1.5 shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_6px_16px_rgba(0,0,0,0.85)] hover:-translate-y-0.5 transition-all cursor-pointer border-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>VỀ SƠ ĐỒ 2D</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span className="text-xs sm:text-sm font-bold text-white uppercase">
                      {selectedCam.code}: {selectedCam.name}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsMuted(!isMuted)}
                    className="p-2 rounded-xl bg-[#181818] hover:bg-[#242424] text-neutral-300 hover:text-white transition-all cursor-pointer border-0 shadow-sm"
                    title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                  >
                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>

                  <div className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold bg-white/10 text-white">
                    1080P · RTSP H.264
                  </div>
                </div>
              </div>

              {/* Video Player */}
              <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden min-h-[300px]">
                <video
                  key={selectedCam.streamUrl}
                  src={selectedCam.streamUrl}
                  autoPlay
                  loop
                  muted={isMuted}
                  playsInline
                  className="w-full h-full object-cover"
                />

                {/* Floating On-Screen Camera Overlay */}
                <div className="absolute top-3 left-3 px-3 py-1.5 rounded-xl bg-black/80 backdrop-blur border border-white/10 text-xs font-mono text-white flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>TRỰC TIẾP · {selectedCam.zone}</span>
                </div>
              </div>

              {/* Camera Switcher Pills Under Video */}
              <div className="p-2 bg-[#0e0e0e] border-t border-white/[0.08] flex items-center justify-between gap-1.5 overflow-x-auto shrink-0">
                <span className="text-[11px] font-mono text-neutral-400 pl-2 shrink-0">
                  CHUYỂN CAM:
                </span>
                <div className="flex items-center gap-1.5">
                  {activeCameras.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setSelectedCam(c)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer border-0 shrink-0 ${
                        selectedCam.id === c.id
                          ? 'bg-[#2c2c2c] text-white shadow-[0_4px_12px_rgba(0,0,0,0.85)]'
                          : 'bg-[#181818] hover:bg-[#242424] text-neutral-300 hover:text-white shadow-[0_2px_6px_rgba(0,0,0,0.5)] hover:-translate-y-0.5'
                      }`}
                    >
                      {c.code}
                    </button>
                  ))}
                </div>
              </div>

            </div>

            {/* ======================================================== */}
            {/* CỘT PHẢI: BẢNG DỌC NHỎ BÊN PHẢI (THÔNG SỐ SỐ LƯỢNG & SỨC KHỎE) */}
            {/* ======================================================== */}
            <aside className="w-full lg:w-80 xl:w-88 flex flex-col bg-[#101010] rounded-2xl border border-white/[0.08] overflow-y-auto p-3.5 space-y-3.5 shadow-2xl shrink-0 select-none">
              
              {/* Header của bảng dọc */}
              <div className="pb-2.5 border-b border-white/[0.08] flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-mono font-bold text-neutral-400 uppercase tracking-wider">
                    BẢNG THÔNG SỐ KHU VỰC
                  </div>
                  <div className="text-xs font-bold text-white mt-0.5">
                    {selectedCam.code} · {selectedCam.zone}
                  </div>
                </div>

                <button
                  onClick={() => setSelectedCam(null)}
                  className="px-2.5 py-1 rounded-xl bg-[#181818] hover:bg-[#242424] text-white text-[11px] font-mono transition-all cursor-pointer border-0 shadow-sm"
                >
                  ĐÓNG
                </button>
              </div>

              {/* Chức năng tối ưu chuyên biệt của camera */}
              <div className="p-3 rounded-xl bg-[#141414] border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-[#181818] to-[#121212] space-y-1.5 shadow-inner">
                <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  <span>CHỨC NĂNG TỐI ƯU CỦA CAMERA:</span>
                </div>
                <p className="font-bold text-white text-xs sm:text-[13px] leading-relaxed pl-3 border-l-2 border-amber-400/70">
                  {selectedCam.functionDesc}
                </p>
              </div>

              {/* 1. KHỐI THÔNG SỐ SỐ LƯỢNG BÒ */}
              <div className="p-3 rounded-xl bg-[#161616] space-y-2">
                <div className="text-[11px] font-mono font-bold text-neutral-300 uppercase tracking-wider flex items-center justify-between">
                  <span>1. SỐ LƯỢNG BÒ</span>
                  <span className="text-xs font-bold text-white font-mono bg-white/10 px-2 py-0.5 rounded">
                    {selectedCam.cowCount.total} Con
                  </span>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between py-1 border-b border-white/5">
                    <span className="text-neutral-400">Chi tiết phân bổ:</span>
                    <strong className="text-white text-right">{selectedCam.cowCount.subDetail}</strong>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span className="text-neutral-400">Mật độ khu vực:</span>
                    <span className="font-mono text-neutral-200">{selectedCam.cowCount.density}</span>
                  </div>
                </div>
              </div>

              {/* 2. KHỐI CHỈ SỐ SỨC KHỎE BÒ */}
              <div className="p-3 rounded-xl bg-[#161616] space-y-2">
                <div className="text-[11px] font-mono font-bold text-neutral-300 uppercase tracking-wider flex items-center justify-between">
                  <span>2. CHỈ SỐ SỨC KHỎE</span>
                  {selectedCam.healthMetrics.isLocomotionAlert ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300">
                      CẢNH BÁO
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300">
                      ỔN ĐỊNH
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between py-1 border-b border-white/5">
                    <span className="text-neutral-400">Đánh giá chung:</span>
                    <strong className="text-white">{selectedCam.healthMetrics.statusRate}</strong>
                  </div>

                  <div className="flex items-center justify-between py-1 border-b border-white/5">
                    <span className="text-neutral-400">Điểm dáng đi / Què:</span>
                    <strong className="text-white font-mono">
                      {selectedCam.healthMetrics.locomotionScore}
                    </strong>
                  </div>

                  <div className="flex items-center justify-between py-1 border-b border-white/5">
                    <span className="text-neutral-400">Thân nhiệt trung bình:</span>
                    <span className="font-mono text-neutral-200">{selectedCam.healthMetrics.tempAvg}</span>
                  </div>

                  <div className="flex items-center justify-between py-1">
                    <span className="text-neutral-400">Tần số nhai lại:</span>
                    <span className="font-mono text-neutral-200">{selectedCam.healthMetrics.rumination}</span>
                  </div>
                </div>
              </div>

              {/* 3. KHỐI THÔNG SỐ CHUYÊN BIỆT THEO CHỨC NĂNG KHU VỰC */}
              <div className="p-3 rounded-xl bg-[#161616] space-y-2">
                <div className="text-[11px] font-mono font-bold text-neutral-300 uppercase tracking-wider">
                  3. CHUYÊN BIỆT KHU VỰC
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between py-1 border-b border-white/5">
                    <span className="text-neutral-400">{selectedCam.specificFeature.label1}:</span>
                    <strong className="text-white font-mono">{selectedCam.specificFeature.val1}</strong>
                  </div>

                  <div className="flex items-center justify-between py-1 border-b border-white/5">
                    <span className="text-neutral-400">{selectedCam.specificFeature.label2}:</span>
                    <strong className="text-neutral-200 font-mono">{selectedCam.specificFeature.val2}</strong>
                  </div>

                  <div className="flex items-center justify-between py-1">
                    <span className="text-neutral-400">{selectedCam.specificFeature.label3}:</span>
                    <span className="text-white font-medium">{selectedCam.specificFeature.val3}</span>
                  </div>
                </div>
              </div>

              {/* Nút hành động nhanh */}
              <div className="pt-1">
                <button
                  onClick={() => setSelectedCam(null)}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#181818] hover:bg-[#242424] text-white text-xs font-bold transition-all shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.85)] hover:-translate-y-0.5 active:translate-y-0 cursor-pointer border-0"
                >
                  QUAY LẠI SƠ ĐỒ BỐ CỤC 2D
                </button>
              </div>

            </aside>

          </div>
        )}

      </div>

    </div>
  );
}
