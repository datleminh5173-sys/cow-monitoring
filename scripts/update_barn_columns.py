# -*- coding: utf-8 -*-
import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('web/src/components/BarnOverview.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace the Cột 3 SVG overlay with clean, sharp native SVG elements (no huge foreignObject)
old_svg_marker = '<svg\n                  className="absolute inset-0 w-full h-full pointer-events-none z-10"'
if old_svg_marker not in content:
    old_svg_marker = '<svg className="absolute inset-0 w-full h-full pointer-events-none z-10"'
    if old_svg_marker not in content:
        # Search by prefix
        idx = content.find('className="absolute inset-0 w-full h-full pointer-events-none z-10"')
        print("Found svg at:", idx)

# Let's inspect around Cột 3 in BarnOverview.tsx
c3_start = content.find('{/* CỘT 3: DƯỚI PHẢI')
c3_end = content.find('{/* 3D Walkthrough & Real Barn Video Modal */}')

print(f"Cột 3 block is from {c3_start} to {c3_end} (length: {c3_end - c3_start})")

new_c3 = '''{/* CỘT 3: DƯỚI PHẢI - CHÍNH CAMERA ĐÃ QUA XỬ LÝ AI FULL TÍNH NĂNG & THÔNG SỐ LIVE */}
          <div className={`col-span-12 lg:col-span-4 h-[460px] ${isLight ? "bg-white border-slate-200" : "bg-[#111215] border-[#24252a]"} rounded-xl border shadow-lg flex flex-col overflow-hidden`}>
            {/* Header Cột Phải */}
            <div className={`px-3 py-2 border-b flex items-center justify-between shrink-0 shadow-xs ${
              isLight ? "bg-slate-50 border-slate-200 text-slate-900" : "border-[#24252a] bg-[#141519] text-white"
            }`}>
              <div className="flex items-center gap-2 min-w-0">
                <span className={`w-2 h-2 rounded-full shrink-0 ${isCamAiActive ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
                <span className={`text-xs font-bold font-mono uppercase truncate ${isLight ? "text-slate-900" : "text-white"}`}>
                  {selectedCam.code} · THỊ GIÁC AI
                </span>
                <span className={`text-[9.5px] font-mono px-1.5 py-0.2 rounded border font-bold ${
                  isCamAiActive
                    ? (isLight ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40')
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                }`}>
                  {isCamAiActive ? 'DETECT 18 KHỚP' : 'AI TẮT'}
                </span>
              </div>

              {/* Action Buttons: BẬT/TẮT AI + THÔNG SỐ TOOL LIVE + CÀI ĐẶT */}
              <div className="flex items-center gap-1.5 shrink-0">
                {/* 1. Nút Bật/Tắt AI cho camera này */}
                <button
                  onClick={() => toggleCamAi(selectedCam.id)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 border transition-all cursor-pointer ${
                    isCamAiActive
                      ? (isLight ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-xs' : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/40 shadow-xs')
                      : (isLight ? 'bg-rose-100 hover:bg-rose-200 text-rose-800 border-rose-300' : 'bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border-rose-500/40')
                  }`}
                  title={isCamAiActive ? `Nhấn để tắt phân tích AI cho ${selectedCam.code}` : `Nhấn để bật lại AI cho ${selectedCam.code}`}
                >
                  <Power className={`w-3 h-3 ${isCamAiActive ? (isLight ? 'text-white' : 'text-emerald-400') : 'text-rose-400'}`} />
                  <span className="hidden sm:inline">{isCamAiActive ? 'AI BẬT' : 'AI TẮT'}</span>
                </button>

                {/* 2. Nút Mở Bảng Thông Số AI Giống Tool Live */}
                <button
                  onClick={() => setShowLiveToolPanel(!showLiveToolPanel)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 border transition-all cursor-pointer ${
                    showLiveToolPanel
                      ? (isLight ? 'bg-slate-900 text-white border-slate-900 shadow-xs' : 'bg-white text-black border-white font-extrabold shadow-sm')
                      : (isLight ? 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300' : 'bg-[#1e1e24] hover:bg-[#282830] text-neutral-300 border-[#32333a]')
                  }`}
                  title="Tùy chỉnh thông số AI trực tiếp (Conf, IoU, Layers, FPS... giống Tool Live)"
                >
                  <Sliders className="w-3 h-3 text-emerald-400" />
                  <span className="hidden sm:inline">THÔNG SỐ AI</span>
                </button>

                {/* 3. Nút Cài đặt Modal chuyên sâu */}
                <button
                  onClick={() => setShowAiSettingsModal(true)}
                  className={`p-1 rounded cursor-pointer transition-colors ${
                    isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300" : "bg-[#1e1e24] hover:bg-[#282830] text-neutral-300 hover:text-white"
                  }`}
                  title="Cài đặt mô hình AI chuyên sâu & GPU"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Khung Video AI Toàn Cảnh (Chính Camera đó đã qua AI) */}
            <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden min-h-[220px]">
              <video
                ref={aiVideoRef}
                key={selectedCam.id + selectedCam.streamUrl}
                src={selectedCam.streamUrl}
                autoPlay
                loop
                muted
                playsInline
                onTimeUpdate={(e) => setAiVideoTime(e.currentTarget.currentTime)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transformOrigin: `${focal.x}% ${focal.y}%`,
                  transform: `scale(${aiZoomLevel})`,
                  transition: 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), transform-origin 0.25s ease-out',
                  willChange: 'transform, transform-origin'
                }}
              />

              {/* LỚP PHỦ AI SVG ĐẦY ĐỦ: Bounding Box + Khung Xương 18 Khớp + Sức Khỏe */}
              {isCamAiActive ? (
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none z-10"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  {/* Vùng Máng Ăn TMR (khi layerMask bật) */}
                  {aiConfig.layerMask && (
                    <polygon
                      points="0,78 100,78 100,100 0,100"
                      fill="rgba(16, 185, 129, 0.08)"
                      stroke="rgba(16, 185, 129, 0.35)"
                      strokeDasharray="2,2"
                      strokeWidth="0.4"
                    />
                  )}

                  {/* Vòng lặp vẽ AI cho từng con bò trong tầm quét của camera */}
                  {cowsInCam.map((cow, cIdx) => {
                    const isSelected = activeCow?.id === cow.id;
                    const { x, y, w, h } = cow.boxCoords;
                    const skel = computeCowSkeleton(cow);
                    const codeNum = cow.codeIndex || (cIdx + 1);

                    const boxColor = cow.severity === 'critical'
                      ? '#f43f5e'
                      : cow.severity === 'warning'
                      ? '#f59e0b'
                      : '#10b981';

                    const boxBg = isSelected
                      ? (cow.severity === 'critical' ? 'rgba(244,63,94,0.14)' : 'rgba(16,185,129,0.10)')
                      : 'rgba(0,0,0,0.12)';

                    return (
                      <g key={cow.id} className="transition-all duration-200">
                        {/* 1. LỚP KHUNG XƯƠNG 18 KHỚP (POSE SKELETON) */}
                        {aiConfig.layerSkeleton && (
                          <g opacity={isSelected ? 1.0 : 0.85}>
                            {/* Các đoạn xương nối 18 khớp */}
                            {skel.bones.map(([idxA, idxB], bIdx) => {
                              const pA = skel.keypoints[idxA];
                              const pB = skel.keypoints[idxB];
                              const isBoneAlert = pA.isAlert || pB.isAlert;

                              return (
                                <line
                                  key={`bone-${cow.id}-${bIdx}`}
                                  x1={`${pA.x}%`}
                                  y1={`${pA.y}%`}
                                  x2={`${pB.x}%`}
                                  y2={`${pB.y}%`}
                                  stroke={isBoneAlert ? '#f43f5e' : (isSelected ? '#34d399' : '#10b981')}
                                  strokeWidth={isBoneAlert ? '0.75' : (isSelected ? '0.55' : '0.4')}
                                  strokeLinecap="round"
                                />
                              );
                            })}

                            {/* 18 Khớp xương tròn */}
                            {skel.keypoints.map((kp) => (
                              <g key={`kp-${cow.id}-${kp.id}`}>
                                {kp.isAlert ? (
                                  <>
                                    <circle
                                      cx={`${kp.x}%`}
                                      cy={`${kp.y}%`}
                                      r="1.4"
                                      fill="#f43f5e"
                                      opacity="0.95"
                                    />
                                    <circle
                                      cx={`${kp.x}%`}
                                      cy={`${kp.y}%`}
                                      r="2.5"
                                      fill="none"
                                      stroke="#f43f5e"
                                      strokeWidth="0.35"
                                      strokeDasharray="0.8,0.8"
                                    />
                                  </>
                                ) : (
                                  <circle
                                    cx={`${kp.x}%`}
                                    cy={`${kp.y}%`}
                                    r={isSelected ? '0.65' : '0.45'}
                                    fill="#10b981"
                                    stroke="#ffffff"
                                    strokeWidth="0.18"
                                  />
                                )}
                              </g>
                            ))}

                            {/* Callout cảnh báo gù lưng trên con bò què */}
                            {skel.keypoints[5].isAlert && isSelected && (
                              <g>
                                <rect
                                  x={`${skel.keypoints[5].x - 6}%`}
                                  y={`${skel.keypoints[5].y - 5.5}%`}
                                  width="14%"
                                  height="3.8%"
                                  rx="0.6"
                                  fill="rgba(244,63,94,0.92)"
                                />
                                <text
                                  x={`${skel.keypoints[5].x + 1}%`}
                                  y={`${skel.keypoints[5].y - 2.8}%`}
                                  textAnchor="middle"
                                  fill="#ffffff"
                                  fontSize="2.1"
                                  fontFamily="ui-monospace, monospace"
                                  fontWeight="bold"
                                >
                                  GÙ LƯNG 152°
                                </text>
                              </g>
                            )}

                            {/* Callout cảnh báo móng chân đau */}
                            {skel.keypoints[17].isAlert && isSelected && (
                              <g>
                                <rect
                                  x={`${skel.keypoints[17].x - 8}%`}
                                  y={`${skel.keypoints[17].y - 5.5}%`}
                                  width="18%"
                                  height="3.8%"
                                  rx="0.6"
                                  fill="rgba(239,68,68,0.95)"
                                />
                                <text
                                  x={`${skel.keypoints[17].x + 1}%`}
                                  y={`${skel.keypoints[17].y - 2.8}%`}
                                  textAnchor="middle"
                                  fill="#ffffff"
                                  fontSize="2.0"
                                  fontFamily="ui-monospace, monospace"
                                  fontWeight="bold"
                                >
                                  TỔN THƯƠNG MÓNG
                                </text>
                              </g>
                            )}
                          </g>
                        )}

                        {/* 2. LỚP BOUNDING BOX NHẬN DIỆN */}
                        {aiConfig.layerBox && (
                          <>
                            {/* Khung viền BBox */}
                            <rect
                              x={`${x}%`}
                              y={`${y}%`}
                              width={`${w}%`}
                              height={`${h}%`}
                              fill={boxBg}
                              stroke={boxColor}
                              strokeWidth={isSelected ? '0.75' : '0.45'}
                              rx="0.8"
                            />

                            {/* 4 Góc CAD Brackets nếu con bò đang được chọn */}
                            {isSelected && (
                              <g stroke={boxColor} strokeWidth="0.9" fill="none">
                                <path d={`M ${x + 1.5} ${y} L ${x} ${y} L ${x} ${y + 2.5}`} />
                                <path d={`M ${x + w - 1.5} ${y} L ${x + w} ${y} L ${x + w} ${y + 2.5}`} />
                                <path d={`M ${x} ${y + h - 2.5} L ${x} ${y + h} L ${x + 1.5} ${y + h}`} />
                                <path d={`M ${x + w} ${y + h - 2.5} L ${x + w} ${y + h} L ${x + w - 1.5} ${y + h}`} />
                              </g>
                            )}

                            {/* Header Tag trên đầu con bò (dùng native SVG để không vỡ font) */}
                            {aiConfig.layerHealth && (
                              <g>
                                <rect
                                  x={`${x}%`}
                                  y={`${Math.max(1, y - 4.5)}%`}
                                  width={`${Math.max(w * 0.95, 18)}%`}
                                  height="4.2%"
                                  rx="0.8"
                                  fill={boxColor}
                                  opacity="0.95"
                                />
                                <text
                                  x={`${x + 1}%`}
                                  y={`${Math.max(1, y - 4.5) + 3.0}%`}
                                  fill="#ffffff"
                                  fontSize="2.3"
                                  fontFamily="ui-monospace, monospace"
                                  fontWeight="bold"
                                >
                                  {`MÃ 0${codeNum} #${cow.id} · ${cow.severity === 'critical' ? 'BỆNH' : cow.severity === 'warning' ? 'NGHI' : 'ỔN'}`}
                                </text>

                                {/* Tag thông số sức khỏe phụ nếu con bò đang chọn */}
                                {isSelected && (
                                  <g>
                                    <rect
                                      x={`${x}%`}
                                      y={`${y + 0.8}%`}
                                      width={`${Math.max(w * 0.85, 17)}%`}
                                      height="3.8%"
                                      rx="0.6"
                                      fill="rgba(0,0,0,0.85)"
                                      stroke={boxColor}
                                      strokeWidth="0.25"
                                    />
                                    <text
                                      x={`${x + 1}%`}
                                      y={`${y + 3.4}%`}
                                      fill="#6ee7b7"
                                      fontSize="2.0"
                                      fontFamily="ui-monospace, monospace"
                                      fontWeight="bold"
                                    >
                                      {`Sprecher ${cow.locomotionScore} · ${cow.bodyTemp}°C`}
                                    </text>
                                  </g>
                                )}
                              </g>
                            )}
                          </>
                        )}
                      </g>
                    );
                  })}
                </svg>
              ) : (
                /* MÀN HÌNH AI ĐÃ TẮT */
                <div className="absolute inset-0 z-20 bg-black/75 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-center">
                  <div className="w-12 h-12 rounded-xl bg-neutral-800/80 border border-neutral-700 flex items-center justify-center mb-2.5">
                    <Power className="w-5 h-5 text-neutral-400" />
                  </div>
                  <span className="text-neutral-200 font-mono font-bold text-xs uppercase tracking-wider mb-1">
                    AI ĐÃ TẮT CHO {selectedCam.code}
                  </span>
                  <span className="text-neutral-400 text-[11px] max-w-xs font-sans mb-3">
                    Hệ thống đang chạy chế độ giám sát thường, chưa bật nhận diện khung xương & chẩn đoán.
                  </span>
                  <button
                    onClick={() => toggleCamAi(selectedCam.id)}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>BẬT LẠI AI NGAY</span>
                  </button>
                </div>
              )}

              {/* Vùng click trực tiếp trên màn hình video để chọn con bò */}
              {isCamAiActive && cowsInCam.map((cow) => (
                <div
                  key={`click-ai-${cow.id}`}
                  onClick={() => handleSelectCow(cow)}
                  style={{
                    left: `${cow.boxCoords.x}%`,
                    top: `${cow.boxCoords.y}%`,
                    width: `${cow.boxCoords.w}%`,
                    height: `${cow.boxCoords.h}%`,
                  }}
                  className="absolute cursor-pointer z-10 hover:ring-1 hover:ring-emerald-400/60 rounded"
                  title={`Click để tiêu điểm Bò #${cow.id} (${cow.conditionTitle})`}
                />
              ))}

              {/* Top HUD Controls: Trạng thái & Quick Zoom */}
              <div className="absolute top-2 left-2 right-2 flex items-center justify-between z-10 pointer-events-auto">
                <div className={`px-2 py-0.5 rounded backdrop-blur border text-[10px] font-mono flex items-center gap-1.5 shadow-sm ${
                  isLight ? "bg-white/95 border-emerald-400 text-emerald-800 font-semibold" : "bg-black/80 border-emerald-500/30 text-emerald-300"
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${isCamAiActive ? 'bg-emerald-400 animate-ping' : 'bg-rose-400'}`} />
                  <span className="font-bold">{isCamAiActive ? 'AI DETECT 18 KHỚP' : 'AI STANDBY'}</span>
                  <span className={isLight ? "text-slate-400" : "text-neutral-500"}>|</span>
                  <span className={isLight ? "text-slate-900 font-bold" : "text-white font-bold"}>
                    {aiConfig.mode === 'all_in_one' ? '4-IN-1' : aiConfig.mode.toUpperCase()}
                  </span>
                  <span className={isLight ? "text-slate-400" : "text-neutral-500"}>|</span>
                  <span>CONF {(aiConfig.conf * 100).toFixed(0)}%</span>
                </div>

                <div className={`flex items-center gap-1 backdrop-blur p-0.5 rounded border ${
                  isLight ? "bg-white/95 border-slate-300 shadow-xs" : "bg-black/80 border-white/10"
                }`}>
                  <button
                    onClick={() => setAiZoomLevel(1.0)}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold transition-all cursor-pointer ${
                      aiZoomLevel === 1.0
                        ? (isLight ? 'bg-emerald-600 text-white font-bold shadow-xs' : 'bg-[#45454a] text-white font-bold border border-[#71717a] shadow-sm')
                        : (isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'text-neutral-400 hover:text-white')
                    }`}
                    title="Toàn cảnh camera 1.0x (Xem tất cả bò)"
                  >
                    1.0x TOÀN CẢNH
                  </button>
                  <button
                    onClick={() => setAiZoomLevel(activeCow?.zoomScale || 3.8)}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold transition-all cursor-pointer ${
                      aiZoomLevel > 1.0
                        ? (isLight ? 'bg-emerald-600 text-white font-bold shadow-xs' : 'bg-[#45454a] text-white font-bold border border-[#71717a] shadow-sm')
                        : (isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'text-neutral-400 hover:text-white')
                    }`}
                    title="Phóng to bám theo Bounding Box cá thể bò đang chọn"
                  >
                    ZOOM BÒ
                  </button>
                  <button
                    onClick={() => {
                      if (!aiVideoRef.current) return;
                      if (isAiVideoPlaying) {
                        aiVideoRef.current.pause();
                        mainCamVideoRef.current?.pause();
                        setIsAiVideoPlaying(false);
                      } else {
                        aiVideoRef.current.play().catch(() => {});
                        mainCamVideoRef.current?.play().catch(() => {});
                        setIsAiVideoPlaying(true);
                      }
                    }}
                    className={`p-1 rounded cursor-pointer ${
                      isLight ? "text-slate-600 hover:text-slate-900 hover:bg-slate-100" : "text-neutral-300 hover:text-white hover:bg-white/10"
                    }`}
                    title={isAiVideoPlaying ? "Tạm dừng video" : "Tiếp tục phát"}
                  >
                    {isAiVideoPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  </button>
                </div>
              </div>

              {/* BẢNG ĐIỀU KHIỂN THÔNG SỐ AI THỜI GIAN THỰC (GIỐNG TOOL LIVE) - Dạng Drawer / Floating Card trong Viewport */}
              {showLiveToolPanel && (
                <div className={`absolute bottom-2 left-2 right-2 z-30 p-2.5 rounded-lg border text-xs font-mono space-y-2 shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 ${
                  isLight ? "bg-white/95 border-slate-300 text-slate-800" : "bg-[#101116]/95 border-[#2e303a] text-neutral-200"
                }`}>
                  {/* Tiêu đề thanh công cụ & nút đóng */}
                  <div className="flex items-center justify-between pb-1 border-b border-white/[0.08]">
                    <div className="flex items-center gap-1.5 font-bold text-[11px] text-emerald-400">
                      <Sliders className="w-3.5 h-3.5" />
                      <span>THÔNG SỐ THỊ GIÁC AI (LIVE VISION CONTROLS)</span>
                    </div>
                    <button
                      onClick={() => setShowLiveToolPanel(false)}
                      className="text-neutral-400 hover:text-white text-xs px-1.5 py-0.2 rounded hover:bg-white/10 cursor-pointer"
                    >
                      ✕ Đóng
                    </button>
                  </div>

                  {/* 1. Chế độ AI Mode */}
                  <div className="flex items-center justify-between gap-1 flex-wrap">
                    <span className="text-[10px] text-neutral-400 font-bold uppercase">Chế độ AI:</span>
                    <div className="flex items-center gap-1">
                      {[
                        { id: 'all_in_one', label: '4-in-1 Tổng Hợp' },
                        { id: 'detect', label: 'Khung Box' },
                        { id: 'pose', label: 'Khung Xương 18 Khớp' },
                        { id: 'health', label: 'Khám Thú Y' }
                      ].map(m => (
                        <button
                          key={m.id}
                          onClick={() => updateAiConfigParam({ mode: m.id as any })}
                          className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold transition-all cursor-pointer ${
                            aiConfig.mode === m.id
                              ? (isLight ? 'bg-emerald-600 text-white' : 'bg-emerald-500 text-black font-extrabold shadow-sm')
                              : (isLight ? 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-300' : 'bg-[#1e1f26] hover:bg-[#282932] text-neutral-300 border border-white/10')
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 2. Bật / Tắt Lớp (Layer Toggles) */}
                  <div className="flex items-center justify-between gap-1 flex-wrap">
                    <span className="text-[10px] text-neutral-400 font-bold uppercase">Lớp Hiển Thị:</span>
                    <div className="flex items-center gap-1 flex-wrap">
                      <button
                        onClick={() => updateAiConfigParam({ layerBox: !aiConfig.layerBox })}
                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold border transition-all cursor-pointer ${
                          aiConfig.layerBox
                            ? (isLight ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40')
                            : 'bg-white/5 text-neutral-400 border-white/10'
                        }`}
                      >
                        🟩 Khung Box: {aiConfig.layerBox ? 'BẬT' : 'TẮT'}
                      </button>
                      <button
                        onClick={() => updateAiConfigParam({ layerSkeleton: !aiConfig.layerSkeleton })}
                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold border transition-all cursor-pointer ${
                          aiConfig.layerSkeleton
                            ? (isLight ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40')
                            : 'bg-white/5 text-neutral-400 border-white/10'
                        }`}
                      >
                        🦴 Khung Xương: {aiConfig.layerSkeleton ? 'BẬT' : 'TẮT'}
                      </button>
                      <button
                        onClick={() => updateAiConfigParam({ layerHealth: !aiConfig.layerHealth })}
                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold border transition-all cursor-pointer ${
                          aiConfig.layerHealth
                            ? (isLight ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40')
                            : 'bg-white/5 text-neutral-400 border-white/10'
                        }`}
                      >
                        🩺 Sức Khỏe: {aiConfig.layerHealth ? 'BẬT' : 'TẮT'}
                      </button>
                      <button
                        onClick={() => updateAiConfigParam({ layerMask: !aiConfig.layerMask })}
                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold border transition-all cursor-pointer ${
                          aiConfig.layerMask
                            ? (isLight ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40')
                            : 'bg-white/5 text-neutral-400 border-white/10'
                        }`}
                      >
                        🌾 Máng Cỏ: {aiConfig.layerMask ? 'BẬT' : 'TẮT'}
                      </button>
                    </div>
                  </div>

                  {/* 3. Sliders Conf & IoU */}
                  <div className="grid grid-cols-2 gap-3 pt-1 border-t border-white/[0.06]">
                    <div>
                      <div className="flex justify-between items-center text-[10px] mb-1">
                        <span className="text-neutral-400 font-bold uppercase">Độ Nhạy (CONF):</span>
                        <span className="text-amber-400 font-bold font-mono">{(aiConfig.conf * 100).toFixed(0)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.10"
                        max="0.80"
                        step="0.01"
                        value={aiConfig.conf}
                        onChange={(e) => updateAiConfigParam({ conf: parseFloat(e.target.value) })}
                        className="w-full accent-emerald-500 h-1.5 bg-[#252630] rounded cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between items-center text-[10px] mb-1">
                        <span className="text-neutral-400 font-bold uppercase">Lọc Trùng (IOU):</span>
                        <span className="text-sky-400 font-bold font-mono">{(aiConfig.iou * 100).toFixed(0)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.20"
                        max="0.80"
                        step="0.05"
                        value={aiConfig.iou}
                        onChange={(e) => updateAiConfigParam({ iou: parseFloat(e.target.value) })}
                        className="w-full accent-sky-500 h-1.5 bg-[#252630] rounded cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* 4. 1-Click Presets & FPS */}
                  <div className="flex items-center justify-between gap-1 pt-1 border-t border-white/[0.06] flex-wrap">
                    <div className="flex items-center gap-1 text-[9.5px]">
                      <span className="text-neutral-400">Preset:</span>
                      <button
                        onClick={() => updateAiConfigParam({ conf: 0.25, iou: 0.55 }, 'Preset Cân Bằng (Conf 0.25)')}
                        className={`px-1.5 py-0.5 rounded font-mono font-bold transition-all cursor-pointer ${
                          aiConfig.conf === 0.25 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-white/5 text-neutral-400 hover:text-white'
                        }`}
                      >
                        ⭐ Cân Bằng (0.25)
                      </button>
                      <button
                        onClick={() => updateAiConfigParam({ conf: 0.15, iou: 0.50 }, 'Preset Bắt Hết Bò (Conf 0.15)')}
                        className={`px-1.5 py-0.5 rounded font-mono font-bold transition-all cursor-pointer ${
                          aiConfig.conf === 0.15 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-white/5 text-neutral-400 hover:text-white'
                        }`}
                      >
                        🎯 Bắt Hết Bò (0.15)
                      </button>
                      <button
                        onClick={() => updateAiConfigParam({ conf: 0.35, iou: 0.60 }, 'Preset Chống Nhiễu (Conf 0.35)')}
                        className={`px-1.5 py-0.5 rounded font-mono font-bold transition-all cursor-pointer ${
                          aiConfig.conf === 0.35 ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'bg-white/5 text-neutral-400 hover:text-white'
                        }`}
                      >
                        🛡️ Chống Nhiễu (0.35)
                      </button>
                    </div>

                    <button
                      onClick={() => updateAiConfigParam({ turboMode: !aiConfig.turboMode }, `Chế độ xử lý: ${!aiConfig.turboMode ? '60 FPS Turbo' : '30 FPS Chuẩn'}`)}
                      className={`px-2 py-0.5 rounded font-mono text-[9.5px] font-bold border transition-all cursor-pointer ${
                        aiConfig.turboMode ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-xs' : 'bg-white/5 text-neutral-400 border-white/10'
                      }`}
                    >
                      ⚡ {aiConfig.turboMode ? 'TURBO 60 FPS' : '30 FPS'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Dải thông tin Chẩn đoán lâm sàng & Khuyến nghị thú y của con bò đang chọn */}
            {activeCow && (
              <>
                <div className={`px-2.5 py-1.5 border-t text-xs font-mono shrink-0 space-y-1 ${
                  isLight ? "border-slate-200 bg-slate-50 text-slate-800" : "border-[#24252a] bg-[#101217] text-neutral-200"
                }`}>
                  <div className="flex items-center justify-between text-[11px] gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-emerald-600 font-bold shrink-0">LÂM SÀNG:</span>
                      <span className={`font-medium truncate ${isLight ? "text-slate-800" : "text-neutral-100"}`}>
                        {activeCow.conditionDetail}
                      </span>
                    </div>
                    <span className={`text-[10px] font-semibold shrink-0 px-1.5 py-0.2 rounded border ${
                      isLight ? "bg-amber-100 text-amber-900 border-amber-300" : "bg-amber-500/20 text-amber-300 border-amber-500/40"
                    }`}>
                      {activeCow.affectedPartLabel}
                    </span>
                  </div>
                  <div className={`flex items-center justify-between text-[10px] pt-0.5 border-t ${isLight ? "border-slate-200" : "border-white/[0.08]"}`}>
                    <span className={`truncate font-medium ${isLight ? "text-amber-700" : "text-amber-300"}`}>
                      ⚡ {activeCow.suggestedAction}
                    </span>
                    <span className={`font-mono text-[9px] shrink-0 font-bold ${isLight ? "text-emerald-700" : "text-emerald-400"}`}>
                      {aiConfig.imgsz}P · {(aiConfig.conf * 100).toFixed(0)}% CONF · {aiConfig.turboMode ? '60FPS' : '30FPS'}
                    </span>
                  </div>
                </div>

                {/* Dải điều khiển chân Cột 3: 4 Chỉ số & 2 Nút bấm */}
                <div className={`p-2 border-t flex items-center justify-between gap-2 shrink-0 ${
                  isLight ? "border-slate-200 bg-slate-50 text-slate-800" : "border-[#24252a] bg-[#141519] text-white"
                }`}>
                  {/* 4 Chỉ số cốt lõi thu gọn */}
                  <div className="flex items-center gap-1.5 font-mono text-[10px]">
                    <div className={`px-1.5 py-1 rounded ${isLight ? "bg-white border-slate-200 text-slate-800 shadow-xs" : "bg-[#16161c] border-white/[0.06] text-white"} flex items-center gap-1`}>
                      <span className="text-neutral-500 text-[9px]">ĐI:</span>
                      <span className={`font-bold ${activeCow.locomotionScore > 2.5 ? 'text-rose-500' : (isLight ? 'text-slate-900' : 'text-white')}`}>
                        {activeCow.locomotionScore}/5
                      </span>
                    </div>
                    <div className={`px-1.5 py-1 rounded ${isLight ? "bg-white border-slate-200 text-slate-800 shadow-xs" : "bg-[#16161c] border-white/[0.06] text-white"} flex items-center gap-1`}>
                      <span className="text-neutral-500 text-[9px]">T:</span>
                      <span className={`font-bold ${activeCow.bodyTemp > 39.5 ? 'text-rose-500' : activeCow.bodyTemp > 39.0 ? 'text-amber-500' : (isLight ? 'text-slate-900' : 'text-white')}`}>
                        {activeCow.bodyTemp}°C
                      </span>
                    </div>
                    <div className={`px-1.5 py-1 rounded ${isLight ? "bg-white border-slate-200 text-slate-800 shadow-xs" : "bg-[#16161c] border-white/[0.06] text-white"} flex items-center gap-1`}>
                      <span className="text-neutral-500 text-[9px]">NHAI:</span>
                      <span className={`font-bold ${isLight ? "text-slate-900" : "text-white"}`}>{activeCow.ruminationMin}p</span>
                    </div>
                    <div className={`px-1.5 py-1 rounded ${isLight ? "bg-white border-slate-200 text-slate-800 shadow-xs" : "bg-[#16161c] border-white/[0.06] text-white"} flex items-center gap-1`}>
                      <span className="text-neutral-500 text-[9px]">SỮA:</span>
                      <span className={`font-bold ${isLight ? "text-slate-900" : "text-white"}`}>{activeCow.dailyMilkKg}L</span>
                    </div>
                  </div>

                  {/* 2 Nút thực thi tức thời */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => showActionToast(`Đã gửi yêu cầu thú y khám Bò #${activeCow.id}!`)}
                      className={`py-1 px-2.5 rounded ${isLight ? "bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-sm" : "bg-[#45454a] hover:bg-[#525258] text-white border border-[#71717a] font-bold"} text-[10.5px] font-mono transition-all shadow cursor-pointer whitespace-nowrap`}
                    >
                      KHÁM THÚ Y
                    </button>
                    <button
                      onClick={() => showActionToast(`Đã chuyển Bò #${activeCow.id} vào ô T-02!`)}
                      className={`py-1 px-2.5 rounded font-mono font-bold text-[10.5px] border shadow-sm transition-all cursor-pointer whitespace-nowrap ${
                        isLight ? "bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-sm" : "bg-[#222328] hover:bg-[#32333a] text-neutral-200 hover:text-white border-[#32333a]"
                      }`}
                    >
                      Ô T-02
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

        </div>

      </div>

      '''

content = content[:c3_start] + new_c3 + content[c3_end:]

with open('web/src/components/BarnOverview.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated BarnOverview.tsx with clean SVG and in-viewport tool live panel!")
