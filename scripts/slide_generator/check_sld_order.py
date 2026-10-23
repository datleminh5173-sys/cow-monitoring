import pptx

prs = pptx.Presentation(r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring_backup.pptx")
sldIdLst = prs.slides._sldIdLst
print(f"Total sldId elements: {len(sldIdLst)}")
for s in sldIdLst:
    print(f"  sldId id={s.id}, r:id={s.rId}")
