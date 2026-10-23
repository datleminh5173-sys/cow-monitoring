import sys
import pptx
from pptx.enum.shapes import MSO_SHAPE_TYPE

def dump_presentation(pptx_path, out_path):
    prs = pptx.Presentation(pptx_path)
    with open(out_path, 'w', encoding='utf-8') as f:
        f.write(f"Presentation: {pptx_path}\n")
        f.write(f"Slides count: {len(prs.slides)}\n")
        f.write(f"Dimensions: {prs.slide_width} x {prs.slide_height}\n\n")
        
        for idx, slide in enumerate(prs.slides):
            f.write(f"==================== SLIDE {idx + 1} ====================\n")
            # Slide background info if available
            try:
                bg = slide.background
                fill = bg.fill
                f.write(f"Background fill type: {fill.type}\n")
            except Exception as e:
                f.write(f"Background: {e}\n")
                
            for s_idx, shape in enumerate(slide.shapes):
                f.write(f"\n--- Shape {s_idx + 1}: {shape.name} (type: {shape.shape_type}) ---\n")
                f.write(f"Left: {shape.left}, Top: {shape.top}, Width: {shape.width}, Height: {shape.height}\n")
                
                if shape.has_text_frame:
                    f.write("Text Frame:\n")
                    for p_idx, paragraph in enumerate(shape.text_frame.paragraphs):
                        runs_text = []
                        for run in paragraph.runs:
                            font_info = f"[font={run.font.name}, size={run.font.size}, bold={run.font.bold}, color={run.font.color.rgb if run.font.color and run.font.color.type == pptx.enum.dml.MSO_COLOR_TYPE.RGB else run.font.color.theme_color if run.font.color else 'None'}]"
                            runs_text.append(f"{run.text}{font_info}")
                        p_str = "".join(runs_text) if runs_text else paragraph.text
                        f.write(f"  P{p_idx+1} (level {paragraph.level}): {p_str}\n")
                elif shape.has_table:
                    f.write(f"Table ({len(shape.table.rows)}x{len(shape.table.columns)}):\n")
                    for r_idx, row in enumerate(shape.table.rows):
                        row_vals = [cell.text.strip().replace('\n', ' ') for cell in row.cells]
                        f.write(f"  Row {r_idx+1}: {' | '.join(row_vals)}\n")
                elif shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
                    try:
                        f.write(f"Picture image filename: {shape.image.filename}\n")
                    except Exception as e:
                        f.write(f"Picture image error: {e}\n")
                elif shape.shape_type == MSO_SHAPE_TYPE.GROUP:
                    f.write(f"Group shape\n")

if __name__ == '__main__':
    dump_presentation(r"C:\Users\ADMIN\Downloads\vãi ò\SumoLab_SCADA tich hop.pptx", "sumolab_dump.txt")
    dump_presentation(r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring.pptx", "ai_monitoring_dump.txt")
    print("Dump completed.")
