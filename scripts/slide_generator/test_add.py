import pptx

prs = pptx.Presentation(r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring_backup.pptx")
print("Slide count before:", len(prs.slides))
blank_layout = prs.slide_layouts[6] # usually blank
s = prs.slides.add_slide(blank_layout)
print("Slide count after:", len(prs.slides))
prs.save("test_add_slide.pptx")
print("Saved successfully.")
