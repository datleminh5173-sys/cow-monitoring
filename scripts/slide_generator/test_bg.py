import pptx
from pptx.dml.color import RGBColor

prs = pptx.Presentation(r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring_backup.pptx")
slide = prs.slides[0]
bg = slide.background
fill = bg.fill
fill.solid()
fill.fore_color.rgb = RGBColor(255, 255, 255)
prs.save("test_bg.pptx")

prs2 = pptx.Presentation("test_bg.pptx")
bg2 = prs2.slides[0].background
print(f"BG fill type: {bg2.fill.type}, color: {bg2.fill.fore_color.rgb}")
