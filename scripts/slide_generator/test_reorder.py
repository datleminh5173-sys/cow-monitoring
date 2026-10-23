import pptx

prs = pptx.Presentation(r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring_backup.pptx")
sldIdLst = prs.slides._sldIdLst

print("Original order:", [s.id for s in sldIdLst])
# Let's see what happens if we rearrange elements in sldIdLst
items = list(sldIdLst)
# Reverse the first 2 items
sldIdLst.remove(items[0])
sldIdLst.insert(1, items[0])

print("New order:", [s.id for s in sldIdLst])
prs.save("test_reorder.pptx")

prs2 = pptx.Presentation("test_reorder.pptx")
print("Verified order in reloaded pptx:", [s.id for s in prs2.slides._sldIdLst])
