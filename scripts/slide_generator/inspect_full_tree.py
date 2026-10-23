import pptx

def inspect_group(shape, depth=1):
    info = []
    indent = "  " * depth
    if shape.shape_type == pptx.enum.shapes.MSO_SHAPE_TYPE.GROUP:
        info.append(f"{indent}[GROUP] {shape.name} with {len(shape.shapes)} subshapes")
        for sub in shape.shapes:
            info.extend(inspect_group(sub, depth + 1))
    else:
        txt = ""
        if shape.has_text_frame:
            t = shape.text_frame.text.strip().replace('\n', ' // ')
            if t:
                txt = f" | text: '{t}'"
        pic = ""
        if shape.shape_type == pptx.enum.shapes.MSO_SHAPE_TYPE.PICTURE or hasattr(shape, 'image'):
            pic = " [PIC]"
        fill_info = ""
        try:
            if hasattr(shape, 'fill'):
                fill_info = f" fill={shape.fill.type}"
        except:
            pass
        info.append(f"{indent}- {shape.name} (type: {shape.shape_type}){pic}{fill_info}{txt}")
    return info

def inspect_all(path, outfile):
    prs = pptx.Presentation(path)
    with open(outfile, "w", encoding="utf-8") as out:
        out.write(f"File: {path}\n")
        out.write(f"Slide count: {len(prs.slides)}\n")
        for idx, slide in enumerate(prs.slides):
            out.write(f"\n==================== SLIDE {idx+1} ====================\n")
            # check bg color
            try:
                bg = slide.background
                out.write(f"BG fill type: {bg.fill.type}\n")
                if bg.fill.type == pptx.enum.dml.MSO_FILL_TYPE.SOLID:
                    out.write(f"BG solid color: {bg.fill.fore_color.rgb if bg.fill.fore_color.type == pptx.enum.dml.MSO_COLOR_TYPE.RGB else bg.fill.fore_color.theme_color}\n")
            except Exception as e:
                out.write(f"BG err: {e}\n")
            for s in slide.shapes:
                lines = inspect_group(s, depth=1)
                for l in lines:
                    out.write(l + "\n")

inspect_all(r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring.pptx", "ai_monitoring_full_tree.txt")
inspect_all(r"C:\Users\ADMIN\Downloads\vãi ò\SumoLab_SCADA tich hop.pptx", "sumolab_full_tree.txt")
print("Done full tree inspection.")
