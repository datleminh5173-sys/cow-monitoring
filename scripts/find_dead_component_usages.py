# -*- coding: utf-8 -*-
import os
import re
import sys

sys.stdout.reconfigure(encoding='utf-8')

dead_components = [
    'BulkMilkTankView', 'ClosedLoopProcessView', 'DraftingGateView',
    'FeedingCommandView', 'MultiBarnView', 'CalfBarnView',
    'ClinicalVideoReviewer', 'CommandPalette', 'CowProfileView',
    'DeviceManagerView', 'DeviceTopologyDiagram', 'EmergencyDrillModal',
    'FeedingAGVView', 'FooterTelemetry', 'MinimalDashboard',
    'PlcTicker', 'Sidebar', 'SmartCoolingView',
    'StandardCameraView', 'VetCommandView'
]

pattern = re.compile(r'from\s+[\'\"].*(' + '|'.join(dead_components) + r')[\'\"]')

found = []
for root, _, files in os.walk('web/src'):
    for f in files:
        if f.endswith('.tsx') or f.endswith('.ts'):
            path = os.path.join(root, f)
            # Skip checking the dead components themselves
            base = os.path.splitext(f)[0]
            if base in dead_components:
                continue
            with open(path, 'r', encoding='utf-8') as src:
                for line_no, line in enumerate(src, 1):
                    m = pattern.search(line)
                    if m:
                        found.append((path, line_no, line.strip()))

print(f"Total external usages of dead components: {len(found)}")
for p, l, text in found:
    print(f"  {p}:{l} -> {text}")
