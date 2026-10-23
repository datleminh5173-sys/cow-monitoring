import pptx
from pptx.dml.color import RGBColor

prs = pptx.Presentation(r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring_backup.pptx")
slide7 = prs.slides[6] # index 6 is slide 7
for sh in list(slide7.shapes):
    if sh.name != "Picture 2":
        slide7.shapes._spTree.remove(sh._element)

print("Remaining shapes on slide 7:", [s.name for s in slide7.shapes])
slide7.background.fill.solid()
slide7.background.fill.fore_color.rgb = RGBColor(255, 255, 255)
prs.save("test_video_slide.pptx")

prs2 = pptx.Presentation("test_video_slide.pptx")
print("Reloaded shapes on slide 7:", [s.name for s in prs2.slides[6].shapes])
