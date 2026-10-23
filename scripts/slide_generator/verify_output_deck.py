import sys
import pptx
import zipfile

sys.stdout.reconfigure(encoding='utf-8')

prs = pptx.Presentation("output_deck.pptx")
print(f"Total slides: {len(prs.slides)}")

for idx, slide in enumerate(prs.slides):
    bg_color = "UNKNOWN"
    try:
        fill = slide.background.fill
        if fill.type == pptx.enum.dml.MSO_FILL_TYPE.SOLID:
            bg_color = str(fill.fore_color.rgb)
    except Exception as e:
        bg_color = f"Err: {e}"
        
    title = "NO TITLE"
    texts = []
    has_video = False
    pic_count = 0
    
    for sh in slide.shapes:
        if sh.has_text_frame:
            t = sh.text_frame.text.strip().replace('\n', ' // ')
            if t:
                texts.append(t)
        if sh.shape_type == pptx.enum.shapes.MSO_SHAPE_TYPE.PICTURE:
            pic_count += 1
        if "video" in sh.name.lower() or sh.shape_type == pptx.enum.shapes.MSO_SHAPE_TYPE.MEDIA:
            has_video = True
            
    if texts:
        title = texts[0]
        if len(texts) > 1 and len(title) < 30:
            title += " | " + texts[1][:40]
            
    print(f"Slide {idx+1:2d} | BG: {bg_color} | Shapes: {len(slide.shapes):2d} | Pics: {pic_count} | Video: {has_video} | Title: {title[:70]}")

with zipfile.ZipFile("output_deck.pptx", "r") as z:
    media_files = [n for n in z.namelist() if n.startswith("ppt/media/")]
    mp4s = [n for n in media_files if n.endswith(".mp4")]
    print(f"\nMedia files in zip: {len(media_files)}, MP4 videos: {mp4s}")
