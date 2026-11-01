const fs = require('fs');
let code = fs.readFileSync('web/src/components/OverviewView.tsx', 'utf8');

// Ensure isLight is defined in OverviewView
if (!code.includes('const isLight = theme === \'light\';')) {
  code = code.replace(
    /export default function OverviewView\(\{([\s\S]*?)\}: OverviewViewProps\) \{/,
    'export default function OverviewView({$1}: OverviewViewProps) {\n  const isLight = theme === \'light\';'
  );
}

// 1. Root container (line 746)
code = code.replace(
  'className="flex-1 flex flex-col h-full bg-[#0a0a0a] text-neutral-200 overflow-y-auto select-none font-sans px-4 py-3 lg:px-5 lg:py-3.5 gap-2.5 selection:bg-neutral-800 selection:text-white relative"',
  'className={`flex-1 flex flex-col h-full ${isLight ? "bg-[#f0f2f5] text-slate-800" : "bg-[#0a0a0a] text-neutral-200"} overflow-y-auto select-none font-sans px-4 py-3 lg:px-5 lg:py-3.5 gap-2.5 relative`}'
);

// 2. Executive Header (line 753)
code = code.replace(
  'className="text-xl font-bold tracking-tight text-white font-sans flex items-center gap-2"',
  'className={`text-xl font-bold tracking-tight ${isLight ? "text-slate-900" : "text-white"} font-sans flex items-center gap-2`}'
);

code = code.replace(
  'className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#161616] border border-[#2c2c2c] text-neutral-200"',
  'className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-md ${isLight ? "bg-white border-slate-200 shadow-2xs" : "bg-[#161616] border-[#2c2c2c] text-neutral-200"}`}'
);

// 3. Barn Selector Matrix Active button
code = code.replace(
  `activeBarnCategoryFilter === 'ALL' && selectedBarnId === 'ALL'
                  ? 'bg-white text-black border-white font-bold shadow-sm'
                  : 'text-neutral-300 hover:text-white bg-[#1a1c24] border-[#2b2e3a]'`,
  `activeBarnCategoryFilter === 'ALL' && selectedBarnId === 'ALL'
                  ? (isLight ? 'bg-slate-900 text-white border-slate-900 font-bold shadow-sm' : 'bg-white text-black border-white font-bold shadow-sm')
                  : (isLight ? 'text-slate-700 hover:text-slate-900 bg-white border-slate-200' : 'text-neutral-300 hover:text-white bg-[#1a1c24] border-[#2b2e3a]')`
);

// Biểu đồ Toggle button
code = code.replace(
  `showAnalyticsCharts
                  ? 'bg-white text-black border-white font-bold shadow-sm'
                  : 'bg-[#1a1c24] text-neutral-300 hover:text-white border-[#2b2e3a]'`,
  `showAnalyticsCharts
                  ? (isLight ? 'bg-slate-900 text-white border-slate-900 font-bold shadow-sm' : 'bg-white text-black border-white font-bold shadow-sm')
                  : (isLight ? 'bg-white text-slate-700 hover:text-slate-900 border-slate-200' : 'bg-[#1a1c24] text-neutral-300 hover:text-white border-[#2b2e3a]')`
);

// Jump to housing barn button
code = code.replace(
  'className="px-3 py-1 rounded-lg bg-[#1a1c24] hover:bg-[#252834] border border-[#2b2e3a] text-white text-xs font-medium transition flex items-center gap-1.5 cursor-pointer shadow-sm"',
  'className={`px-3 py-1 rounded-lg ${isLight ? "bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-2xs" : "bg-[#1a1c24] hover:bg-[#252834] border-[#2b2e3a] text-white"} text-xs font-medium transition flex items-center gap-1.5 cursor-pointer shadow-sm`}'
);

// Barn selector pill buttons (row 2)
code = code.replace(
  `isSelected
                    ? 'bg-white text-black border-white font-bold shadow-md'
                    : 'text-neutral-200 hover:text-white bg-[#171922] border-[#252834] hover:bg-[#1f222e]'`,
  `isSelected
                    ? (isLight ? 'bg-emerald-500 text-white border-emerald-500 font-bold shadow-sm' : 'bg-white text-black border-white font-bold shadow-md')
                    : (isLight ? 'text-slate-700 hover:text-slate-900 bg-white border-slate-200 hover:bg-slate-50' : 'text-neutral-200 hover:text-white bg-[#171922] border-[#252834] hover:bg-[#1f222e]')`
);

// 4. Clinical Queue Filter Pills
code = code.replace(
  `selectedCategory === cat.id
                        ? 'bg-white text-black border-white font-semibold shadow-sm'
                        : 'bg-[#1a1a1a] text-neutral-400 border-transparent hover:text-white hover:bg-[#222222]'`,
  `selectedCategory === cat.id
                        ? (isLight ? 'bg-slate-900 text-white border-slate-900 font-semibold shadow-sm' : 'bg-white text-black border-white font-semibold shadow-sm')
                        : (isLight ? 'bg-white text-slate-600 border-slate-200 hover:text-slate-900 hover:bg-slate-50' : 'bg-[#1a1a1a] text-neutral-400 border-transparent hover:text-white hover:bg-[#222222]')`
);

// View switcher cards / table buttons
code = code.replace(
  'className="flex items-center p-0.5 bg-[#0e0e0e] border border-[#262626] rounded-md text-[11px]"',
  'className={`flex items-center p-0.5 ${isLight ? "bg-slate-100 border-slate-200" : "bg-[#0e0e0e] border-[#262626]"} rounded-md text-[11px]`}'
);

code = code.replace(
  `queueViewMode === 'cards'
                      ? 'bg-[#262626] text-white shadow-sm'
                      : 'text-neutral-400 hover:text-white'`,
  `queueViewMode === 'cards'
                      ? (isLight ? 'bg-white text-slate-900 shadow-sm font-bold' : 'bg-[#262626] text-white shadow-sm')
                      : (isLight ? 'text-slate-500 hover:text-slate-900' : 'text-neutral-400 hover:text-white')`
);

code = code.replace(
  `queueViewMode === 'table'
                      ? 'bg-[#262626] text-white shadow-sm'
                      : 'text-neutral-400 hover:text-white'`,
  `queueViewMode === 'table'
                      ? (isLight ? 'bg-white text-slate-900 shadow-sm font-bold' : 'bg-[#262626] text-white shadow-sm')
                      : (isLight ? 'text-slate-500 hover:text-slate-900' : 'text-neutral-400 hover:text-white')`
);

// Quick height toggle button
code = code.replace(
  'className="flex items-center gap-1 px-2 py-1 rounded transition cursor-pointer text-[11px] font-mono text-neutral-300 hover:text-white bg-[#0e0e0e] border border-[#262626] hover:bg-[#1f1f1f]"',
  'className={`flex items-center gap-1 px-2 py-1 rounded transition cursor-pointer text-[11px] font-mono ${isLight ? "text-slate-700 hover:text-slate-900 bg-white border-slate-200 hover:bg-slate-50" : "text-neutral-300 hover:text-white bg-[#0e0e0e] border-[#262626] hover:bg-[#1f1f1f]"}`}'
);

fs.writeFileSync('web/src/components/OverviewView.tsx', code, 'utf8');
console.log('OverviewView.tsx polished for Light Mode!');

