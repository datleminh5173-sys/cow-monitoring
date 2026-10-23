import sys
import pptx
from pptx.shapes.autoshape import Shape
import zipfile

with zipfile.ZipFile(r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring.pptx", 'r') as z:
    for s_idx in [7, 8]:
        xml = z.read(f"ppt/slides/slide{s_idx}.xml").decode('utf-8')
        print(f"=== SLIDE {s_idx} XML snippet (first 1000 chars) ===")
        print(xml[:1000])
        print("\n=== Video elements in slide ===")
        for line in xml.split('<'):
            if 'video' in line.lower() or 'media' in line.lower() or 'pic' in line.lower():
                print(line[:120])
