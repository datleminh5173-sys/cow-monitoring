import pptx

prs = pptx.Presentation(r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring.pptx")
with open("ai_monitoring_detailed.txt", "w", encoding="utf-8") as out:
    for idx, slide in enumerate(prs.slides):
        out.write(f"\n==================== SLIDE {idx+1} ====================\n")
        # Check background
        try:
            fill = slide.background.fill
            out.write(f"Slide BG type: {fill.type}\n")
        except:
            pass
        for s_idx, shape in enumerate(slide.shapes):
            out.write(f"\n--- Shape {s_idx+1}: '{shape.name}', type: {shape.shape_type}\n")
            out.write(f"    Pos: left={shape.left}, top={shape.top}, width={shape.width}, height={shape.height}\n")
            if shape.has_text_frame:
                for p in shape.text_frame.paragraphs:
                    p_txt = p.text.strip()
                    if p_txt:
                        out.write(f"    [P]: {p_txt}\n")
            if shape.has_table:
                out.write("    [TABLE]:\n")
                for row in shape.table.rows:
                    out.write("      " + " | ".join(c.text.strip().replace('\n', ' ') for c in row.cells) + "\n")
            # check fill color
            try:
                if hasattr(shape, "fill") and shape.fill.type:
                    out.write(f"    Fill: {shape.fill.type}\n")
            except:
                pass

print("Done detailed export of AI Monitoring.")
