with open(r'web/src/components/BarnOverview.tsx', 'r', encoding='utf-8') as f:
    c = f.read()

# 1. Tùy chỉnh AI button
old_ai_btn = """            <button
              onClick={() => setShowAiSettingsModal(true)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border border-[#28292f] bg-[#18191d] hover:bg-[#25262c] hover:border-[#71717a] text-neutral-200 hover:text-white flex items-center gap-1.5 shadow-xs"
              title="Mở cài đặt thị giác AI: Chế độ 4-in-1, Detect, Pose 16 khớp, Nguồn video thực tế & Siêu tham số"
            >"""
new_ai_btn = """            <button
              onClick={() => setShowAiSettingsModal(true)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border flex items-center gap-1.5 shadow-xs ${
                isLight ? "bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-sm" : "border-[#28292f] bg-[#18191d] hover:bg-[#25262c] hover:border-[#71717a] text-neutral-200 hover:text-white"
              }`}
              title="Mở cài đặt thị giác AI: Chế độ 4-in-1, Detect, Pose 16 khớp, Nguồn video thực tế & Siêu tham số"
            >"""
c = c.replace(old_ai_btn, new_ai_btn)

# 2. Barn number / Shift selector buttons
old_num_btn = """                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer border-0 ${
                    barnNumber === num
                      ? 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md'
                      : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-400 hover:text-white border border-[#28292f] shadow-xs hover:-translate-y-0.5'
                  }`}"""
new_num_btn = """                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                    barnNumber === num
                      ? (isLight ? 'bg-slate-900 text-white font-bold border-2 border-slate-900 shadow-md' : 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md')
                      : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-sm hover:-translate-y-0.5' : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-400 hover:text-white border border-[#28292f] shadow-xs hover:-translate-y-0.5')
                  }`}"""
c = c.replace(old_num_btn, new_num_btn)

# 3. CAD zone buttons
old_zone = """                    className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-medium transition-colors cursor-pointer border shrink-0 ${
                      isHovered
                        ? 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md'
                        : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-400 hover:text-white border border-[#28292f] shadow-xs'
                    }`}"""
new_zone = """                    className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-medium transition-colors cursor-pointer border shrink-0 ${
                      isHovered
                        ? (isLight ? 'bg-slate-200 text-slate-900 font-bold border-slate-400 shadow-sm' : 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md')
                        : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-sm' : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-400 hover:text-white border border-[#28292f] shadow-xs')
                    }`}"""
c = c.replace(old_zone, new_zone)

# 4. 3D & VIDEO THỰC TẾ
old_3d = """className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-all border border-[#28292f] bg-[#18191d] hover:bg-[#25262c] hover:border-[#71717a] text-neutral-300 hover:text-white cursor-pointer flex items-center gap-1.5 shadow-xs\""""
new_3d = """className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-xs border ${isLight ? "bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-sm" : "border-[#28292f] bg-[#18191d] hover:bg-[#25262c] hover:border-[#71717a] text-neutral-300 hover:text-white"}`}"""
c = c.replace(old_3d, new_3d)

# 5. LƯỚI PHỦ 100%
old_cov = """                  className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors border cursor-pointer ${
                    showAllCoverage
                      ? 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md'
                      : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-400 hover:text-white border border-[#28292f] shadow-xs'
                  }`}"""
new_cov = """                  className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors border cursor-pointer ${
                    showAllCoverage
                      ? (isLight ? 'bg-slate-900 text-white font-bold border-2 border-slate-900 shadow-sm' : 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md')
                      : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-sm' : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-400 hover:text-white border border-[#28292f] shadow-xs')
                  }`}"""
c = c.replace(old_cov, new_cov)

# 6. Fit / Zoom in CAD
old_zoom = """<div className="flex items-center rounded border border-[#28292f] bg-[#18191d] text-[10px] font-mono text-white">"""
new_zoom = """<div className={`flex items-center rounded border text-[10px] font-mono ${isLight ? "border-slate-300 bg-white text-slate-700" : "border-[#28292f] bg-[#18191d] text-white"}`}>"""
c = c.replace(old_zoom, new_zoom)

# 7. Camera bar bottom of Column 1
old_cam_bar = """                    className={`px-2 py-1 rounded text-[11px] font-mono font-bold transition-all cursor-pointer border flex items-center gap-1 shrink-0 ${
                      isCurrent
                        ? 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md'
                        : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-400 hover:text-white border border-[#28292f] shadow-xs'
                    }`}"""
new_cam_bar = """                    className={`px-2 py-1 rounded text-[11px] font-mono font-bold transition-all cursor-pointer border flex items-center gap-1 shrink-0 ${
                      isCurrent
                        ? (isLight ? 'bg-emerald-600 text-white font-bold border-2 border-emerald-500 shadow-sm' : 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md')
                        : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-sm' : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-400 hover:text-white border border-[#28292f] shadow-xs')
                    }`}"""
c = c.replace(old_cam_bar, new_cam_bar)

# 8. Column 1 container and header
old_c1_hdr = """            <div className={`px-3 py-2 ${isLight ? "bg-slate-50 border-b border-slate-200 text-slate-900" : "bg-[#141418] border-b border-white/[0.06] text-white"} flex items-center justify-between shrink-0`}>
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className="text-xs font-bold text-white font-mono uppercase truncate">"""
new_c1_hdr = """            <div className={`px-3 py-2 border-b flex items-center justify-between shrink-0 ${isLight ? "bg-slate-50 border-slate-200 text-slate-900" : "bg-[#141418] border-white/[0.06] text-white"}`}>
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className={`text-xs font-bold font-mono uppercase truncate ${isLight ? "text-slate-900" : "text-white"}`}>"""
c = c.replace(old_c1_hdr, new_c1_hdr)

# 9. Column 2 container and header
old_c2_hdr = """            {/* Header Cột Giữa */}
            <div className="px-3 py-2 border-b border-[#24252a] bg-[#141519] text-white flex items-center justify-between shrink-0 shadow-xs">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold font-mono uppercase text-white">
                  BÒ TRONG TẦM QUÉT
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-neutral-300">
                  {cowsInCam.length} CON
                </span>
              </div>"""
new_c2_hdr = """            {/* Header Cột Giữa */}
            <div className={`px-3 py-2 border-b flex items-center justify-between shrink-0 shadow-xs ${
              isLight ? "bg-slate-50 border-slate-200 text-slate-900" : "border-[#24252a] bg-[#141519] text-white"
            }`}>
              <div className="flex items-center gap-2">
                <span className={`text-xs font-bold font-mono uppercase ${isLight ? "text-slate-900" : "text-white"}`}>
                  BÒ TRONG TẦM QUÉT
                </span>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${isLight ? "bg-slate-200 text-slate-700" : "bg-white/10 text-neutral-300"}`}>
                  {cowsInCam.length} CON
                </span>
              </div>"""
c = c.replace(old_c2_hdr, new_c2_hdr)

# 10. Column 3 container and header
old_c3_hdr = """            {/* Header Cột Phải */}
            <div className="px-3 py-2 border-b border-[#24252a] bg-[#141519] text-white flex items-center justify-between shrink-0 shadow-xs">"""
new_c3_hdr = """            {/* Header Cột Phải */}
            <div className={`px-3 py-2 border-b flex items-center justify-between shrink-0 shadow-xs ${
              isLight ? "bg-slate-50 border-slate-200 text-slate-900" : "border-[#24252a] bg-[#141519] text-white"
            }`}>"""
c = c.replace(old_c3_hdr, new_c3_hdr)

# 11. Column 3 footer bar
old_c3_ftr = """                {/* Dải điều khiển chân Cột 3 (Chiều cao ~ 40px, khớp 100% với Dải chuyển camera của Cột 1): 4 Chỉ số & 2 Nút bấm */}
                <div className="p-2 border-t border-[#24252a] bg-[#141519] flex items-center justify-between gap-2 shrink-0">"""
new_c3_ftr = """                {/* Dải điều khiển chân Cột 3 (Chiều cao ~ 40px, khớp 100% với Dải chuyển camera của Cột 1): 4 Chỉ số & 2 Nút bấm */}
                <div className={`p-2 border-t flex items-center justify-between gap-2 shrink-0 ${
                  isLight ? "border-slate-200 bg-slate-50 text-slate-800" : "border-[#24252a] bg-[#141519] text-white"
                }`}>"""
c = c.replace(old_c3_ftr, new_c3_ftr)

# 12. Column 3 button Ô T-02
old_t02 = """                    <button
                      onClick={() => showActionToast(`Đã chuyển Bò #${activeCow.id} vào ô T-02!`)}
                      className="py-1 px-2.5 rounded bg-[#222328] hover:bg-[#32333a] text-neutral-200 hover:text-white font-mono font-bold text-[10.5px] border border-[#32333a] shadow-sm transition-all cursor-pointer whitespace-nowrap"
                    >"""
new_t02 = """                    <button
                      onClick={() => showActionToast(`Đã chuyển Bò #${activeCow.id} vào ô T-02!`)}
                      className={`py-1 px-2.5 rounded font-mono font-bold text-[10.5px] border shadow-sm transition-all cursor-pointer whitespace-nowrap ${
                        isLight ? "bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-sm" : "bg-[#222328] hover:bg-[#32333a] text-neutral-200 hover:text-white border-[#32333a]"
                      }`}
                    >"""
c = c.replace(old_t02, new_t02)

with open(r'web/src/components/BarnOverview.tsx', 'w', encoding='utf-8') as f:
    f.write(c)

print("BarnOverview: all elements successfully updated!")
