from pptx import Presentation
from pptx.util import Emu
import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

prs = Presentation(sys.argv[1])
print("Slide size:", Emu(prs.slide_width).inches, "x", Emu(prs.slide_height).inches)
print("\nLAYOUTS:")
for i, l in enumerate(prs.slide_layouts):
    ph = len(l.placeholders)
    print(f"  [{i}] '{l.name}' placeholders={ph}")

# font used on slide 7 text
print("\nFONT SAMPLE (slide 7):")
s7 = prs.slides[6]
seen=set()
for sh in s7.shapes:
    if sh.has_text_frame:
        for p in sh.text_frame.paragraphs:
            for r in p.runs:
                fn = r.font.name
                if fn and fn not in seen:
                    seen.add(fn)
                    print("  font:", fn)
# also check the theme default font
print("\nCheck cover slide 1 fonts:")
s1 = prs.slides[0]
seen=set()
for sh in s1.shapes:
    if sh.has_text_frame:
        for p in sh.text_frame.paragraphs:
            for r in p.runs:
                fn = r.font.name
                if fn and fn not in seen:
                    seen.add(fn); print("  font:", fn)
