# -*- coding: utf-8 -*-
import os

# 1. FIX SidebarDrawer.tsx
file_sidebar = r'web/src/components/SidebarDrawer.tsx'
with open(file_sidebar, 'r', encoding='utf-8') as f:
    s = f.read()

old_badge_sb = ": 'bg-[#363636] text-neutral-300 border border-[#666666]'"
new_badge_sb = ": (isLight ? 'bg-slate-100 text-slate-700 border border-slate-200' : 'bg-[#363636] text-neutral-300 border border-[#666666]')"
if old_badge_sb in s:
    s = s.replace(old_badge_sb, new_badge_sb)
    print("SidebarDrawer: badge fixed")
else:
    print("SidebarDrawer: old_badge_sb not found")

with open(file_sidebar, 'w', encoding='utf-8') as f:
    f.write(s)


# 2. FIX Header.tsx
file_header = r'web/src/components/Header.tsx'
with open(file_header, 'r', encoding='utf-8') as f:
    h = f.read()

h = h.replace('<Settings className="w-4 h-4 text-white" />', '<Settings className={`w-4 h-4 ${isLight ? "text-slate-700" : "text-white"}`} />')
h = h.replace('<Bell className="w-4 h-4 text-white" />', '<Bell className={`w-4 h-4 ${isLight ? "text-slate-700" : "text-white"}`} />')
h = h.replace('<User className="w-4 h-4 text-white" />', '<User className={`w-4 h-4 ${isLight ? "text-slate-700" : "text-white"}`} />')

with open(file_header, 'w', encoding='utf-8') as f:
    f.write(h)
print("Header: icons text color in light mode fixed")


# 3. FIX OverviewView.tsx
file_overview = r'web/src/components/OverviewView.tsx'
with open(file_overview, 'r', encoding='utf-8') as f:
    ov = f.read()

# Barn matrix ALL button
ov = ov.replace(
    """              selectedBarnId === 'ALL'
                ? 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-sm'
                : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#666666] shadow-sm'""",
    """              selectedBarnId === 'ALL'
                ? (isLight ? 'bg-slate-900 text-white font-bold border-slate-900 shadow-sm' : 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-sm')
                : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-sm' : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#666666] shadow-sm')"""
)

# Barn matrix item buttons
ov = ov.replace(
    """                  isSelected
                    ? 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-sm'
                    : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#666666] shadow-sm'""",
    """                  isSelected
                    ? (isLight ? 'bg-slate-900 text-white font-bold border-slate-900 shadow-sm' : 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-sm')
                    : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-sm' : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#666666] shadow-sm')"""
)

# Biểu Đồ Số Lượng & Xu Hướng button
ov = ov.replace(
    """              showAnalyticsCharts
                ? 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-sm'
                : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#666666] shadow-sm'""",
    """              showAnalyticsCharts
                ? (isLight ? 'bg-slate-900 text-white font-bold border-slate-900 shadow-sm' : 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-sm')
                : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-sm' : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#666666] shadow-sm')"""
)

# Sơ Đồ Chuồng Nuôi (166m) button
ov = ov.replace(
    """className="px-3 py-1 rounded-md border border-[#666666] bg-[#666666] hover:bg-[#838B83] text-white text-xs font-medium transition flex items-center gap-1.5 cursor-pointer shadow-sm\"""",
    """className={`px-3 py-1 rounded-md text-xs font-medium transition flex items-center gap-1.5 cursor-pointer shadow-sm border ${isLight ? "bg-white hover:bg-slate-100 text-slate-700 border-slate-300" : "border-[#666666] bg-[#666666] hover:bg-[#838B83] text-white"}`}"""
)

# Giải thích button
ov = ov.replace(
    """                    showChartExplanation
                      ? 'bg-amber-500 text-white border-amber-500 font-bold shadow-sm'
                      : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#666666] shadow-sm'""",
    """                    showChartExplanation
                      ? 'bg-amber-500 text-white border-amber-500 font-bold shadow-sm'
                      : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-sm' : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#666666] shadow-sm')"""
)

# Phóng to chart button
ov = ov.replace(
    """className="p-1 rounded border border-[#666666] bg-[#666666] hover:bg-[#838B83] text-white transition cursor-pointer shadow-sm\"""",
    """className={`p-1 rounded transition cursor-pointer shadow-sm border ${isLight ? "bg-white hover:bg-slate-100 text-slate-700 border-slate-300" : "border-[#666666] bg-[#666666] hover:bg-[#838B83] text-white"}`}"""
)

# 4 summary boxes under 24h chart
old_summary_box = '<div className="p-1 rounded border border-[#666666] bg-[#666666]/20 text-white shadow-2xs">'
new_summary_box = '<div className={`p-1 rounded border shadow-2xs ${isLight ? "border-slate-200 bg-white text-slate-800" : "border-[#666666] bg-[#666666]/20 text-white"}`}>\n'
ov = ov.replace(old_summary_box, new_summary_box)

# Category filter pills: Tất cả, Đau móng, Ăn & Sốt, Động dục
ov = ov.replace(
    """                      selectedCategory === cat.id
                        ? 'bg-[#363636] text-white font-bold border border-[#838B83] shadow-sm'
                        : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#666666] shadow-sm'""",
    """                      selectedCategory === cat.id
                        ? (isLight ? 'bg-slate-900 text-white font-bold border-slate-900 shadow-sm' : 'bg-[#363636] text-white font-bold border border-[#838B83] shadow-sm')
                        : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-sm' : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#666666] shadow-sm')"""
)

# Cards switcher
ov = ov.replace(
    """                  className={`p-1 rounded transition cursor-pointer ${
                    queueViewMode === 'cards'
                      ? 'bg-[#363636] text-white font-bold border border-[#838B83] shadow-sm'
                      : 'bg-[#666666] hover:bg-[#838B83] text-white'
                  }`}""",
    """                  className={`p-1 rounded transition cursor-pointer ${
                    queueViewMode === 'cards'
                      ? (isLight ? 'bg-white text-slate-900 font-bold border border-slate-300 shadow-sm' : 'bg-[#363636] text-white font-bold border border-[#838B83] shadow-sm')
                      : (isLight ? 'text-slate-600 hover:text-slate-900' : 'bg-[#666666] hover:bg-[#838B83] text-white')
                  }`}"""
)

# Table switcher
ov = ov.replace(
    """                  className={`p-1 rounded transition cursor-pointer ${
                    queueViewMode === 'table'
                      ? 'bg-[#363636] text-white font-bold border border-[#838B83] shadow-sm'
                      : 'bg-[#666666] hover:bg-[#838B83] text-white'
                  }`}""",
    """                  className={`p-1 rounded transition cursor-pointer ${
                    queueViewMode === 'table'
                      ? (isLight ? 'bg-white text-slate-900 font-bold border border-slate-300 shadow-sm' : 'bg-[#363636] text-white font-bold border border-[#838B83] shadow-sm')
                      : (isLight ? 'text-slate-600 hover:text-slate-900' : 'bg-[#666666] hover:bg-[#838B83] text-white')
                  }`}"""
)

with open(file_overview, 'w', encoding='utf-8') as f:
    f.write(ov)
print("OverviewView: light mode elements updated")


# 4. FIX BarnOverview.tsx
file_barn = r'web/src/components/BarnOverview.tsx'
with open(file_barn, 'r', encoding='utf-8') as f:
    b = f.read()

# Tuy chinh AI button
b = b.replace(
    """            <button
              onClick={() => setShowAiSettingsModal(true)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border border-[#666666] bg-[#363636] hover:bg-[#666666] hover:border-[#838B83] text-white flex items-center gap-1.5 shadow-sm"
              title="Mở cài đặt thị giác AI: Chế độ 4-in-1, Detect, Pose 16 khớp, Nguồn video thực tế & Siêu tham số"
            >""",
    """            <button
              onClick={() => setShowAiSettingsModal(true)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border flex items-center gap-1.5 shadow-sm ${
                isLight ? "bg-white hover:bg-slate-100 text-slate-800 border-slate-300" : "border-[#666666] bg-[#363636] hover:bg-[#666666] hover:border-[#838B83] text-white"
              }`}
              title="Mở cài đặt thị giác AI: Chế độ 4-in-1, Detect, Pose 16 khớp, Nguồn video thực tế & Siêu tham số"
            >"""
)

# Barn number / Shift selector buttons
b = b.replace(
    """                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer border-0 ${
                    barnNumber === num
                      ? 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-md'
                      : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#666666] shadow-sm hover:-translate-y-0.5'
                  }`}""",
    """                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                    barnNumber === num
                      ? (isLight ? 'bg-slate-900 text-white font-bold border-2 border-slate-900 shadow-md' : 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-md')
                      : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-sm hover:-translate-y-0.5' : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#666666] shadow-sm hover:-translate-y-0.5')
                  }`}"""
)

# CAD zone buttons
b = b.replace(
    """                    className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-medium transition-colors cursor-pointer border shrink-0 ${
                      isHovered
                        ? 'bg-[#333333] text-white border border-[#555555] shadow-sm'
                        : 'bg-[#666666] hover:bg-[#555555] text-white border border-[#666666] shadow-sm'
                    }`}""",
    """                    className={`px-2.5 py-0.5 rounded text-[11px] font-mono font-medium transition-colors cursor-pointer border shrink-0 ${
                      isHovered
                        ? (isLight ? 'bg-slate-200 text-slate-900 border-slate-400 shadow-sm' : 'bg-[#333333] text-white border border-[#555555] shadow-sm')
                        : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-sm' : 'bg-[#666666] hover:bg-[#555555] text-white border border-[#666666] shadow-sm')
                    }`}"""
)

# 3D & VIDEO THUC TE button
b = b.replace(
    """className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-all border border-[#666666] bg-[#666666] hover:bg-[#555555] text-white cursor-pointer flex items-center gap-1.5 shadow-sm\"""",
    """className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-sm border ${
      isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300' : 'border-[#666666] bg-[#666666] hover:bg-[#555555] text-white'
    }`}"""
)

# LUOI PHU 100% button
b = b.replace(
    """                  className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors border cursor-pointer ${
                    showAllCoverage
                      ? 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-sm'
                      : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#666666] shadow-sm'
                  }`}""",
    """                  className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors border cursor-pointer ${
                    showAllCoverage
                      ? (isLight ? 'bg-slate-900 text-white font-bold border-2 border-slate-900 shadow-sm' : 'bg-[#363636] text-white font-bold border-2 border-[#838B83] shadow-sm')
                      : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-sm' : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#666666] shadow-sm')
                  }`}"""
)

# Fit / zoom controls in CAD
b = b.replace(
    """<div className="flex items-center rounded border border-[#666666] bg-[#666666]/20 text-[10px] font-mono text-white">""",
    """<div className={`flex items-center rounded border text-[10px] font-mono ${
      isLight ? 'border-slate-300 bg-white text-slate-700' : 'border-[#666666] bg-[#666666]/20 text-white'
    }`}>"""
)

# Camera bar under Column 1
b = b.replace(
    """                    className={`px-2 py-1 rounded text-[11px] font-mono font-bold transition-all cursor-pointer border flex items-center gap-1 shrink-0 ${
                      isCurrent
                        ? 'bg-emerald-600 text-white border-emerald-400 font-bold shadow-sm'
                        : 'bg-[#666666] hover:bg-[#555555] text-white border border-[#777777] shadow-sm'
                    }`}""",
    """                    className={`px-2 py-1 rounded text-[11px] font-mono font-bold transition-all cursor-pointer border flex items-center gap-1 shrink-0 ${
                      isCurrent
                        ? 'bg-emerald-600 text-white border-emerald-400 font-bold shadow-sm'
                        : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-sm' : 'bg-[#666666] hover:bg-[#555555] text-white border border-[#777777] shadow-sm')
                    }`}"""
)

# Header Cot 3 (AI Chẩn Đoán)
b = b.replace(
    """            {/* Header Cột Phải */}
            <div className="px-3 py-2 border-b border-[#777777] bg-[#666666] text-white flex items-center justify-between shrink-0 shadow-xs">""",
    """            {/* Header Cột Phải */}
            <div className={`px-3 py-2 border-b flex items-center justify-between shrink-0 shadow-xs ${
              isLight ? 'bg-slate-100 border-slate-200 text-slate-900' : 'border-[#777777] bg-[#666666] text-white'
            }`}>"""
)

# Title inside Header Cot 3
b = b.replace(
    """                <span className="text-xs font-bold font-mono uppercase truncate text-white">
                  AI CHẨN ĐOÁN: MÃ""",
    """                <span className={`text-xs font-bold font-mono uppercase truncate ${isLight ? "text-slate-900" : "text-white"}`}>
                  AI CHẨN ĐOÁN: MÃ"""
)

# Footer bar under Column 3
b = b.replace(
    """<div className="p-2 border-t-2 border-[#666666] bg-[#666666]/15 flex items-center justify-between gap-2 shrink-0">""",
    """<div className={`p-2 border-t flex items-center justify-between gap-2 shrink-0 ${
      isLight ? 'border-slate-200 bg-slate-50 text-slate-800' : 'border-t-2 border-[#666666] bg-[#666666]/15 text-white'
    }`}>"""
)

# Button Ô T-02 under Column 3
b = b.replace(
    """className="py-1 px-2.5 rounded bg-[#666666] hover:bg-[#555555] text-white font-mono font-bold text-[10.5px] border border-[#666666] shadow-sm transition-all cursor-pointer whitespace-nowrap\"""",
    """className={`py-1 px-2.5 rounded font-mono font-bold text-[10.5px] border shadow-sm transition-all cursor-pointer whitespace-nowrap ${
      isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300' : 'bg-[#666666] hover:bg-[#555555] text-white border-[#666666]'
    }`}"""
)

with open(file_barn, 'w', encoding='utf-8') as f:
    f.write(b)
print("BarnOverview: light mode elements updated")


# 5. FIX CowHealthView.tsx
file_health = r'web/src/components/CowHealthView.tsx'
with open(file_health, 'r', encoding='utf-8') as f:
    ch = f.read()

# + Nhập Bò Mới button
ch = ch.replace(
    """className="px-3.5 py-2 rounded-lg bg-[#838B83] hover:bg-[#666666] text-white border border-[#838B83] font-bold text-xs font-mono flex items-center gap-1.5 cursor-pointer shadow-md transition-all hover:scale-[1.02]\"""",
    """className={`px-3.5 py-2 rounded-lg font-bold text-xs font-mono flex items-center gap-1.5 cursor-pointer shadow-md transition-all hover:scale-[1.02] border ${
      isLight ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600' : 'bg-[#838B83] hover:bg-[#666666] text-white border-[#838B83]'
    }`}"""
)

# + Giao Việc Mới button
ch = ch.replace(
    """className="px-2.5 py-1 rounded-md bg-[#666666] hover:bg-[#555555] text-white border border-[#777777] text-xs font-mono font-bold flex items-center gap-1 shadow-xs cursor-pointer transition-all\"""",
    """className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold flex items-center gap-1 shadow-xs cursor-pointer transition-all border ${
      isLight ? 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-xs' : 'bg-[#666666] hover:bg-[#555555] text-white border-[#777777]'
    }`}"""
)

# Lưu Ghi Chú button
ch = ch.replace(
    """                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-lg bg-[#838B83] hover:bg-[#666666] text-white border border-[#838B83] font-bold text-xs font-mono flex items-center gap-1.5 cursor-pointer shrink-0"
                      >""",
    """                      <button
                        type="submit"
                        className={`px-4 py-1.5 rounded-lg font-bold text-xs font-mono flex items-center gap-1.5 cursor-pointer shrink-0 border ${
                          isLight ? 'bg-slate-900 hover:bg-slate-800 text-white border-slate-900 shadow-sm' : 'bg-[#838B83] hover:bg-[#666666] text-white border-[#838B83]'
                        }`}
                      >"""
)

with open(file_health, 'w', encoding='utf-8') as f:
    f.write(ch)
print("CowHealthView: light mode elements updated")
