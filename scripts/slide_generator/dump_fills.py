from pptx import Presentation
from pptx.util import Emu
import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

def emu_in(v):
    try:
        return round(Emu(v).inches, 2)
    except Exception:
        return None

def color_desc(cf):
    try:
        if cf is None or cf.type is None:
            return None
        if 'RGB' in str(cf.type):
            return '#'+str(cf.rgb)
        return f"{cf.type}:{getattr(cf,'theme_color',None)}"
    except Exception:
        return None

def slide_bg(slide):
    try:
        bg = slide.background
        f = bg.fill
        if f.type == 1:
            return color_desc(f.fore_color)
        return f"filltype={f.type}"
    except Exception as e:
        return f"err:{e}"

def dump(path, slides):
    prs = Presentation(path)
    for i, slide in enumerate(prs.slides):
        if i + 1 not in slides:
            continue
        print(f"\n##### Slide {i+1}  bg={slide_bg(slide)} #####")
        for sh in slide.shapes:
            fill = None
            try:
                if sh.fill.type == 1:
                    fill = color_desc(sh.fill.fore_color)
            except Exception:
                pass
            ln = None
            try:
                if sh.line.color and sh.line.color.type is not None:
                    ln = color_desc(sh.line.color)
            except Exception:
                pass
            t = sh.text_frame.text.strip().replace("\n"," / ")[:30] if sh.has_text_frame else ""
            # only print shapes that have a visible fill/line (potential diagram cards) OR autoshapes
            st = str(sh.shape_type)
            if fill or ln or 'AUTO_SHAPE' in st:
                print(f"  [{sh.name}|{st}] pos=({emu_in(sh.left)},{emu_in(sh.top)}) size=({emu_in(sh.width)}x{emu_in(sh.height)}) fill={fill} line={ln} txt='{t}'")

if __name__ == '__main__':
    dump(sys.argv[1], [int(x) for x in sys.argv[2].split(',')])
