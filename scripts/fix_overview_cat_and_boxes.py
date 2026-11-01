with open(r'web/src/components/OverviewView.tsx', 'r', encoding='utf-8') as f:
    c = f.read()

# 4 summary boxes
old_box = '<div className="p-1 rounded border border-[#28292f] bg-[#666666]/20 text-white shadow-2xs">'
new_box = '<div className={`p-1 rounded border shadow-2xs ${isLight ? "border-slate-200 bg-white text-slate-800" : "border-[#28292f] bg-[#666666]/20 text-white"}`}>\n'
c = c.replace(old_box, new_box)

# Category filter pills
old_cat = """                    className={`px-2 py-0.5 rounded-md transition cursor-pointer text-[11px] border ${
                      selectedCategory === cat.id
                        ? 'bg-[#363636] text-white font-bold border border-[#838B83] shadow-sm'
                        : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#28292f] shadow-sm'
                    }`}"""
new_cat = """                    className={`px-2 py-0.5 rounded-md transition cursor-pointer text-[11px] border ${
                      selectedCategory === cat.id
                        ? (isLight ? 'bg-slate-900 text-white font-bold border-slate-900 shadow-sm' : 'bg-[#363636] text-white font-bold border border-[#838B83] shadow-sm')
                        : (isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-sm' : 'bg-[#666666] hover:bg-[#838B83] text-white border border-[#28292f] shadow-sm')
                    }`}"""
c = c.replace(old_cat, new_cat)

with open(r'web/src/components/OverviewView.tsx', 'w', encoding='utf-8') as f:
    f.write(c)

print("OverviewView: 4 summary boxes & category pills fixed!")
