import pptx
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE

prs = pptx.Presentation(r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring_backup.pptx")
blank_layout = prs.slide_layouts[6]
while len(prs.slides) < 20:
    prs.slides.add_slide(blank_layout)

print(f"Total slides now: {len(prs.slides)}")

# Test background setting
for s in prs.slides:
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = RGBColor(255, 255, 255)

print("Background set on all slides.")
