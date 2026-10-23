import sys
import pptx
from pptx.dml.color import RGBColor
sys.stdout.reconfigure(encoding='utf-8')

prs = pptx.Presentation(r"C:\Users\ADMIN\Downloads\vãi ò\SumoLab_SCADA tich hop.pptx")
print("SumoLab Slide dimensions:", prs.slide_width, "x", prs.slide_height)

# Inspect styles on Slide 1, 2, 4, 9, 10, 11
slides_to_check = [1, 2, 4, 9, 10, 11]
for s_num in slides_to_check:
    slide = prs.slides[s_num - 1]
    print(f"\n================ SLIDE {s_num} ================")
    count = 0
    for sh in slide.shapes:
        count += 1
        if count > 15:
            break
        fill_color = "None"
        line_color = "None"
        try:
            if sh.fill.type == pptx.enum.dml.MSO_FILL_TYPE.SOLID:
                fill_color = str(sh.fill.fore_color.rgb)
        except:
            pass
        try:
            if sh.line.fill.type == pptx.enum.dml.MSO_FILL_TYPE.SOLID:
                line_color = str(sh.line.color.rgb)
        except:
            pass
        
        text_samples = []
        if sh.has_text_frame:
            for p in sh.text_frame.paragraphs:
                for r in p.runs:
                    font_c = "None"
                    try:
                        font_c = str(r.font.color.rgb)
                    except:
                        pass
                    text_samples.append(f"'{r.text[:30]}' (font={r.font.name}, sz={r.font.size.pt if r.font.size else None}, bold={r.font.bold}, color={font_c})")
        print(f"Shape: {sh.name} | Type: {sh.shape_type} | Pos: ({sh.left}, {sh.top}, {sh.width}, {sh.height}) | Fill: {fill_color} | Line: {line_color}")
        if text_samples:
            print("   Runs:", " // ".join(text_samples[:3]))
