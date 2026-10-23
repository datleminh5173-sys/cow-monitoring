from pptx import Presentation
from pptx.util import Emu

SRC = r"C:\Users\ADMIN\Downloads\TH_True_Milk_x_Sumo_Solutions_AI_Monitoring_Deck.pptx"
prs = Presentation(SRC)
n = len(prs.slides)
print("Total slides:", n, "| slide size:", round(prs.slide_width/914400,2), "x", round(prs.slide_height/914400,2))
for idx in range(n-3, n):
    s = prs.slides[idx]
    shapes = list(s.shapes)
    texts = [sh.text_frame.text.replace("\n"," | ") for sh in shapes if sh.has_text_frame and sh.text_frame.text.strip()]
    print(f"\n===== SLIDE {idx+1}  ({len(shapes)} shapes) =====")
    print("  first text:", texts[0] if texts else "(none)")
    print("  last text :", texts[-1] if texts else "(none)")
    # bounds check
    W,H = prs.slide_width, prs.slide_height
    oob = 0
    for sh in shapes:
        if sh.left is None: continue
        if sh.left < 0 or sh.top < 0 or (sh.left+sh.width) > W+9144 or (sh.top+sh.height) > H+9144:
            oob += 1
    print("  out-of-bounds shapes:", oob)
