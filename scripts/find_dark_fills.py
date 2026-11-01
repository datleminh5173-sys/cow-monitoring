# -*- coding: utf-8 -*-
with open('web/src/components/BarnOverview.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

dark_fills = ['#0', '#1', '#2', '#3']
for i, line in enumerate(lines):
    for df in dark_fills:
        if f'fill="{df}' in line and 'isLight' not in line:
            print(f"{i+1}: {line.strip()[:90]}")
