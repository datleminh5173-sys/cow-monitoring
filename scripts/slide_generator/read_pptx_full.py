from pptx import Presentation
from pptx.util import Emu
import sys, io

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

def dump(pptx_path):
    prs = Presentation(pptx_path)
    print(f"=== FILE: {pptx_path}")
    print(f"Slide size: {prs.slide_width} x {prs.slide_height}  ({Emu(prs.slide_width).inches:.2f}in x {Emu(prs.slide_height).inches:.2f}in)")
    print(f"Total slides: {len(prs.slides)}")
    for i, slide in enumerate(prs.slides):
        print(f"\n----- Slide {i+1} (layout: {slide.slide_layout.name}) -----")
        for shape in slide.shapes:
            kind = shape.shape_type
            name = shape.name
            if shape.has_text_frame:
                txt = shape.text_frame.text.strip()
                if txt:
                    print(f"  [{name}|{kind}] {txt}")
            if shape.shape_type == 13 or (hasattr(shape, 'image') and shape.shape_type is not None and 'PICTURE' in str(kind)):
                try:
                    print(f"  [IMAGE {name}]")
                except Exception:
                    pass

if __name__ == '__main__':
    dump(sys.argv[1])
