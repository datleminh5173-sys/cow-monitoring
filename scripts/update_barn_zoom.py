with open('web/src/components/BarnOverview.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

start_marker = '{/* Khung Video AI Chẩn Đoán (Tỷ lệ chuẩn 1.0x, không méo hình, không zoom bậy bạ) */}'
end_marker = '{/* Bottom HUD Overlay: Chẩn đoán lâm sàng & Khuyến nghị thú y nổi trên video */}'

idx1 = text.find(start_marker)
idx2 = text.find(end_marker)
assert idx1 != -1 and idx2 != -1, f'Markers not found: idx1={idx1}, idx2={idx2}'

replacement = '''{/* Khung Video Phóng to Bounding Box hình chữ nhật tỷ lệ chuẩn (Khớp 100% với khung Video Cột 1) */}
                <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden min-h-[220px]">
                  <video
                    ref={aiVideoRef}
                    key={activeCow.id + (activeCow.cropVideoUrl || selectedCam.streamUrl)}
                    src={activeCow.cropVideoUrl || selectedCam.streamUrl}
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

                  {/* Khung ngắm CAD 4 góc technical & Crosshair định vị tâm con bò */}
                  {aiZoomLevel > 1.05 && (
                    <div className="absolute inset-4 border border-emerald-400/40 rounded pointer-events-none transition-all">
                      <div className="absolute -top-1 -left-1 w-3.5 h-3.5 border-t-2 border-l-2 border-emerald-400" />
                      <div className="absolute -top-1 -right-1 w-3.5 h-3.5 border-t-2 border-r-2 border-emerald-400" />
                      <div className="absolute -bottom-1 -left-1 w-3.5 h-3.5 border-b-2 border-l-2 border-emerald-400" />
                      <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 border-b-2 border-r-2 border-emerald-400" />
                      
                      {/* Reticle center crosshair */}
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 opacity-70">
                        <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-emerald-400" />
                        <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-emerald-400" />
                      </div>
                    </div>
                  )}

                  {/* Top HUD Controls: Zoom Level & Play/Pause */}
                  <div className="absolute top-2 left-2 right-2 flex items-center justify-between z-10 pointer-events-auto">
                    <div className="px-2 py-0.5 rounded bg-black/80 backdrop-blur border border-emerald-500/30 text-[10px] font-mono text-emerald-300 flex items-center gap-1.5 shadow-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      <span className="font-bold">LOCK BBOX: {aiZoomLevel}x</span>
                      <span className="text-neutral-500">|</span>
                      <span className="text-white font-bold">{aiConfig.mode === 'all_in_one' ? '4-IN-1' : aiConfig.mode.toUpperCase()}</span>
                      <span className="text-neutral-500">|</span>
                      <span>{activeCow.detectionTag || `Cow #${activeCow.id}`}</span>
                    </div>

                    <div className="flex items-center gap-1 bg-black/80 backdrop-blur p-0.5 rounded border border-white/10">
                      <button
                        onClick={() => setAiZoomLevel(activeCow.zoomScale || 3.8)}
                        className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold transition-all cursor-pointer ${
                          aiZoomLevel >= 3.0 && aiZoomLevel <= 4.5 ? 'bg-emerald-500 text-black shadow' : 'text-neutral-300 hover:text-white'
                        }`}
                        title="Phóng to theo Bounding Box (3.5x - 3.8x)"
                      >
                        BOX {activeCow.zoomScale || 3.8}x
                      </button>
                      <button
                        onClick={() => setAiZoomLevel(5.2)}
                        className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold transition-all cursor-pointer ${
                          aiZoomLevel === 5.2 ? 'bg-emerald-500 text-black shadow' : 'text-neutral-300 hover:text-white'
                        }`}
                        title="Siêu cận cảnh dáng đi/khớp chân (5.2x)"
                      >
                        5.2x
                      </button>
                      <button
                        onClick={() => setAiZoomLevel(1.0)}
                        className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold transition-all cursor-pointer ${
                          aiZoomLevel === 1.0 ? 'bg-white/20 text-white shadow' : 'text-neutral-300 hover:text-white'
                        }`}
                        title="Xem toàn cảnh camera không zoom (1.0x)"
                      >
                        1.0x
                      </button>
                      <button
                        onClick={() => {
                          if (!aiVideoRef.current) return;
                          if (isAiVideoPlaying) {
                            aiVideoRef.current.pause();
                            setIsAiVideoPlaying(false);
                          } else {
                            aiVideoRef.current.play();
                            setIsAiVideoPlaying(true);
                          }
                        }}
                        className="p-1 rounded text-neutral-300 hover:text-white hover:bg-white/10 cursor-pointer"
                        title={isAiVideoPlaying ? "Tạm dừng video" : "Tiếp tục phát"}
                      >
                        {isAiVideoPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>

                  '''

new_text = text[:idx1] + replacement + text[idx2:]
with open('web/src/components/BarnOverview.tsx', 'w', encoding='utf-8') as f:
    f.write(new_text)

print('Updated Column 3 in BarnOverview.tsx successfully!')
