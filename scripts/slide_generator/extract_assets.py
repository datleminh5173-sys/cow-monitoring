import sys
import pptx
import os
sys.stdout.reconfigure(encoding='utf-8')

prs = pptx.Presentation(r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring.pptx")
print(f"Slide width: {prs.slide_width}, Slide height: {prs.slide_height}")
print(f"Slide count: {len(prs.slides)}")

os.makedirs("extracted_assets", exist_ok=True)

img_count = 0
for s_idx, slide in enumerate(prs.slides):
    print(f"\n--- Slide {s_idx + 1} ---")
    for sh_idx, shape in enumerate(slide.shapes):
        # Check text
        if shape.has_text_frame:
            for p in shape.text_frame.paragraphs:
                if p.text.strip():
                    print(f"  [Text] {shape.name}: {p.text.strip()}")
        # Check table
        if shape.has_table:
            print(f"  [Table] {shape.name}")
            for row in shape.table.rows:
                print("    " + " | ".join(c.text.strip() for c in row.cells))
        # Check image directly or in group
        def extract_img(s, prefix):
            global img_count
            if s.shape_type == pptx.enum.shapes.MSO_SHAPE_TYPE.PICTURE:
                try:
                    img = s.image
                    img_count += 1
                    ext = img.ext
                    fname = f"extracted_assets/s{s_idx+1}_{prefix}_{img_count}.{ext}"
                    with open(fname, "wb") as f:
                        f.write(img.blob)
                    print(f"  [Saved Image] {fname} ({img.size}) from {s.name}")
                except Exception as e:
                    print(f"  [Image Error] {e}")
            elif s.shape_type == pptx.enum.shapes.MSO_SHAPE_TYPE.GROUP:
                for sub in s.shapes:
                    extract_img(sub, f"{prefix}_{s.name}")
            # also check shape.fill
            try:
                if hasattr(s, 'fill') and s.fill.type == pptx.enum.dml.MSO_FILL_TYPE.PICTURE:
                    img = s.fill.image
                    img_count += 1
                    ext = img.ext
                    fname = f"extracted_assets/s{s_idx+1}_{prefix}_fill_{img_count}.{ext}"
                    with open(fname, "wb") as f:
                        f.write(img.blob)
                    print(f"  [Saved Fill Image] {fname} ({img.size}) from {s.name}")
            except Exception as e:
                pass
        extract_img(shape, f"shape{sh_idx+1}")
