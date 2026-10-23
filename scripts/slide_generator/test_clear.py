import pptx

prs = pptx.Presentation(r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring_backup.pptx")
slide = prs.slides[0]
print("Shape count before clear:", len(slide.shapes))
for sh in list(slide.shapes):
    slide.shapes._spTree.remove(sh._element)
print("Shape count after clear:", len(slide.shapes))
prs.save("test_clear.pptx")
prs2 = pptx.Presentation("test_clear.pptx")
print("Reloaded slide 0 shape count:", len(prs2.slides[0].shapes))
