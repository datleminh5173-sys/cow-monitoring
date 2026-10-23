import sys
import pptx
sys.stdout.reconfigure(encoding='utf-8')

def analyze(path, name):
    prs = pptx.Presentation(path)
    print(f"==============================\n{name}: {path}")
    print(f"Total slides: {len(prs.slides)}, Size: {prs.slide_width/(914400*0.03937):.1f}cm x {prs.slide_height/(914400*0.03937):.1f}cm")
    for idx, slide in enumerate(prs.slides):
        title = "NO TITLE"
        texts = []
        for s in slide.shapes:
            if s.has_text_frame:
                txt = s.text_frame.text.strip()
                if txt:
                    texts.append(txt)
        if texts:
            title = texts[0].split('\n')[0]
        print(f"Slide {idx+1:2d} | Title: {title[:60]} | Shape count: {len(slide.shapes)} | Text blocks: {len(texts)}")

if __name__ == '__main__':
    analyze(r"C:\Users\ADMIN\Downloads\vãi ò\SumoLab_SCADA tich hop.pptx", "SUMOLAB")
    print("\n" + "="*50 + "\n")
    analyze(r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring.pptx", "AI MONITORING")
