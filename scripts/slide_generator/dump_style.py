from pptx import Presentation
from pptx.util import Emu
import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

def emu_in(v):
    try:
        return round(Emu(v).inches, 2)
    except Exception:
        return None

def color_of(fill):
    try:
        if fill.type is not None and fill.type == 1:  # solid
            c = fill.fore_color
            if c and c.type is not None:
                return str(c.rgb) if 'RGB' in str(c.type) else f"theme:{c.theme_color}"
    except Exception:
        pass
    return None

def dump(path, slides):
    prs = Presentation(path)
    print(f"=== {path}")
    for i, slide in enumerate(prs.slides):
        if i + 1 not in slides:
            continue
        print(f"\n##### Slide {i+1} #####")
        for sh in slide.shapes:
            if not sh.has_text_frame:
                continue
            t = sh.text_frame.text.strip().replace("\n", " / ")
            if not t:
                continue
            fill = color_of(sh.fill) if sh.fill else None
            line = None
            try:
                if sh.line and sh.line.color and sh.line.color.type is not None:
                    line = str(sh.line.color.rgb)
            except Exception:
                pass
            fontcol = None
            size = None
            try:
                for p in sh.text_frame.paragraphs:
                    for r in p.runs:
                        if r.font.color and r.font.color.type is not None:
                            fontcol = str(r.font.color.rgb)
                        if r.font.size:
                            size = r.font.size.pt
                        break
                    break
            except Exception:
                pass
            print(f"  '{t[:40]}' pos=({emu_in(sh.left)},{emu_in(sh.top)}) size=({emu_in(sh.width)}x{emu_in(sh.height)}) fill={fill} line={line} fontcol={fontcol} pt={size}")

if __name__ == '__main__':
    dump(sys.argv[1], [int(x) for x in sys.argv[2].split(',')])
