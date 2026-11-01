path = 'web/src/components/AdminPortalView.tsx'
content = open(path, 'r', encoding='utf-8').read()

# 1. Update Tab 1 Toolbar (Hardware Acceleration)
t1_old = '''            {/* Thanh công cụ: Tăng tốc phần cứng + Nút Đăng ký Model Mới */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#141418] border border-[#242428]">
              <div className="flex items-center gap-3">
                <span className="text-xs text-neutral-300 font-mono font-bold flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span>Bộ Tăng Tốc Gia Tốc AI:</span>
                </span>
                <div className="flex items-center gap-1.5 text-xs font-mono">
                  {[
                    { id: 'tensorrt', name: 'NVIDIA TensorRT FP16 (Siêu tốc 4.2ms)' },
                    { id: 'cuda', name: 'PyTorch CUDA 12.4 (12.8ms)' },
                    { id: 'openvino', name: 'Intel OpenVINO (CPU 24.5ms)' }
                  ].map(eng => (
                    <button
                      key={eng.id}
                      onClick={() => {
                        setSelectedEngine(eng.id as any);
                        onDispatchAction?.(`⚡ Đã chuyển sang Engine: ${eng.name}`);
                      }}
                      className={`px-3 py-1.5 rounded-lg border transition cursor-pointer text-[11px] ${
                        selectedEngine === eng.id
                          ? 'bg-amber-400 text-black font-bold border-amber-300 shadow-sm'
                          : 'bg-[#1e1e24] text-neutral-300 border-[#2e2e38] hover:text-white'
                      }`}
                    >
                      {eng.name}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setIsUploadOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold transition shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Cập Nhật / Đăng Ký Model Mới</span>
              </button>
            </div>'''

t1_new = '''            {/* Thanh công cụ: Tăng tốc phần cứng + Nút Đăng ký Model Mới */}
            <div className={`flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border shadow-2xs ${
              isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#141418] border-[#242428] text-white"
            }`}>
              <div className="flex items-center gap-3">
                <span className={`text-xs font-mono font-bold flex items-center gap-1.5 ${isLight ? "text-slate-800" : "text-neutral-300"}`}>
                  <Zap className="w-4 h-4 text-amber-500" />
                  <span>Bộ Tăng Tốc Gia Tốc AI:</span>
                </span>
                <div className="flex items-center gap-1.5 text-xs font-mono">
                  {[
                    { id: 'tensorrt', name: 'NVIDIA TensorRT FP16 (Siêu tốc 4.2ms)' },
                    { id: 'cuda', name: 'PyTorch CUDA 12.4 (12.8ms)' },
                    { id: 'openvino', name: 'Intel OpenVINO (CPU 24.5ms)' }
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
                          : (isLight ? 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200 hover:text-slate-900' : 'bg-[#1e1e24] text-neutral-300 border-[#2e2e38] hover:text-white')
                      }`}
                    >
                      {eng.name}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setIsUploadOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold transition shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Cập Nhật / Đăng Ký Model Mới</span>
              </button>
            </div>'''

# 2. Update Model Cards
cards_old = '''            {/* Danh sách các mô hình AI đang triển khai */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {models.map(m => (
                <div
                  key={m.id}
                  className={`p-3.5 rounded-xl border flex flex-col justify-between transition-all relative ${
                    m.isActive
                      ? 'bg-[#181a22] border-emerald-500 shadow-md ring-1 ring-emerald-500/40'
                      : 'bg-[#141418] border-[#242428] hover:border-[#383842]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-black/40 text-neutral-300 border border-white/10 uppercase">
                        {m.taskLabel}
                      </span>
                      {m.isActive ? (
                        <span className="flex items-center gap-1 text-[11px] font-mono font-bold text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/30">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Đang Sử Dụng</span>
                        </span>
                      ) : (
                        <span className="text-[10.5px] font-mono text-neutral-500">Sẵn sàng</span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-white leading-tight">
                        {m.name}
                      </h3>
                      <p className="text-[11px] font-mono text-neutral-400 truncate mt-1" title={m.filename}>
                        {m.filename}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] font-mono pt-2 border-t border-white/5">
                      <div>
                        <span className="text-neutral-500 block">Độ chính xác:</span>
                        <span className="text-emerald-400 font-bold">{m.accuracy}</span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block">Độ phân giải:</span>
                        <span className="text-neutral-200">{m.inputResolution}</span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block">Định dạng file:</span>
                        <span className="text-amber-300">{m.framework}</span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block">Độ trễ xử lý:</span>
                        <span className="text-neutral-200">{m.latencyMs} ms / frame</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 mt-3 border-t border-white/10 flex items-center justify-between">
                    <span className="text-[10.5px] font-mono text-neutral-400">
                      Dung lượng: <strong className="text-neutral-200">{m.sizeMb} MB</strong>
                    </span>
                    {!m.isActive && (
                      <button
                        onClick={() => handleActivateModel(m.id, m.task)}
                        className="px-3 py-1 rounded-lg bg-[#242430] hover:bg-emerald-600 hover:text-white text-emerald-400 border border-emerald-500/30 text-xs font-mono font-bold transition cursor-pointer"
                      >
                        Kích Hoạt Model
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>'''

cards_new = '''            {/* Danh sách các mô hình AI đang triển khai */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {models.map(m => (
                <div
                  key={m.id}
                  className={`p-3.5 rounded-xl border flex flex-col justify-between transition-all relative shadow-2xs ${
                    m.isActive
                      ? (isLight ? 'bg-emerald-50/80 border-emerald-400 shadow-sm ring-1 ring-emerald-400/30 text-slate-800' : 'bg-[#181a22] border-emerald-500 shadow-md ring-1 ring-emerald-500/40 text-white')
                      : (isLight ? 'bg-white border-slate-200 hover:border-slate-300 text-slate-800' : 'bg-[#141418] border-[#242428] hover:border-[#383842] text-neutral-200')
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
            </div>'''

# 3. Tab 2 Tuning Boxes
tuning_box1_old = '<div className="p-4 rounded-xl bg-[#141418] border border-[#242428] space-y-4">'
tuning_box1_new = '<div className={`p-4 rounded-xl border space-y-4 shadow-2xs ${isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#141418] border-[#242428] text-white"}`}'

# 4. Streams Box
streams_box_old = '<div className="p-4 rounded-xl bg-[#141418] border border-[#242428] space-y-3">'
streams_box_new = '<div className={`p-4 rounded-xl border space-y-3 shadow-2xs ${isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#141418] border-[#242428] text-white"}`}'

# 5. Cloud Box
cloud_box_old = '<div className="p-4 rounded-xl bg-[#141418] border border-[#242428] space-y-4">'
cloud_box_new = '<div className={`p-4 rounded-xl border space-y-4 shadow-2xs ${isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#141418] border-[#242428] text-white"}`}'

# 6. Upload Modal
upload_modal_old = '''          <div className="bg-[#141418] border border-white/15 rounded-2xl w-full max-w-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">Đăng Ký & Cập Nhật Mô Hình AI Mới</h3>
              </div>
              <button
                onClick={() => setIsUploadOpen(false)}
                className="text-neutral-400 hover:text-white p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>'''

upload_modal_new = '''          <div className={`border rounded-2xl w-full max-w-lg p-5 space-y-4 shadow-2xl ${
            isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#141418] border-white/15 text-white"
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
            </div>'''

content = content.replace(t1_old, t1_new)
content = content.replace(cards_old, cards_new)
content = content.replace(tuning_box1_old, tuning_box1_new)
content = content.replace(streams_box_old, streams_box_new)
content = content.replace(cloud_box_old, cloud_box_new)
content = content.replace(upload_modal_old, upload_modal_new)

open(path, 'w', encoding='utf-8').write(content)
print("Finished updating AdminPortalView.tsx")

