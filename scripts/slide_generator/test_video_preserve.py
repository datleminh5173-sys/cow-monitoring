import pptx
import zipfile

prs = pptx.Presentation(r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring_backup.pptx")
prs.save("test_save.pptx")

with zipfile.ZipFile("test_save.pptx", "r") as z:
    for s_idx in [7, 8]:
        xml = z.read(f"ppt/slides/slide{s_idx}.xml").decode("utf-8")
        has_video = "videoFile" in xml or "p14:media" in xml
        print(f"Slide {s_idx} has video in test_save.pptx: {has_video}")
    rels = z.read("ppt/slides/_rels/slide7.xml.rels").decode("utf-8")
    print("Slide 7 rels has video:", "VAHXmtWbh4o.mp4" in rels)
    media_files = [n for n in z.namelist() if n.startswith("ppt/media/")]
    print(f"Media files count in test_save: {len(media_files)}")
    print("Contains mp4:", any(n.endswith(".mp4") for n in media_files))
