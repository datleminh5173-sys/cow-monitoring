import os
import sys
import pptx
from pptx.util import Inches, Pt

sys.stdout.reconfigure(encoding='utf-8')

PPTX_PATH = r"d:\DU_AN_DAT\cow-monitoring\docs\slide\TH Milk - Drone Automated- SumoLab.rev02.pptx"
IMG_CAM = r"d:\DU_AN_DAT\cow-monitoring\docs\slide\slide_bo_tri_camera.png"
IMG_SYS = r"d:\DU_AN_DAT\cow-monitoring\docs\slide\slide_so_do_he_thong_thong_tin.png"
IMG_AGD = r"d:\DU_AN_DAT\cow-monitoring\docs\slide\slide_muc_luc_moi.png"

def update_presentation():
    print(f"Loading presentation: {PPTX_PATH}")
    prs = pptx.Presentation(PPTX_PATH)
    sw = prs.slide_width
    sh = prs.slide_height
    print(f"Slide dimensions: {sw} x {sh} EMU ({sw/914400:.2f} x {sh/914400:.2f} in)")
    print(f"Original slide count: {len(prs.slides)}")

    # 1. Update Slide 2 (Mục lục dự án)
    slide2 = prs.slides[1]
    # Remove existing shapes from slide 2
    for s in list(slide2.shapes):
        slide2.shapes._spTree.remove(s._element)
    # Add new Agenda picture covering the entire slide
    pic2 = slide2.shapes.add_picture(IMG_AGD, 0, 0, width=sw, height=sh)
    print("Slide 2 (Mục lục) updated with new agenda image.")

    # 2. Add New Slide A: Sơ đồ bố trí camera trong chuồng trại
    blank_layout = prs.slide_layouts[6] # Blank layout
    slide_cam = prs.slides.add_slide(blank_layout)
    for s in list(slide_cam.shapes):
        slide_cam.shapes._spTree.remove(s._element)
    pic_cam = slide_cam.shapes.add_picture(IMG_CAM, 0, 0, width=sw, height=sh)
    print("Added Slide: Sơ đồ bố trí camera trong chuồng trại.")

    # 3. Add New Slide B: Sơ đồ hệ thống thông tin
    slide_sys = prs.slides.add_slide(blank_layout)
    for s in list(slide_sys.shapes):
        slide_sys.shapes._spTree.remove(s._element)
    pic_sys = slide_sys.shapes.add_picture(IMG_SYS, 0, 0, width=sw, height=sh)
    print("Added Slide: Sơ đồ hệ thống thông tin & Luồng truyền dẫn.")

    print(f"Current slide count before reordering: {len(prs.slides)}")

    # 4. Reorder slides so the new slides are inserted at index 3 and 4 (Slide 4 and Slide 5)
    # Desired order: [0, 1, 2, 13, 14, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
    desired_indices = [0, 1, 2, 13, 14, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
    
    sldIdLst = prs.slides._sldIdLst
    elements = list(sldIdLst)
    print(f"Original elements in sldIdLst: {len(elements)}")

    for elem in elements:
        sldIdLst.remove(elem)

    for idx in desired_indices:
        sldIdLst.append(elements[idx])

    print("Reordered slides successfully.")

    # Save presentation
    prs.save(PPTX_PATH)
    print(f"Saved updated presentation to {PPTX_PATH}")

    # Verify newly saved presentation
    prs_check = pptx.Presentation(PPTX_PATH)
    print(f"Verification: Total slides now = {len(prs_check.slides)}")
    for i, s in enumerate(prs_check.slides):
        pic_count = len([x for x in s.shapes if x.shape_type == pptx.enum.shapes.MSO_SHAPE_TYPE.PICTURE])
        text_count = len([x for x in s.shapes if x.has_text_frame])
        print(f"  Slide {i+1:2d}: shapes={len(s.shapes):2d} (pics={pic_count}, texts={text_count})")

if __name__ == '__main__':
    update_presentation()
