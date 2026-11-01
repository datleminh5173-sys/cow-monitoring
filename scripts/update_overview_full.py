path = 'web/src/components/OverviewView.tsx'
content = open(path, 'r', encoding='utf-8').read()

# 1. Section 5.B: Barn Selector Matrix
s5b_old = '''      {/* ========================================================================= */}
      {/* 5.B. BARN SELECTOR MATRIX: TINH GỌN, KHÔNG RỐI RẮM, CHUẨN XÁC 1,840 CON */}
      {/* ========================================================================= */}
      <section className="rounded-xl bg-[#12141a] border border-[#242832] p-2.5 shrink-0 space-y-2 shadow-sm">
        
        {/* Hàng 1: Bộ Lọc Nhóm & Thao Tác Quản Lý Chuồng */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/5">
          {/* Nhóm phân loại chính */}
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-mono scrollbar-none">
            <button
              onClick={() => {
                setActiveBarnCategoryFilter('ALL');
                setSelectedBarnId('ALL');
                if (onDispatchAction) onDispatchAction('Hiển thị tất cả 7 phân vùng chuồng trại');
              }}
              className={`px-3 py-1 rounded-lg transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                activeBarnCategoryFilter === 'ALL' && selectedBarnId === 'ALL'
                  ? 'bg-white text-black border-white font-bold shadow-sm'
                  : 'text-neutral-300 hover:text-white bg-[#1a1c24] border-[#2b2e3a]'
              }`}
            >
              <span>Tất cả phân vùng ({barnStats.totalCows.toLocaleString()} con)</span>
              {pendingCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-xs font-semibold bg-rose-500/20 text-rose-400 border border-rose-500/40">
                  {pendingCount}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setActiveBarnCategoryFilter('housing');
                if (onDispatchAction) onDispatchAction('Lọc nhóm Chuồng Nuôi (5 chuồng · 1,822 con)');
              }}
              className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                activeBarnCategoryFilter === 'housing'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400 font-bold'
                  : 'text-neutral-300 hover:text-emerald-300 bg-[#1a1c24] border-[#2b2e3a]'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              <span>Chuồng Nuôi ({barnStats.housing.count} chuồng · {barnStats.housing.cows.toLocaleString()} con)</span>
            </button>

            <button
              onClick={() => {
                setActiveBarnCategoryFilter('milking');
                if (onDispatchAction) onDispatchAction('Lọc nhóm Trạm Vắt Sữa (Mâm xoay Rotary 72)');
              }}
              className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                activeBarnCategoryFilter === 'milking'
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400 font-bold'
                  : 'text-neutral-300 hover:text-cyan-300 bg-[#1a1c24] border-[#2b2e3a]'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" />
              <span>Chuồng Vắt Sữa (Mâm xoay 72)</span>
            </button>

            <button
              onClick={() => {
                setActiveBarnCategoryFilter('special');
                if (onDispatchAction) onDispatchAction('Lọc khu Cách Ly & Y Tế Điều Trị T-02');
              }}
              className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                activeBarnCategoryFilter === 'special'
                  ? 'bg-rose-500/20 text-rose-300 border-rose-400 font-bold'
                  : 'text-neutral-300 hover:text-rose-300 bg-[#1a1c24] border-[#2b2e3a]'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-rose-400 shrink-0" />
              <span>Cách Ly / Y Tế ({barnStats.special.cows} con)</span>
            </button>
          </div>

          {/* Nút thao tác bên phải */}
          <div className="flex items-center gap-2 ml-auto">
            <button
              onClick={() => setIsBarnManagerOpen(true)}
              className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-mono font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm hover:scale-[1.02]"
              title="Thêm bớt chuồng nuôi và chuồng vắt sữa"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Thêm / Bớt Chuồng</span>
            </button>

            <button
              onClick={() => {
                setShowAnalyticsCharts(prev => {
                  const next = !prev;
                  if (onDispatchAction) {
                    onDispatchAction(next ? 'Đã mở rộng 2 khung biểu đồ phân tích AI' : 'Đã thu gọn biểu đồ để tối ưu không gian làm việc');
                  }
                  return next;
                });
              }}
              className={`px-3 py-1 rounded-lg transition flex items-center gap-1.5 cursor-pointer text-xs font-mono border ${
                showAnalyticsCharts
                  ? 'bg-white text-black border-white font-bold shadow-sm'
                  : 'bg-[#1a1c24] text-neutral-300 hover:text-white border-[#2b2e3a]'
              }`}
              title="Ẩn hoặc hiện 2 biểu đồ phân tích để tiết kiệm diện tích"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Biểu Đồ</span>
              {showAnalyticsCharts ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={handleJumpToHousingBarn}
              className={`px-3 py-1 rounded-lg ${isLight ? "bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-2xs" : "bg-[#1a1c24] hover:bg-[#252834] border-[#2b2e3a] text-white"} text-xs font-medium transition flex items-center gap-1.5 cursor-pointer shadow-sm`}
              title="Chuyển đến sơ đồ camera chuồng nuôi"
            >
              <Video className="w-3.5 h-3.5 text-white" />
              <span className="hidden sm:inline">Sơ Đồ 166m</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400" />
            </button>
          </div>
        </div>

        {/* Hàng 2: Danh Sách Từng Chuồng (Tinh Gọn, Chấm Màu Phân Biệt Rõ) */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs py-0.5 scrollbar-none flex-nowrap">
          {displayedBarns.map((barn) => {
            const isSelected = selectedBarnId === barn.id;
            const count = barnAlertCounts[barn.id] || 0;
            const isHousing = barn.category === 'housing';
            const isMilking = barn.category === 'milking';

            return (
              <button
                key={barn.id}
                onClick={() => handleSelectBarn(barn.id)}
                className={`px-3 py-1.5 rounded-lg transition flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 border ${
                  isSelected
                    ? 'bg-white text-black border-white font-bold shadow-md'
                    : 'text-neutral-200 hover:text-white bg-[#171922] border-[#252834] hover:bg-[#1f222e]'
                }`}
              >
                {/* Chấm tròn phân biệt loại chuồng */}
                <span className={`w-2 h-2 rounded-full shrink-0 ${
                  isHousing ? 'bg-emerald-400' : isMilking ? 'bg-cyan-400' : 'bg-rose-400'
                }`} />

                <span className="font-semibold text-xs">{barn.shortCode}</span>

                {count > 0 ? (
                  <span className="px-1.5 py-0.2 rounded-full text-xs font-semibold font-mono tabular-nums bg-rose-500/20 text-rose-400 border border-rose-500/40">
                    {count}
                  </span>
                ) : (
                  <span className={`text-[11px] font-mono ${isSelected ? 'text-neutral-700' : 'text-neutral-400'}`}>
                    ({barn.cowCount})
                  </span>
                )}
              </button>
            );
          })}
        </div>

      </section>'''

s5b_new = '''      {/* ========================================================================= */}
      {/* 5.B. BARN SELECTOR MATRIX: TINH GỌN, KHÔNG RỐI RẮM, CHUẨN XÁC 1,840 CON */}
      {/* ========================================================================= */}
      <section className={`rounded-xl ${isLight ? "bg-white border-slate-200 text-slate-800 shadow-2xs" : "bg-[#12141a] border-[#242832] text-neutral-200 shadow-sm"} border p-2.5 shrink-0 space-y-2`}>
        
        {/* Hàng 1: Bộ Lọc Nhóm & Thao Tác Quản Lý Chuồng */}
        <div className={`flex flex-wrap items-center justify-between gap-2 pb-2 border-b ${isLight ? "border-slate-200" : "border-white/5"}`}>
          {/* Nhóm phân loại chính */}
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-mono scrollbar-none">
            <button
              onClick={() => {
                setActiveBarnCategoryFilter('ALL');
                setSelectedBarnId('ALL');
                if (onDispatchAction) onDispatchAction('Hiển thị tất cả 7 phân vùng chuồng trại');
              }}
              className={`px-3 py-1 rounded-lg transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                activeBarnCategoryFilter === 'ALL' && selectedBarnId === 'ALL'
                  ? (isLight ? 'bg-slate-900 text-white border-slate-900 font-bold shadow-xs' : 'bg-white text-black border-white font-bold shadow-sm')
                  : (isLight ? 'text-slate-700 hover:text-slate-900 bg-slate-100 border-slate-200 hover:bg-slate-200' : 'text-neutral-300 hover:text-white bg-[#1a1c24] border-[#2b2e3a]')
              }`}
            >
              <span>Tất cả phân vùng ({barnStats.totalCows.toLocaleString()} con)</span>
              {pendingCount > 0 && (
                <span className={`px-1.5 py-0.2 rounded-full text-xs font-semibold border ${
                  isLight ? "bg-rose-100 text-rose-700 border-rose-300" : "bg-rose-500/20 text-rose-400 border border-rose-500/40"
                }`}>
                  {pendingCount}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setActiveBarnCategoryFilter('housing');
                if (onDispatchAction) onDispatchAction('Lọc nhóm Chuồng Nuôi (5 chuồng · 1,822 con)');
              }}
              className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                activeBarnCategoryFilter === 'housing'
                  ? (isLight ? 'bg-emerald-100 text-emerald-800 border-emerald-400 font-bold' : 'bg-emerald-500/20 text-emerald-300 border-emerald-400 font-bold')
                  : (isLight ? 'text-slate-700 hover:text-emerald-700 bg-slate-100 border-slate-200 hover:bg-slate-200' : 'text-neutral-300 hover:text-emerald-300 bg-[#1a1c24] border-[#2b2e3a]')
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <span>Chuồng Nuôi ({barnStats.housing.count} chuồng · {barnStats.housing.cows.toLocaleString()} con)</span>
            </button>

            <button
              onClick={() => {
                setActiveBarnCategoryFilter('milking');
                if (onDispatchAction) onDispatchAction('Lọc nhóm Trạm Vắt Sữa (Mâm xoay Rotary 72)');
              }}
              className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                activeBarnCategoryFilter === 'milking'
                  ? (isLight ? 'bg-cyan-100 text-cyan-800 border-cyan-400 font-bold' : 'bg-cyan-500/20 text-cyan-300 border-cyan-400 font-bold')
                  : (isLight ? 'text-slate-700 hover:text-cyan-700 bg-slate-100 border-slate-200 hover:bg-slate-200' : 'text-neutral-300 hover:text-cyan-300 bg-[#1a1c24] border-[#2b2e3a]')
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-cyan-500 shrink-0" />
              <span>Chuồng Vắt Sữa (Mâm xoay 72)</span>
            </button>

            <button
              onClick={() => {
                setActiveBarnCategoryFilter('special');
                if (onDispatchAction) onDispatchAction('Lọc khu Cách Ly & Y Tế Điều Trị T-02');
              }}
              className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                activeBarnCategoryFilter === 'special'
                  ? (isLight ? 'bg-rose-100 text-rose-800 border-rose-400 font-bold' : 'bg-rose-500/20 text-rose-300 border-rose-400 font-bold')
                  : (isLight ? 'text-slate-700 hover:text-rose-700 bg-slate-100 border-slate-200 hover:bg-slate-200' : 'text-neutral-300 hover:text-rose-300 bg-[#1a1c24] border-[#2b2e3a]')
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
              <span>Cách Ly / Y Tế ({barnStats.special.cows} con)</span>
            </button>
          </div>

          {/* Nút thao tác bên phải */}
          <div className="flex items-center gap-2 ml-auto">
            <button
              onClick={() => setIsBarnManagerOpen(true)}
              className={`px-3 py-1 rounded-lg border text-xs font-mono font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs hover:scale-[1.02] ${
                isLight ? "bg-amber-100 hover:bg-amber-200 border-amber-300 text-amber-800" : "bg-amber-500/20 hover:bg-amber-500/30 border-amber-500/40 text-amber-300"
              }`}
              title="Thêm bớt chuồng nuôi và chuồng vắt sữa"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Thêm / Bớt Chuồng</span>
            </button>

            <button
              onClick={() => {
                setShowAnalyticsCharts(prev => {
                  const next = !prev;
                  if (onDispatchAction) {
                    onDispatchAction(next ? 'Đã mở rộng 2 khung biểu đồ phân tích AI' : 'Đã thu gọn biểu đồ để tối ưu không gian làm việc');
                  }
                  return next;
                });
              }}
              className={`px-3 py-1 rounded-lg transition flex items-center gap-1.5 cursor-pointer text-xs font-mono border ${
                showAnalyticsCharts
                  ? (isLight ? 'bg-slate-900 text-white border-slate-900 font-bold shadow-xs' : 'bg-white text-black border-white font-bold shadow-sm')
                  : (isLight ? 'bg-slate-100 text-slate-700 hover:text-slate-900 hover:bg-slate-200 border-slate-300' : 'bg-[#1a1c24] text-neutral-300 hover:text-white border-[#2b2e3a]')
              }`}
              title="Ẩn hoặc hiện 2 biểu đồ phân tích để tiết kiệm diện tích"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Biểu Đồ</span>
              {showAnalyticsCharts ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={handleJumpToHousingBarn}
              className={`px-3 py-1 rounded-lg ${isLight ? "bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-2xs" : "bg-[#1a1c24] hover:bg-[#252834] border-[#2b2e3a] text-white"} text-xs font-medium transition flex items-center gap-1.5 cursor-pointer shadow-sm`}
              title="Chuyển đến sơ đồ camera chuồng nuôi"
            >
              <Video className={`w-3.5 h-3.5 ${isLight ? "text-slate-700" : "text-white"}`} />
              <span className="hidden sm:inline">Sơ Đồ 166m</span>
              <ArrowUpRight className={`w-3.5 h-3.5 ${isLight ? "text-slate-400" : "text-neutral-400"}`} />
            </button>
          </div>
        </div>

        {/* Hàng 2: Danh Sách Từng Chuồng (Tinh Gọn, Chấm Màu Phân Biệt Rõ) */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs py-0.5 scrollbar-none flex-nowrap">
          {displayedBarns.map((barn) => {
            const isSelected = selectedBarnId === barn.id;
            const count = barnAlertCounts[barn.id] || 0;
            const isHousing = barn.category === 'housing';
            const isMilking = barn.category === 'milking';

            return (
              <button
                key={barn.id}
                onClick={() => handleSelectBarn(barn.id)}
                className={`px-3 py-1.5 rounded-lg transition flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 border ${
                  isSelected
                    ? (isLight ? 'bg-slate-900 text-white border-slate-900 font-bold shadow-xs' : 'bg-white text-black border-white font-bold shadow-md')
                    : (isLight ? 'text-slate-700 hover:text-slate-900 bg-slate-50 border-slate-200 hover:bg-slate-100' : 'text-neutral-200 hover:text-white bg-[#171922] border-[#252834] hover:bg-[#1f222e]')
                }`}
              >
                {/* Chấm tròn phân biệt loại chuồng */}
                <span className={`w-2 h-2 rounded-full shrink-0 ${
                  isHousing ? 'bg-emerald-500' : isMilking ? 'bg-cyan-500' : 'bg-rose-500'
                }`} />

                <span className="font-semibold text-xs">{barn.shortCode}</span>

                {count > 0 ? (
                  <span className={`px-1.5 py-0.2 rounded-full text-xs font-semibold font-mono tabular-nums border ${
                    isLight ? "bg-rose-100 text-rose-700 border-rose-300" : "bg-rose-500/20 text-rose-400 border border-rose-500/40"
                  }`}>
                    {count}
                  </span>
                ) : (
                  <span className={`text-[11px] font-mono ${isSelected ? (isLight ? 'text-slate-200' : 'text-neutral-700') : (isLight ? 'text-slate-500' : 'text-neutral-400')}`}>
                    ({barn.cowCount})
                  </span>
                )}
              </button>
            );
          })}
        </div>

      </section>'''

if s5b_old in content:
    content = content.replace(s5b_old, s5b_new)
    print("Replaced section 5.B successfully")
else:
    print("Section 5.B target not found!")

# 2. Section 5.B.2 Bento Charts (Biểu đồ 1 & 2)
# Update Chart 1 container
chart1_old = '<div className="flex flex-col justify-between gap-3 p-4 rounded-xl bg-[#12141a] border border-[#242832] h-full shadow-sm">'
chart1_new = '<div className={`flex flex-col justify-between gap-3 p-4 rounded-xl border h-full shadow-2xs ${isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#12141a] border-[#242832] text-white"}`}'

# Update Chart 1 header
chart1_head_old = '<span className="font-bold text-sm text-white">Quy Mô & Công Suất Từng Chuồng</span>'
chart1_head_new = '<span className={`font-bold text-sm ${isLight ? "text-slate-900" : "text-white"}`}>Quy Mô & Công Suất Từng Chuồng</span>'

chart1_head_sub_old = '<span className="font-mono text-xs text-neutral-400">'
chart1_head_sub_new = '<span className={`font-mono text-xs ${isLight ? "text-slate-500" : "text-neutral-400"}`}>\n                    Tổng: <strong className={isLight ? "text-slate-900" : "text-white"}>{barnStats.totalCows.toLocaleString()}</strong>'
# Note: we can use targeted replace for chart 1 header line:
chart1_full_head_old = '''                  <span className="font-mono text-xs text-neutral-400">
                    Tổng: <strong className="text-white">{barnStats.totalCows.toLocaleString()}</strong> / {barnStats.totalCapacity.toLocaleString()} con ({barnStats.occupancyPercent}%)
                  </span>'''
chart1_full_head_new = '''                  <span className={`font-mono text-xs ${isLight ? "text-slate-500" : "text-neutral-400"}`}>
                    Tổng: <strong className={isLight ? "text-slate-900" : "text-white"}>{barnStats.totalCows.toLocaleString()}</strong> / {barnStats.totalCapacity.toLocaleString()} con ({barnStats.occupancyPercent}%)
                  </span>'''

# Update Chart 2 container
chart2_old = '<div className="flex flex-col justify-between gap-3 p-4 rounded-xl bg-[#12141a] border border-[#242832] h-full shadow-sm">'
chart2_new = '<div className={`flex flex-col justify-between gap-3 p-4 rounded-xl border h-full shadow-2xs ${isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#12141a] border-[#242832] text-white"}`}'

chart2_head_old = '<span className="font-bold text-sm text-white">Diễn Biến Cảnh Báo AI 24h</span>'
chart2_head_new = '<span className={`font-bold text-sm ${isLight ? "text-slate-900" : "text-white"}`}>Diễn Biến Cảnh Báo AI 24h</span>'

# Update Chart 2 footer metrics
chart2_metrics_old = '''              {/* Footer Metrics (Nhảy Số Tương Ứng Theo Chuồng) */}
              <div className="pt-2 border-t border-white/5 grid grid-cols-4 gap-2 text-center font-mono">
                <div className="p-1.5 rounded bg-white/5 border border-white/5">
                  <div className="text-[10px] text-neutral-400">TỔNG 24H</div>
                  <div className="text-white font-bold text-xs">{active24hData.total} ca</div>
                </div>
                <div className="p-1.5 rounded bg-rose-500/10 border border-rose-500/20">
                  <div className="text-[10px] text-rose-400">ĐAU MÓNG (SPRECHER)</div>
                  <div className="text-rose-400 font-bold text-xs">{active24hData.lameness} ca</div>
                </div>
                <div className="p-1.5 rounded bg-amber-500/10 border border-amber-500/20">
                  <div className="text-[10px] text-amber-300">ĐỘNG DỤC (NHẢY)</div>
                  <div className="text-amber-300 font-bold text-xs">{active24hData.estrus} ca</div>
                </div>
                <div className="p-1.5 rounded bg-cyan-500/10 border border-cyan-500/20">
                  <div className="text-[10px] text-cyan-400">SỐT & MÁNG (TMR)</div>
                  <div className="text-cyan-400 font-bold text-xs">{active24hData.fever} ca</div>
                </div>
              </div>'''

chart2_metrics_new = '''              {/* Footer Metrics (Nhảy Số Tương Ứng Theo Chuồng) */}
              <div className={`pt-2 border-t ${isLight ? "border-slate-200" : "border-white/5"} grid grid-cols-4 gap-2 text-center font-mono`}>
                <div className={`p-1.5 rounded border ${isLight ? "bg-slate-100 border-slate-200" : "bg-white/5 border-white/5"}`}>
                  <div className={`text-[10px] ${isLight ? "text-slate-500" : "text-neutral-400"}`}>TỔNG 24H</div>
                  <div className={`font-bold text-xs ${isLight ? "text-slate-900" : "text-white"}`}>{active24hData.total} ca</div>
                </div>
                <div className={`p-1.5 rounded border ${isLight ? "bg-rose-50 border-rose-200" : "bg-rose-500/10 border-rose-500/20"}`}>
                  <div className={`text-[10px] ${isLight ? "text-rose-700 font-semibold" : "text-rose-400"}`}>ĐAU MÓNG (SPRECHER)</div>
                  <div className={`font-bold text-xs ${isLight ? "text-rose-700" : "text-rose-400"}`}>{active24hData.lameness} ca</div>
                </div>
                <div className={`p-1.5 rounded border ${isLight ? "bg-amber-50 border-amber-200" : "bg-amber-500/10 border-amber-500/20"}`}>
                  <div className={`text-[10px] ${isLight ? "text-amber-700 font-semibold" : "text-amber-300"}`}>ĐỘNG DỤC (NHẢY)</div>
                  <div className={`font-bold text-xs ${isLight ? "text-amber-700" : "text-amber-300"}`}>{active24hData.estrus} ca</div>
                </div>
                <div className={`p-1.5 rounded border ${isLight ? "bg-cyan-50 border-cyan-200" : "bg-cyan-500/10 border-cyan-500/20"}`}>
                  <div className={`text-[10px] ${isLight ? "text-cyan-700 font-semibold" : "text-cyan-400"}`}>SỐT & MÁNG (TMR)</div>
                  <div className={`font-bold text-xs ${isLight ? "text-cyan-700" : "text-cyan-400"}`}>{active24hData.fever} ca</div>
                </div>
              </div>'''

# Summary strip
summary_strip_old = '''          {/* DẢI TÓM TẮT CHỈ SỐ THỊ GIÁC AI TINH GỌN */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 p-2.5 rounded-xl bg-[#12141a] border border-[#242832] text-xs font-mono shadow-sm">
            <div className="flex items-center justify-between p-2 rounded-lg bg-white/5">
              <span className="text-neutral-400">Thẻ Tai OCR:</span>
              <strong className="text-emerald-400">99.4% (1,829/1,840)</strong>
            </div>
            <div className="flex items-center justify-between p-2 rounded-lg bg-white/5">
              <span className="text-neutral-400">Què Móng Đàn:</span>
              <strong className="text-rose-400">0.6% (11 ca cảnh báo)</strong>
            </div>
            <div className="flex items-center justify-between p-2 rounded-lg bg-white/5">
              <span className="text-neutral-400">Cửa Sổ Phối Giống:</span>
              <strong className="text-amber-300">14h - 18h Hôm nay</strong>
            </div>
            <div className="flex items-center justify-between p-2 rounded-lg bg-white/5">
              <span className="text-neutral-400">Camera FLIR Nhiệt:</span>
              <strong className="text-yellow-300">2 ca nghi sốt</strong>
            </div>
          </div>'''

summary_strip_new = '''          {/* DẢI TÓM TẮT CHỈ SỐ THỊ GIÁC AI TINH GỌN */}
          <div className={`grid grid-cols-2 md:grid-cols-4 gap-2 p-2.5 rounded-xl border text-xs font-mono shadow-2xs ${isLight ? "bg-white border-slate-200" : "bg-[#12141a] border-[#242832]"}`}>
            <div className={`flex items-center justify-between p-2 rounded-lg ${isLight ? "bg-slate-50 text-slate-700 border border-slate-200/60" : "bg-white/5 text-neutral-300"}`}>
              <span className={isLight ? "text-slate-500" : "text-neutral-400"}>Thẻ Tai OCR:</span>
              <strong className="text-emerald-600 font-bold">99.4% (1,829/1,840)</strong>
            </div>
            <div className={`flex items-center justify-between p-2 rounded-lg ${isLight ? "bg-slate-50 text-slate-700 border border-slate-200/60" : "bg-white/5 text-neutral-300"}`}>
              <span className={isLight ? "text-slate-500" : "text-neutral-400"}>Què Móng Đàn:</span>
              <strong className="text-rose-600 font-bold">0.6% (11 ca)</strong>
            </div>
            <div className={`flex items-center justify-between p-2 rounded-lg ${isLight ? "bg-slate-50 text-slate-700 border border-slate-200/60" : "bg-white/5 text-neutral-300"}`}>
              <span className={isLight ? "text-slate-500" : "text-neutral-400"}>Cửa Sổ Phối Giống:</span>
              <strong className="text-amber-600 font-bold">14h - 18h Hôm nay</strong>
            </div>
            <div className={`flex items-center justify-between p-2 rounded-lg ${isLight ? "bg-slate-50 text-slate-700 border border-slate-200/60" : "bg-white/5 text-neutral-300"}`}>
              <span className={isLight ? "text-slate-500" : "text-neutral-400"}>Camera FLIR Nhiệt:</span>
              <strong className="text-amber-600 font-bold">2 ca nghi sốt</strong>
            </div>
          </div>'''

content = content.replace(chart1_old, chart1_new, 1)
content = content.replace(chart1_head_old, chart1_head_new, 1)
content = content.replace(chart1_full_head_old, chart1_full_head_new, 1)
content = content.replace(chart2_old, chart2_new, 1)
content = content.replace(chart2_head_old, chart2_head_new, 1)
content = content.replace(chart2_metrics_old, chart2_metrics_new, 1)
content = content.replace(summary_strip_old, summary_strip_new, 1)

# 3. Section 5.C: Clinical Queue
queue_container_old = '''        {/* ======================================================================= */}
        {/* 5.C. CLINICAL QUEUE (LEFT COLUMN - 7 COLS)                              */}
        {/* ======================================================================= */}
        <section 
          style={{ minHeight: `${queueHeight}px` }}
          className="lg:col-span-7 flex flex-col rounded-xl bg-[#141414] border border-[#242424] p-3 gap-2 overflow-hidden flex-1 transition-[min-height] duration-75 relative"
        >'''

queue_container_new = '''        {/* ======================================================================= */}
        {/* 5.C. CLINICAL QUEUE (LEFT COLUMN - 7 COLS)                              */}
        {/* ======================================================================= */}
        <section 
          style={{ minHeight: `${queueHeight}px` }}
          className={`lg:col-span-7 flex flex-col rounded-xl border p-3 gap-2 overflow-hidden flex-1 transition-[min-height] duration-75 relative shadow-2xs ${
            isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#141414] border-[#242424] text-neutral-200"
          }`}
        >'''

queue_head_old = '''          {/* Header & Sub-category Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between pb-2 border-b border-[#242424] gap-2">
            <div className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-white" />
              <span className="font-semibold text-white text-xs">Hàng Đợi Ca Bệnh</span>
              <span className="px-1.5 py-0.2 rounded-full bg-[#202020] text-neutral-300 text-[11px] font-mono">
                {filteredAlerts.length}
              </span>
            </div>'''

queue_head_new = '''          {/* Header & Sub-category Filter Tabs */}
          <div className={`flex flex-wrap items-center justify-between pb-2 border-b gap-2 ${isLight ? "border-slate-200" : "border-[#242424]"}`}>
            <div className="flex items-center gap-1.5">
              <Activity className={`w-3.5 h-3.5 ${isLight ? "text-slate-800" : "text-white"}`} />
              <span className={`font-semibold text-xs ${isLight ? "text-slate-900" : "text-white"}`}>Hàng Đợi Ca Bệnh</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[11px] font-mono ${isLight ? "bg-slate-100 text-slate-700 border border-slate-200" : "bg-[#202020] text-neutral-300"}`}>
                {filteredAlerts.length}
              </span>
            </div>'''

queue_search_old = '''            <input
              type="text"
              placeholder="Tra cứu thẻ tai hoặc vị trí (VD: 8842, 7612)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#0e0e0e] border border-[#2a2a2a] rounded-md pl-8 pr-7 py-1 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-neutral-400 transition font-mono"
            />'''

queue_search_new = '''            <input
              type="text"
              placeholder="Tra cứu thẻ tai hoặc vị trí (VD: 8842, 7612)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full rounded-md pl-8 pr-7 py-1 text-xs transition font-mono focus:outline-none border ${
                isLight
                  ? "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-slate-400"
                  : "bg-[#0e0e0e] border-[#2a2a2a] text-white placeholder-neutral-500 focus:border-neutral-400"
              }`}
            />'''

# Queue card styling
queue_card_old = '''                    <div
                      key={item.id}
                      onClick={() => handleAlertItemClick(item)}
                      className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                        isSelected
                          ? 'bg-[#1e2026] border-[#444854] text-white'
                          : isResolved
                            ? 'bg-[#101114] border-[#1d1f24] text-neutral-500 opacity-60'
                            : 'bg-[#15161a] hover:bg-[#1a1c21] border-[#25272e] hover:border-[#383a42] text-neutral-200'
                      }`}
                    >'''

queue_card_new = '''                    <div
                      key={item.id}
                      onClick={() => handleAlertItemClick(item)}
                      className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                        isSelected
                          ? isLight ? 'bg-emerald-50/90 border-emerald-400 text-slate-900 shadow-sm' : 'bg-[#1e2026] border-[#444854] text-white'
                          : isResolved
                            ? isLight ? 'bg-slate-50 border-slate-200 text-slate-400 opacity-60' : 'bg-[#101114] border-[#1d1f24] text-neutral-500 opacity-60'
                            : isLight ? 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-800 shadow-2xs' : 'bg-[#15161a] hover:bg-[#1a1c21] border-[#25272e] hover:border-[#383a42] text-neutral-200'
                      }`}
                    >'''

queue_cow_id_old = '''                          {/* Cow ID */}
                          <span className="font-bold font-mono text-white text-xs tabular-nums tracking-tight flex items-center gap-1">
                            {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            #{item.cowId}
                          </span>'''

queue_cow_id_new = '''                          {/* Cow ID */}
                          <span className={`font-bold font-mono text-xs tabular-nums tracking-tight flex items-center gap-1 ${isLight ? "text-slate-900" : "text-white"}`}>
                            {isSelected && <span className={`w-1.5 h-1.5 rounded-full ${isLight ? "bg-emerald-600" : "bg-white"}`} />}
                            #{item.cowId}
                          </span>'''

queue_title_old = '''                      {/* Middle: Clinical Finding */}
                      <div className="text-xs text-neutral-200 font-medium leading-snug">
                        {item.title}
                      </div>'''

queue_title_new = '''                      {/* Middle: Clinical Finding */}
                      <div className={`text-xs font-medium leading-snug ${isLight ? "text-slate-800" : "text-neutral-200"}`}>
                        {item.title}
                      </div>'''

content = content.replace(queue_container_old, queue_container_new, 1)
content = content.replace(queue_head_old, queue_head_new, 1)
content = content.replace(queue_search_old, queue_search_new, 1)
content = content.replace(queue_card_old, queue_card_new, 1)
content = content.replace(queue_cow_id_old, queue_cow_id_new, 1)
content = content.replace(queue_title_old, queue_title_new, 1)

# 4. Section 5.D: AI Event Stream & Card 2
event_stream_card1_old = '''          <div className="flex flex-col rounded-xl bg-[#141414] border border-[#242424] p-3 gap-2.5 flex-1 min-h-[380px]">
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-[#242424]">
              <div className="flex items-center gap-2">
                <Radio className="w-3.5 h-3.5 text-neutral-300" />
                <h3 className="text-xs font-bold text-white tracking-wide uppercase font-mono">
                  Nhật Ký Sự Kiện AI (Live Feed)
                </h3>'''

event_stream_card1_new = '''          <div className={`flex flex-col rounded-xl border p-3 gap-2.5 flex-1 min-h-[380px] shadow-2xs ${
            isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#141414] border-[#242424] text-white"
          }`}>
            {/* Header */}
            <div className={`flex items-center justify-between pb-2 border-b ${isLight ? "border-slate-200" : "border-[#242424]"}`}>
              <div className="flex items-center gap-2">
                <Radio className={`w-3.5 h-3.5 ${isLight ? "text-slate-600" : "text-neutral-300"}`} />
                <h3 className={`text-xs font-bold tracking-wide uppercase font-mono ${isLight ? "text-slate-900" : "text-white"}`}>
                  Nhật Ký Sự Kiện AI (Live Feed)
                </h3>'''

event_log_item_old = '''                <div
                  key={evt.id}
                  className="p-2 rounded-lg bg-[#181818] border border-[#242424] hover:border-[#383838] transition flex items-start justify-between gap-2.5 text-xs leading-relaxed group"
                >'''

event_log_item_new = '''                <div
                  key={evt.id}
                  className={`p-2 rounded-lg border transition flex items-start justify-between gap-2.5 text-xs leading-relaxed group ${
                    isLight ? "bg-slate-50 hover:bg-slate-100 border-slate-200 hover:border-slate-300 text-slate-800" : "bg-[#181818] border-[#242424] hover:border-[#383838] text-white"
                  }`}
                >'''

edge_card2_old = '''          {/* CARD 2: EDGE AI & CAMERA INFRASTRUCTURE HEALTH STATUS                 */}
          {/* ===================================================================== */}
          <div className="rounded-xl bg-[#141414] border border-[#242424] p-3 flex flex-col gap-2.5 shrink-0">
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-[#242424]">
              <div className="flex items-center gap-2">
                <Activity className="w-3.5 h-3.5 text-neutral-300" />
                <h3 className="text-xs font-bold text-white tracking-wide uppercase font-mono">
                  Hạ Tầng Giám Sát & Cụm Edge AI
                </h3>
              </div>'''

edge_card2_new = '''          {/* CARD 2: EDGE AI & CAMERA INFRASTRUCTURE HEALTH STATUS                 */}
          {/* ===================================================================== */}
          <div className={`rounded-xl border p-3 flex flex-col gap-2.5 shrink-0 shadow-2xs ${
            isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#141414] border-[#242424] text-white"
          }`}>
            {/* Header */}
            <div className={`flex items-center justify-between pb-2 border-b ${isLight ? "border-slate-200" : "border-[#242424]"}`}>
              <div className="flex items-center gap-2">
                <Activity className={`w-3.5 h-3.5 ${isLight ? "text-slate-600" : "text-neutral-300"}`} />
                <h3 className={`text-xs font-bold tracking-wide uppercase font-mono ${isLight ? "text-slate-900" : "text-white"}`}>
                  Hạ Tầng Giám Sát & Cụm Edge AI
                </h3>
              </div>'''

edge_tiles_old = '''            {/* 4 Status Metric Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
              <div className="p-2 rounded-lg bg-[#181818] border border-[#242424] flex flex-col justify-between gap-1">
                <span className="text-[11px] text-neutral-400 font-sans">Camera RTSP</span>
                <span className="text-sm font-bold text-emerald-400 tabular-nums">24 / 24</span>
                <span className="text-[11px] text-neutral-400">100% Hoạt động</span>
              </div>

              <div className="p-2 rounded-lg bg-[#181818] border border-[#242424] flex flex-col justify-between gap-1">
                <span className="text-[11px] text-neutral-400 font-sans">Độ trễ Edge AI</span>
                <span className="text-sm font-bold text-white tabular-nums">24 ms</span>
                <span className="text-[11px] text-neutral-400">Jetson Orin AGX</span>
              </div>

              <div className="p-2 rounded-lg bg-[#181818] border border-[#242424] flex flex-col justify-between gap-1">
                <span className="text-[11px] text-neutral-400 font-sans">Tải Cụm AI</span>
                <span className="text-sm font-bold text-white tabular-nums">42% GPU</span>
                <span className="text-[11px] text-neutral-400">4 Cụm Server</span>
              </div>

              <div className="p-2 rounded-lg bg-[#181818] border border-[#242424] flex flex-col justify-between gap-1">
                <span className="text-[11px] text-neutral-400 font-sans">Cổng Phân Loại</span>
                <span className="text-sm font-bold text-emerald-400">Sẵn sàng</span>
                <span className="text-[11px] text-neutral-400">Smart Gate PLC</span>
              </div>
            </div>'''

edge_tiles_new = '''            {/* 4 Status Metric Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
              <div className={`p-2 rounded-lg border flex flex-col justify-between gap-1 ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#181818] border-[#242424]"}`}>
                <span className={`text-[11px] font-sans ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Camera RTSP</span>
                <span className="text-sm font-bold text-emerald-600 tabular-nums">24 / 24</span>
                <span className={`text-[11px] ${isLight ? "text-slate-500" : "text-neutral-400"}`}>100% Hoạt động</span>
              </div>

              <div className={`p-2 rounded-lg border flex flex-col justify-between gap-1 ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#181818] border-[#242424]"}`}>
                <span className={`text-[11px] font-sans ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Độ trễ Edge AI</span>
                <span className={`text-sm font-bold tabular-nums ${isLight ? "text-slate-900" : "text-white"}`}>24 ms</span>
                <span className={`text-[11px] ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Jetson Orin AGX</span>
              </div>

              <div className={`p-2 rounded-lg border flex flex-col justify-between gap-1 ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#181818] border-[#242424]"}`}>
                <span className={`text-[11px] font-sans ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Tải Cụm AI</span>
                <span className={`text-sm font-bold tabular-nums ${isLight ? "text-slate-900" : "text-white"}`}>42% GPU</span>
                <span className={`text-[11px] ${isLight ? "text-slate-500" : "text-neutral-400"}`}>4 Cụm Server</span>
              </div>

              <div className={`p-2 rounded-lg border flex flex-col justify-between gap-1 ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#181818] border-[#242424]"}`}>
                <span className={`text-[11px] font-sans ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Cổng Phân Loại</span>
                <span className="text-sm font-bold text-emerald-600">Sẵn sàng</span>
                <span className={`text-[11px] ${isLight ? "text-slate-500" : "text-neutral-400"}`}>Smart Gate PLC</span>
              </div>
            </div>'''

content = content.replace(event_stream_card1_old, event_stream_card1_new, 1)
content = content.replace(event_log_item_old, event_log_item_new, 1)
content = content.replace(edge_card2_old, edge_card2_new, 1)
content = content.replace(edge_tiles_old, edge_tiles_new, 1)

open(path, 'w', encoding='utf-8').write(content)
print("Finished updating OverviewView.tsx")

