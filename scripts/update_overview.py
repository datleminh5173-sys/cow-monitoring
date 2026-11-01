import re

path = 'web/src/components/OverviewView.tsx'
content = open(path, 'r', encoding='utf-8').read()

# 1. Update Card 1 (Total Herd)
card1_target = '''        {/* Card 1: Total Herd */}
        <div 
          onClick={() => handleSelectCategory('all')}
          className={`p-3.5 sm:p-4 rounded-xl bg-[#131418] border transition cursor-pointer flex flex-col justify-between shadow-sm min-h-[178px] ${
            selectedCategory === 'all' 
              ? 'bg-[#1a1c24] border-white/50 shadow-[0_0_20px_rgba(255,255,255,0.08)] ring-1 ring-white/30' 
              : 'border-[#22242c] hover:border-[#383d4a]'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between text-xs text-neutral-400 mb-1">
            <span className="font-semibold text-neutral-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
              <span>Tổng Đàn Quản Lý</span>
            </span>
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-semibold font-mono text-[11px] tabular-nums">
                99.2% Chuẩn
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveExplanationTopic('herd');
                }}
                className="w-4 h-4 rounded-full border border-neutral-600 hover:border-emerald-400 hover:bg-emerald-500/20 text-[10px] font-bold font-mono text-neutral-400 hover:text-emerald-300 flex items-center justify-center transition cursor-pointer"
                title="Nhấn để xem giải thích chi tiết cơ cấu đàn và chuẩn quản lý"
              >
                !
              </button>
            </div>
          </div>

          {/* Main Visual: Donut + Detailed Metrics */}
          <div className="flex items-center gap-3.5 my-auto py-1">
            <KpiDonutChart
              segments={[
                { value: 71.7, color: '#10b981', label: 'Nuôi' },
                { value: 26.1, color: '#06b6d4', label: 'Vắt' },
                { value: 2.2, color: '#f43f5e', label: 'Cách ly' }
              ]}
              size={72}
              centerValue="1,840"
              centerLabel="CÁ THỂ"
              glowColor="rgba(16,185,129,0.3)"
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between mb-1.5">
                <div className="text-xl sm:text-2xl font-extrabold font-mono tracking-tight text-white tabular-nums">
                  1,840 <span className="text-[11px] font-normal text-neutral-400 font-sans">bò</span>
                </div>
                <span className="text-xs text-rose-400 font-mono font-semibold tabular-nums">
                  {pendingCount} ca xử lý
                </span>
              </div>

              {/* Legend 2-Column Grid: Clear & Spacious, Never Cutoff */}
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] font-mono">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  <span className="text-neutral-400 truncate">Nuôi:</span>
                  <span className="font-bold text-white tabular-nums">1,320</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" />
                  <span className="text-neutral-400 truncate">Vắt:</span>
                  <span className="font-bold text-white tabular-nums">480</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                  <span className="text-neutral-400 truncate">Cách ly:</span>
                  <span className="font-bold text-rose-300 tabular-nums">40</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                  <span className="text-neutral-400 truncate">Sữa:</span>
                  <span className="font-bold text-white tabular-nums">34.2L</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between text-[11px] text-neutral-400 font-mono pt-1.5 border-t border-white/[0.06] mt-1">
            <span>{barnStats.totalCameras} Camera AI Phủ Kín</span>
            <span className="text-neutral-300 font-medium">{barnStats.totalBarns} Phân Khu</span>
          </div>
        </div>'''

card1_replacement = '''        {/* Card 1: Total Herd */}
        <div 
          onClick={() => handleSelectCategory('all')}
          className={`p-3.5 sm:p-4 rounded-xl border transition cursor-pointer flex flex-col justify-between shadow-sm min-h-[178px] ${
            isLight
              ? selectedCategory === 'all'
                ? 'bg-emerald-50/80 border-emerald-400 shadow-sm ring-1 ring-emerald-400/40 text-slate-800'
                : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800 shadow-2xs'
              : selectedCategory === 'all' 
                ? 'bg-[#1a1c24] border-white/50 shadow-[0_0_20px_rgba(255,255,255,0.08)] ring-1 ring-white/30 text-white' 
                : 'bg-[#131418] border-[#22242c] hover:border-[#383d4a] text-neutral-200'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between text-xs mb-1">
            <span className={`font-semibold flex items-center gap-1.5 ${isLight ? "text-slate-800" : "text-neutral-200"}`}>
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
              <span>Tổng Đàn Quản Lý</span>
            </span>
            <div className="flex items-center gap-1.5">
              <span className={`px-2 py-0.5 rounded-md font-semibold font-mono text-[11px] tabular-nums border ${
                isLight ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
              }`}>
                99.2% Chuẩn
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveExplanationTopic('herd');
                }}
                className={`w-4 h-4 rounded-full border text-[10px] font-bold font-mono flex items-center justify-center transition cursor-pointer ${
                  isLight ? "border-slate-300 text-slate-500 hover:border-emerald-500 hover:text-emerald-600" : "border-neutral-600 text-neutral-400 hover:border-emerald-400 hover:text-emerald-300"
                }`}
                title="Nhấn để xem giải thích chi tiết cơ cấu đàn và chuẩn quản lý"
              >
                !
              </button>
            </div>
          </div>

          {/* Main Visual: Donut + Detailed Metrics */}
          <div className="flex items-center gap-3.5 my-auto py-1">
            <KpiDonutChart
              segments={[
                { value: 71.7, color: '#10b981', label: 'Nuôi' },
                { value: 26.1, color: '#06b6d4', label: 'Vắt' },
                { value: 2.2, color: '#f43f5e', label: 'Cách ly' }
              ]}
              size={72}
              centerValue="1,840"
              centerLabel="CÁ THỂ"
              glowColor="rgba(16,185,129,0.3)"
              isLight={isLight}
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between mb-1.5">
                <div className={`text-xl sm:text-2xl font-extrabold font-mono tracking-tight tabular-nums ${isLight ? "text-slate-900" : "text-white"}`}>
                  1,840 <span className={`text-[11px] font-normal font-sans ${isLight ? "text-slate-500" : "text-neutral-400"}`}>bò</span>
                </div>
                <span className="text-xs text-rose-500 font-mono font-semibold tabular-nums">
                  {pendingCount} ca xử lý
                </span>
              </div>

              {/* Legend 2-Column Grid: Clear & Spacious, Never Cutoff */}
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] font-mono">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  <span className={`truncate ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Nuôi:</span>
                  <span className={`font-bold tabular-nums ${isLight ? "text-slate-800" : "text-white"}`}>1,320</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-cyan-500 shrink-0" />
                  <span className={`truncate ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Vắt:</span>
                  <span className={`font-bold tabular-nums ${isLight ? "text-slate-800" : "text-white"}`}>480</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                  <span className={`truncate ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Cách ly:</span>
                  <span className="font-bold text-rose-600 tabular-nums">40</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  <span className={`truncate ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Sữa:</span>
                  <span className={`font-bold tabular-nums ${isLight ? "text-slate-800" : "text-white"}`}>34.2L</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className={`flex items-center justify-between text-[11px] font-mono pt-1.5 border-t mt-1 ${isLight ? "border-slate-100 text-slate-500" : "border-white/[0.06] text-neutral-400"}`}>
            <span>{barnStats.totalCameras} Camera AI Phủ Kín</span>
            <span className={`font-medium ${isLight ? "text-slate-700" : "text-neutral-300"}`}>{barnStats.totalBarns} Phân Khu</span>
          </div>
        </div>'''

# 2. Update Card 2 (Lameness)
card2_target = '''        {/* Card 2: Gait & Lameness (Sprecher 1-5) */}
        <div 
          onClick={() => handleSelectCategory('lameness')}
          className={`p-3.5 sm:p-4 rounded-xl bg-[#131418] border transition cursor-pointer flex flex-col justify-between shadow-sm min-h-[178px] ${
            selectedCategory === 'lameness' 
              ? 'bg-[#1d171a] border-rose-500/60 shadow-[0_0_20px_rgba(244,63,94,0.15)] ring-1 ring-rose-500/30' 
              : 'border-[#22242c] hover:border-[#383838]'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between text-xs text-neutral-400 mb-1">
            <span className="font-semibold text-neutral-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" />
              <span>Khảo Sát Dáng Đi & Tật Móng</span>
            </span>
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-400 font-mono font-semibold text-[11px] border border-rose-500/25">
                Sprecher 1-5
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveExplanationTopic('gait');
                }}
                className="w-4 h-4 rounded-full border border-neutral-600 hover:border-rose-400 hover:bg-rose-500/20 text-[10px] font-bold font-mono text-neutral-400 hover:text-rose-300 flex items-center justify-center transition cursor-pointer"
                title="Nhấn để xem giải thích Thang điểm Sprecher 1-5 và góc gù sống lưng"
              >
                !
              </button>
            </div>
          </div>

          {/* Main Visual: Donut + Detailed Metrics */}
          <div className="flex items-center gap-3.5 my-auto py-1">
            <KpiDonutChart
              segments={[
                { value: 85, color: '#10b981', label: 'Điểm 1' },
                { value: 11.5, color: '#a3e635', label: 'Điểm 2' },
                { value: 2, color: '#f59e0b', label: 'Điểm 3' },
                { value: 1.5, color: '#f43f5e', label: 'Điểm 4' }
              ]}
              size={72}
              centerValue="88%"
              centerLabel="ĐIỂM 1"
              glowColor="rgba(244,63,94,0.3)"
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between mb-1.5">
                <div className="text-xl sm:text-2xl font-extrabold font-mono tracking-tight text-rose-400 tabular-nums">
                  {lamenessCount} <span className="text-[11px] font-normal text-neutral-400 font-sans">ca cần gọt</span>
                </div>
                <span className="text-xs text-neutral-300 font-mono font-medium">1,829 bình thường</span>
              </div>

              {/* Legend 2-Column Grid: Clear & Spacious, Never Cutoff */}
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] font-mono">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  <span className="text-neutral-400 truncate">Đ1:</span>
                  <span className="font-bold text-emerald-400 tabular-nums">1,620</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-lime-400 shrink-0" />
                  <span className="text-neutral-400 truncate">Đ2:</span>
                  <span className="font-bold text-lime-400 tabular-nums">209</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                  <span className="text-neutral-400 truncate">Đ3:</span>
                  <span className="font-bold text-amber-400 tabular-nums">8 ca</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                  <span className="text-neutral-400 truncate">Đ4:</span>
                  <span className="font-bold text-rose-400 tabular-nums">3 ca</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between text-[11px] text-neutral-400 font-mono pt-1.5 border-t border-white/[0.06] mt-1">
            <span>Góc sống lưng TB: <strong className="text-neutral-200">176°</strong></span>
            <span className="text-rose-400 font-medium">Ca gù: 152° (Cũi KVK)</span>
          </div>
        </div>'''

card2_replacement = '''        {/* Card 2: Gait & Lameness (Sprecher 1-5) */}
        <div 
          onClick={() => handleSelectCategory('lameness')}
          className={`p-3.5 sm:p-4 rounded-xl border transition cursor-pointer flex flex-col justify-between shadow-sm min-h-[178px] ${
            isLight
              ? selectedCategory === 'lameness'
                ? 'bg-rose-50/80 border-rose-400 shadow-sm ring-1 ring-rose-400/40 text-slate-800'
                : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800 shadow-2xs'
              : selectedCategory === 'lameness' 
                ? 'bg-[#1d171a] border-rose-500/60 shadow-[0_0_20px_rgba(244,63,94,0.15)] ring-1 ring-rose-500/30 text-white' 
                : 'bg-[#131418] border-[#22242c] hover:border-[#383838] text-neutral-200'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between text-xs mb-1">
            <span className={`font-semibold flex items-center gap-1.5 ${isLight ? "text-slate-800" : "text-neutral-200"}`}>
              <span className="w-2 h-2 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" />
              <span>Khảo Sát Dáng Đi & Tật Móng</span>
            </span>
            <div className="flex items-center gap-1.5">
              <span className={`px-2 py-0.5 rounded-md font-mono font-semibold text-[11px] border ${
                isLight ? "bg-rose-50 border-rose-200 text-rose-700" : "bg-rose-500/10 text-rose-400 border-rose-500/25"
              }`}>
                Sprecher 1-5
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveExplanationTopic('gait');
                }}
                className={`w-4 h-4 rounded-full border text-[10px] font-bold font-mono flex items-center justify-center transition cursor-pointer ${
                  isLight ? "border-slate-300 text-slate-500 hover:border-rose-500 hover:text-rose-600" : "border-neutral-600 text-neutral-400 hover:border-rose-400 hover:text-rose-300"
                }`}
                title="Nhấn để xem giải thích Thang điểm Sprecher 1-5 và góc gù sống lưng"
              >
                !
              </button>
            </div>
          </div>

          {/* Main Visual: Donut + Detailed Metrics */}
          <div className="flex items-center gap-3.5 my-auto py-1">
            <KpiDonutChart
              segments={[
                { value: 85, color: '#10b981', label: 'Điểm 1' },
                { value: 11.5, color: '#a3e635', label: 'Điểm 2' },
                { value: 2, color: '#f59e0b', label: 'Điểm 3' },
                { value: 1.5, color: '#f43f5e', label: 'Điểm 4' }
              ]}
              size={72}
              centerValue="88%"
              centerLabel="ĐIỂM 1"
              glowColor="rgba(244,63,94,0.3)"
              isLight={isLight}
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between mb-1.5">
                <div className={`text-xl sm:text-2xl font-extrabold font-mono tracking-tight tabular-nums ${isLight ? "text-rose-600" : "text-rose-400"}`}>
                  {lamenessCount} <span className={`text-[11px] font-normal font-sans ${isLight ? "text-slate-500" : "text-neutral-400"}`}>ca cần gọt</span>
                </div>
                <span className={`text-xs font-mono font-medium ${isLight ? "text-slate-600" : "text-neutral-300"}`}>1,829 bình thường</span>
              </div>

              {/* Legend 2-Column Grid: Clear & Spacious, Never Cutoff */}
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] font-mono">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  <span className={`truncate ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Đ1:</span>
                  <span className="font-bold text-emerald-600 tabular-nums">1,620</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-lime-500 shrink-0" />
                  <span className={`truncate ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Đ2:</span>
                  <span className="font-bold text-lime-600 tabular-nums">209</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  <span className={`truncate ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Đ3:</span>
                  <span className="font-bold text-amber-600 tabular-nums">8 ca</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                  <span className={`truncate ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Đ4:</span>
                  <span className="font-bold text-rose-600 tabular-nums">3 ca</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className={`flex items-center justify-between text-[11px] font-mono pt-1.5 border-t mt-1 ${isLight ? "border-slate-100 text-slate-500" : "border-white/[0.06] text-neutral-400"}`}>
            <span>Góc sống lưng TB: <strong className={isLight ? "text-slate-800" : "text-neutral-200"}>176°</strong></span>
            <span className={isLight ? "text-rose-600 font-medium" : "text-rose-400 font-medium"}>Ca gù: 152° (Cũi KVK)</span>
          </div>
        </div>'''

# 3. Update Card 3 (Posture)
card3_target = '''        {/* Card 3: Posture & Feeding */}
        <div 
          onClick={() => handleSelectCategory('behavior')}
          className={`p-3.5 sm:p-4 rounded-xl bg-[#131418] border transition cursor-pointer flex flex-col justify-between shadow-sm min-h-[178px] ${
            selectedCategory === 'behavior' 
              ? 'bg-[#121c22] border-cyan-500/60 shadow-[0_0_20px_rgba(6,182,212,0.15)] ring-1 ring-cyan-500/30' 
              : 'border-[#22242c] hover:border-[#383838]'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between text-xs text-neutral-400 mb-1">
            <span className="font-semibold text-neutral-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400/50" />
              <span>Phân Bổ Tư Thế & Vận Động</span>
            </span>
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-400 font-mono font-semibold text-[11px] border border-cyan-500/25">
                Thời Gian Thực
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveExplanationTopic('posture');
                }}
                className="w-4 h-4 rounded-full border border-neutral-600 hover:border-cyan-400 hover:bg-cyan-500/20 text-[10px] font-bold font-mono text-neutral-400 hover:text-cyan-300 flex items-center justify-center transition cursor-pointer"
                title="Nhấn để xem giải thích thời gian nằm nhai lại ≥ 60% và dinh dưỡng máng TMR"
              >
                !
              </button>
            </div>
          </div>

          {/* Main Visual: Donut + Detailed Metrics */}
          <div className="flex items-center gap-3.5 my-auto py-1">
            <KpiDonutChart
              segments={[
                { value: 62, color: '#06b6d4', label: 'Nằm' },
                { value: 22, color: '#10b981', label: 'Ăn' },
                { value: 14, color: '#f59e0b', label: 'Đi' },
                { value: 2, color: '#f43f5e', label: 'Lì' }
              ]}
              size={72}
              centerValue="62%"
              centerLabel="NHAI LẠI"
              glowColor="rgba(6,182,212,0.3)"
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between mb-1.5">
                <div className="text-xl sm:text-2xl font-extrabold font-mono tracking-tight text-cyan-400 tabular-nums">
                  62% <span className="text-[11px] font-normal text-neutral-400 font-sans">nhai lại</span>
                </div>
                <span className="text-xs text-emerald-400 font-mono font-medium">22% ăn TMR</span>
              </div>

              {/* Legend 2-Column Grid */}
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] font-mono">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" />
                  <span className="text-neutral-400 truncate">Nằm:</span>
                  <span className="font-bold text-cyan-300 tabular-nums">1,140</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  <span className="text-neutral-400 truncate">Ăn:</span>
                  <span className="font-bold text-emerald-400 tabular-nums">405</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                  <span className="text-neutral-400 truncate">Đi lại:</span>
                  <span className="font-bold text-amber-400 tabular-nums">276</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                  <span className="text-neutral-400 truncate">Đứng lì:</span>
                  <span className="font-bold text-rose-400 tabular-nums">19 ca</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between text-[11px] text-neutral-400 font-mono pt-1.5 border-t border-white/[0.06] mt-1">
            <span>Nhai lại TB: <strong className="text-neutral-200">468p/ngày</strong></span>
            <span className="text-cyan-400 font-medium">Bỏ ăn máng: {behaviorCount} ca</span>
          </div>
        </div>'''

card3_replacement = '''        {/* Card 3: Posture & Feeding */}
        <div 
          onClick={() => handleSelectCategory('behavior')}
          className={`p-3.5 sm:p-4 rounded-xl border transition cursor-pointer flex flex-col justify-between shadow-sm min-h-[178px] ${
            isLight
              ? selectedCategory === 'behavior'
                ? 'bg-cyan-50/80 border-cyan-400 shadow-sm ring-1 ring-cyan-400/40 text-slate-800'
                : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800 shadow-2xs'
              : selectedCategory === 'behavior' 
                ? 'bg-[#121c22] border-cyan-500/60 shadow-[0_0_20px_rgba(6,182,212,0.15)] ring-1 ring-cyan-500/30 text-white' 
                : 'bg-[#131418] border-[#22242c] hover:border-[#383838] text-neutral-200'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between text-xs mb-1">
            <span className={`font-semibold flex items-center gap-1.5 ${isLight ? "text-slate-800" : "text-neutral-200"}`}>
              <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400/50" />
              <span>Phân Bổ Tư Thế & Vận Động</span>
            </span>
            <div className="flex items-center gap-1.5">
              <span className={`px-2 py-0.5 rounded-md font-mono font-semibold text-[11px] border ${
                isLight ? "bg-cyan-50 border-cyan-200 text-cyan-700" : "bg-cyan-500/10 text-cyan-400 border border-cyan-500/25"
              }`}>
                Thời Gian Thực
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveExplanationTopic('posture');
                }}
                className={`w-4 h-4 rounded-full border text-[10px] font-bold font-mono flex items-center justify-center transition cursor-pointer ${
                  isLight ? "border-slate-300 text-slate-500 hover:border-cyan-500 hover:text-cyan-600" : "border-neutral-600 text-neutral-400 hover:border-cyan-400 hover:text-cyan-300"
                }`}
                title="Nhấn để xem giải thích thời gian nằm nhai lại ≥ 60% và dinh dưỡng máng TMR"
              >
                !
              </button>
            </div>
          </div>

          {/* Main Visual: Donut + Detailed Metrics */}
          <div className="flex items-center gap-3.5 my-auto py-1">
            <KpiDonutChart
              segments={[
                { value: 62, color: '#06b6d4', label: 'Nằm' },
                { value: 22, color: '#10b981', label: 'Ăn' },
                { value: 14, color: '#f59e0b', label: 'Đi' },
                { value: 2, color: '#f43f5e', label: 'Lì' }
              ]}
              size={72}
              centerValue="62%"
              centerLabel="NHAI LẠI"
              glowColor="rgba(6,182,212,0.3)"
              isLight={isLight}
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between mb-1.5">
                <div className={`text-xl sm:text-2xl font-extrabold font-mono tracking-tight tabular-nums ${isLight ? "text-cyan-600" : "text-cyan-400"}`}>
                  62% <span className={`text-[11px] font-normal font-sans ${isLight ? "text-slate-500" : "text-neutral-400"}`}>nhai lại</span>
                </div>
                <span className={`text-xs font-mono font-medium ${isLight ? "text-emerald-700" : "text-emerald-400"}`}>22% ăn TMR</span>
              </div>

              {/* Legend 2-Column Grid */}
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] font-mono">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-cyan-500 shrink-0" />
                  <span className={`truncate ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Nằm:</span>
                  <span className={`font-bold tabular-nums ${isLight ? "text-slate-800" : "text-cyan-300"}`}>1,140</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  <span className={`truncate ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Ăn:</span>
                  <span className={`font-bold tabular-nums ${isLight ? "text-slate-800" : "text-emerald-400"}`}>405</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  <span className={`truncate ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Đi lại:</span>
                  <span className={`font-bold tabular-nums ${isLight ? "text-slate-800" : "text-amber-400"}`}>276</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                  <span className={`truncate ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Đứng lì:</span>
                  <span className="font-bold text-rose-600 tabular-nums">19 ca</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className={`flex items-center justify-between text-[11px] font-mono pt-1.5 border-t mt-1 ${isLight ? "border-slate-100 text-slate-500" : "border-white/[0.06] text-neutral-400"}`}>
            <span>Nhai lại TB: <strong className={isLight ? "text-slate-800" : "text-neutral-200"}>468p/ngày</strong></span>
            <span className={isLight ? "text-cyan-600 font-medium" : "text-cyan-400 font-medium"}>Bỏ ăn máng: {behaviorCount} ca</span>
          </div>
        </div>'''

# 4. Update Card 4 (Estrus)
card4_target = '''        {/* Card 4: Estrus Detection & Ear Tag OCR */}
        <div 
          onClick={() => handleSelectCategory('estrus')}
          className={`p-3.5 sm:p-4 rounded-xl bg-[#131418] border transition cursor-pointer flex flex-col justify-between shadow-sm min-h-[178px] ${
            selectedCategory === 'estrus' 
              ? 'bg-[#1e1b12] border-amber-400/60 shadow-[0_0_20px_rgba(251,191,36,0.15)] ring-1 ring-amber-400/30' 
              : 'border-[#22242c] hover:border-[#383838]'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between text-xs text-neutral-400 mb-1">
            <span className="font-semibold text-neutral-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-300 shadow-sm shadow-amber-300/50" />
              <span>Chu Kỳ Động Dục & Phối Tinh</span>
            </span>
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-300 font-mono font-semibold text-[11px] border border-amber-500/30">
                Giờ Phối AM-PM
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveExplanationTopic('estrus');
                }}
                className="w-4 h-4 rounded-full border border-neutral-600 hover:border-amber-400 hover:bg-amber-500/20 text-[10px] font-bold font-mono text-neutral-400 hover:text-amber-300 flex items-center justify-center transition cursor-pointer"
                title="Nhấn để xem giải thích quy tắc phối tinh 12 giờ AM-PM và nhận diện thẻ tai"
              >
                !
              </button>
            </div>
          </div>

          {/* Main Visual: Donut + Detailed Metrics */}
          <div className="flex items-center gap-3.5 my-auto py-1">
            <KpiDonutChart
              segments={[
                { value: 75, color: '#10b981', label: 'OCR' },
                { value: 25, color: '#f59e0b', label: 'Phối' }
              ]}
              size={72}
              centerValue="100%"
              centerLabel="OCR THẺ"
              glowColor="rgba(251,191,36,0.3)"
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between mb-1.5">
                <div className="text-xl sm:text-2xl font-extrabold font-mono tracking-tight text-amber-300 tabular-nums">
                  {estrusCount} <span className="text-[11px] font-normal text-neutral-400 font-sans">ca nhảy đè</span>
                </div>
                <span className="text-xs text-emerald-400 font-mono font-medium">18/18 thẻ tai OCR</span>
              </div>

              {/* Legend 2-Column Grid */}
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] font-mono">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                  <span className="text-neutral-400 truncate">Khung phối:</span>
                  <span className="font-bold text-amber-300 tabular-nums">14h-18h30</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  <span className="text-neutral-400 truncate">Mã thẻ tai:</span>
                  <span className="font-bold text-emerald-400 tabular-nums">100%</span>
                </div>
                <div className="flex items-center gap-1.5 truncate col-span-2">
                  <span className="w-2 h-2 rounded-full bg-amber-300 shrink-0" />
                  <span className="text-neutral-400 truncate">Đỉnh nhảy:</span>
                  <span className="font-bold text-white tabular-nums">02h-05h & 14h-17h</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between text-[11px] text-neutral-400 font-mono pt-1.5 border-t border-white/[0.06] mt-1">
            <span>Nhận diện thẻ tai: <strong className="text-emerald-400">Khớp 100%</strong></span>
            <span className="text-amber-300 font-medium">CAM 09 & 12</span>
          </div>
        </div>'''

card4_replacement = '''        {/* Card 4: Estrus Detection & Ear Tag OCR */}
        <div 
          onClick={() => handleSelectCategory('estrus')}
          className={`p-3.5 sm:p-4 rounded-xl border transition cursor-pointer flex flex-col justify-between shadow-sm min-h-[178px] ${
            isLight
              ? selectedCategory === 'estrus'
                ? 'bg-amber-50/80 border-amber-400 shadow-sm ring-1 ring-amber-400/40 text-slate-800'
                : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800 shadow-2xs'
              : selectedCategory === 'estrus' 
                ? 'bg-[#1e1b12] border-amber-400/60 shadow-[0_0_20px_rgba(251,191,36,0.15)] ring-1 ring-amber-400/30 text-white' 
                : 'bg-[#131418] border-[#22242c] hover:border-[#383838] text-neutral-200'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between text-xs mb-1">
            <span className={`font-semibold flex items-center gap-1.5 ${isLight ? "text-slate-800" : "text-neutral-200"}`}>
              <span className="w-2 h-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />
              <span>Chu Kỳ Động Dục & Phối Tinh</span>
            </span>
            <div className="flex items-center gap-1.5">
              <span className={`px-2 py-0.5 rounded-md font-mono font-semibold text-[11px] border ${
                isLight ? "bg-amber-50 border-amber-200 text-amber-700" : "bg-amber-500/10 text-amber-300 border border-amber-500/30"
              }`}>
                Giờ Phối AM-PM
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveExplanationTopic('estrus');
                }}
                className={`w-4 h-4 rounded-full border text-[10px] font-bold font-mono flex items-center justify-center transition cursor-pointer ${
                  isLight ? "border-slate-300 text-slate-500 hover:border-amber-500 hover:text-amber-600" : "border-neutral-600 text-neutral-400 hover:border-amber-400 hover:text-amber-300"
                }`}
                title="Nhấn để xem giải thích quy tắc phối tinh 12 giờ AM-PM và nhận diện thẻ tai"
              >
                !
              </button>
            </div>
          </div>

          {/* Main Visual: Donut + Detailed Metrics */}
          <div className="flex items-center gap-3.5 my-auto py-1">
            <KpiDonutChart
              segments={[
                { value: 75, color: '#10b981', label: 'OCR' },
                { value: 25, color: '#f59e0b', label: 'Phối' }
              ]}
              size={72}
              centerValue="100%"
              centerLabel="OCR THẺ"
              glowColor="rgba(251,191,36,0.3)"
              isLight={isLight}
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between mb-1.5">
                <div className={`text-xl sm:text-2xl font-extrabold font-mono tracking-tight tabular-nums ${isLight ? "text-amber-600" : "text-amber-300"}`}>
                  {estrusCount} <span className={`text-[11px] font-normal font-sans ${isLight ? "text-slate-500" : "text-neutral-400"}`}>ca nhảy đè</span>
                </div>
                <span className={`text-xs font-mono font-medium ${isLight ? "text-emerald-700" : "text-emerald-400"}`}>18/18 thẻ tai OCR</span>
              </div>

              {/* Legend 2-Column Grid */}
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] font-mono">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  <span className={`truncate ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Khung phối:</span>
                  <span className={`font-bold tabular-nums ${isLight ? "text-amber-700" : "text-amber-300"}`}>14h-18h30</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  <span className={`truncate ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Mã thẻ tai:</span>
                  <span className={`font-bold tabular-nums ${isLight ? "text-emerald-700" : "text-emerald-400"}`}>100%</span>
                </div>
                <div className="flex items-center gap-1.5 truncate col-span-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                  <span className={`truncate ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Đỉnh nhảy:</span>
                  <span className={`font-bold tabular-nums ${isLight ? "text-slate-800" : "text-white"}`}>02h-05h & 14h-17h</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className={`flex items-center justify-between text-[11px] font-mono pt-1.5 border-t mt-1 ${isLight ? "border-slate-100 text-slate-500" : "border-white/[0.06] text-neutral-400"}`}>
            <span>Nhận diện thẻ tai: <strong className={isLight ? "text-emerald-600" : "text-emerald-400"}>Khớp 100%</strong></span>
            <span className={isLight ? "text-amber-600 font-medium" : "text-amber-300 font-medium"}>CAM 09 & 12</span>
          </div>
        </div>'''

for t, r in [(card1_target, card1_replacement), (card2_target, card2_replacement), (card3_target, card3_replacement), (card4_target, card4_replacement)]:
    if t in content:
        content = content.replace(t, r)
        print("Replaced a KPI card")
    else:
        print("Card target not found!")

open(path, 'w', encoding='utf-8').write(content)

