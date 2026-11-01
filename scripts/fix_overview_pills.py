with open(r'web/src/components/OverviewView.tsx', 'r', encoding='utf-8') as f:
    c = f.read()

# ALL button
c = c.replace(
    """            className={`px-3 py-1 rounded-md transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border ${
              selectedBarnId === 'ALL'
                ? 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-sm'
                : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#28292f] shadow-sm'
            }`}""",
    """            className={`px-3 py-1 rounded-md transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border ${
              selectedBarnId === 'ALL'
                ? (isLight ? 'bg-slate-900 text-white font-bold border-slate-900 shadow-sm' : 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-sm')
                : (isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300 shadow-sm' : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#28292f] shadow-sm')
            }`}"""
)

# Barn buttons
c = c.replace(
    """                className={`px-3 py-1 rounded-md transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border ${
                  isSelected
                    ? 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-sm'
                    : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#28292f] shadow-sm'
                }`}""",
    """                className={`px-3 py-1 rounded-md transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border ${
                  isSelected
                    ? (isLight ? 'bg-slate-900 text-white font-bold border-slate-900 shadow-sm' : 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-sm')
                    : (isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300 shadow-sm' : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#28292f] shadow-sm')
                }`}"""
)

# Biểu đồ toggle button
c = c.replace(
    """              showAnalyticsCharts
                ? 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-sm'
                : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#28292f] shadow-sm'""",
    """              showAnalyticsCharts
                ? (isLight ? 'bg-slate-900 text-white font-bold border-slate-900 shadow-sm' : 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-sm')
                : (isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300 shadow-sm' : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#28292f] shadow-sm')"""
)

# Sơ đồ chuồng nuôi 166m button
c = c.replace(
    """className="px-3 py-1 rounded-md border border-[#28292f] bg-[#666666] hover:bg-[#838B83] text-white text-xs font-medium transition flex items-center gap-1.5 cursor-pointer shadow-sm\"""",
    """className={`px-3 py-1 rounded-md text-xs font-medium transition flex items-center gap-1.5 cursor-pointer shadow-sm border ${isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300" : "border-[#28292f] bg-[#666666] hover:bg-[#838B83] text-white"}`}"""
)

with open(r'web/src/components/OverviewView.tsx', 'w', encoding='utf-8') as f:
    f.write(c)

print("OverviewView pills successfully updated!")
