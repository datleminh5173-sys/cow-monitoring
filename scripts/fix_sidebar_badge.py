with open(r'web/src/components/SidebarDrawer.tsx', 'r', encoding='utf-8') as f:
    c = f.read()

target = ": 'bg-[#18191d] text-neutral-400 border border-[#28292f]'"
replacement = ": (isLight ? 'bg-slate-100 text-slate-700 border border-slate-200' : 'bg-[#18191d] text-neutral-400 border border-[#28292f]')"

if target in c:
    c = c.replace(target, replacement)
    with open(r'web/src/components/SidebarDrawer.tsx', 'w', encoding='utf-8') as f:
        f.write(c)
    print("SUCCESS: SidebarDrawer badge updated!")
else:
    print("FAILED to find target in SidebarDrawer.tsx")
