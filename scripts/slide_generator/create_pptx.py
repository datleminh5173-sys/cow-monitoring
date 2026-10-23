from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN
from pptx.dml.color import RGBColor
import os

def set_slide_background_dark(slide):
    background = slide.background
    fill = background.fill
    fill.solid()
    fill.fore_color.rgb = RGBColor(11, 13, 16) # #0b0d10 dark matte

def add_title(slide, text, top=0.5, left=0.5, width=15, height=1, font_size=36):
    txBox = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = txBox.text_frame
    p = tf.paragraphs[0]
    p.text = text
    p.font.bold = True
    p.font.size = Pt(font_size)
    p.font.color.rgb = RGBColor(255, 255, 255)
    return p

def add_body_text(slide, texts, top=2.0, left=0.5, width=8, height=6, font_size=20, bold_first=True, color=(200, 200, 200)):
    txBox = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = txBox.text_frame
    tf.word_wrap = True
    
    for i, t in enumerate(texts):
        if i == 0:
            p = tf.paragraphs[0]
            if bold_first: p.font.bold = True
        else:
            p = tf.add_paragraph()
        p.text = t
        p.font.size = Pt(font_size)
        p.font.color.rgb = RGBColor(*color)
        p.space_after = Pt(14)
        if t.startswith("•") or t.startswith("-"):
            p.level = 1

def main():
    prs = Presentation()
    prs.slide_width = Inches(16)
    prs.slide_height = Inches(9)
    blank_layout = prs.slide_layouts[6]
    
    logo_path = r"D:\DU_AN_DAT\cow-monitoring\docs\logo-sumo.png"
    
    # helper for adding logo
    def add_logo(slide):
        if os.path.exists(logo_path):
            slide.shapes.add_picture(logo_path, Inches(14.5), Inches(0.2), width=Inches(1.2))

    # Slide 1: Executive Cover
    slide1 = prs.slides.add_slide(blank_layout)
    set_slide_background_dark(slide1)
    if os.path.exists(logo_path):
        slide1.shapes.add_picture(logo_path, Inches(0.5), Inches(0.5), width=Inches(2))
    
    txBox = slide1.shapes.add_textbox(Inches(0.5), Inches(3.5), Inches(15), Inches(3))
    tf = txBox.text_frame
    p = tf.paragraphs[0]
    p.text = "SMART LIVESTOCK AI VISION"
    p.font.bold = True
    p.font.size = Pt(60)
    p.font.color.rgb = RGBColor(255, 255, 255)
    
    p2 = tf.add_paragraph()
    p2.text = "TH True Milk Partnership Proposal | Enterprise Operations Dashboard"
    p2.font.size = Pt(28)
    p2.font.color.rgb = RGBColor(160, 160, 160)
    p2.space_before = Pt(20)

    # Slide 2: Context & Pain Points
    slide2 = prs.slides.add_slide(blank_layout)
    set_slide_background_dark(slide2)
    add_logo(slide2)
    add_title(slide2, "1. OPERATIONAL CONTEXT & PAIN POINTS")
    add_body_text(slide2, [
        "TH True Milk scale at Nghĩa Đàn:",
        "• > 70,000 dairy cows.",
        "• > 1,000 operational barns.",
        "",
        "Key Challenges:",
        "• Feed (TMR) represents 65-70% of total operational cost.",
        "• Late disease detection (e.g., lameness, infections) causes massive financial losses.",
        "• Manual monitoring is unscalable for tens of thousands of cattle."
    ])

    # Slide 3: Pipeline Overview
    slide3 = prs.slides.add_slide(blank_layout)
    set_slide_background_dark(slide3)
    add_logo(slide3)
    add_title(slide3, "2. MULTI-STAGE COMPUTER VISION PIPELINE")
    add_body_text(slide3, [
        "Comprehensive Edge-AI Pipeline:",
        "• STAGE 1: Object Detection (YOLOv8/v11). Locating cow bounds.",
        "• STAGE 2: Persistent Tracking (ByteTrack/BoT-SORT). Assigning unique IDs.",
        "• STAGE 3: Keypoint/Pose Estimation. Detecting structural anomalies.",
        "• STAGE 4: Lameness & Weight Diagnostics. Temporal gait and mass analysis."
    ])

    # Slide 4: Data Engineering
    slide4 = prs.slides.add_slide(blank_layout)
    set_slide_background_dark(slide4)
    add_logo(slide4)
    add_title(slide4, "3. DATA ENGINEERING & RIGOROUS VALIDATION")
    add_body_text(slide4, [
        "Proprietary Dataset & Curation:",
        "• 22,258 active annotated images.",
        "• 213,842 precise bounding boxes.",
        "• 947 barn videos (varying lighting, occlusion).",
        "• Zero data leakage split ensuring robust model generalization."
    ])

    # Slide 5: Detection & Tracking
    slide5 = prs.slides.add_slide(blank_layout)
    set_slide_background_dark(slide5)
    add_logo(slide5)
    add_title(slide5, "4. REAL-TIME DETECTION & TRACKING")
    add_body_text(slide5, [
        "Stage 1 & 2 Execution:",
        "• Utilizing highly optimized YOLOv8 and YOLOv11 architectures.",
        "• State-of-the-art tracking logic (ByteTrack & BoT-SORT).",
        "• Maintains persistent IDs despite heavy occlusions and dense crowding.",
        "• Runs at >30 FPS on edge hardware."
    ])

    # Slide 6: Pose Estimation
    slide6 = prs.slides.add_slide(blank_layout)
    set_slide_background_dark(slide6)
    add_logo(slide6)
    add_title(slide6, "5. COW POSE ESTIMATION")
    add_body_text(slide6, [
        "Stage 3 Analytics:",
        "• Highly detailed 16/17/20 keypoints structural schema.",
        "• Real-time posture classification.",
        "• Detects fundamental states: Standing, Lying, Eating, Drinking.",
        "• Forms the foundation for advanced behavioral analysis."
    ])

    # Slide 7: Diagnostics
    slide7 = prs.slides.add_slide(blank_layout)
    set_slide_background_dark(slide7)
    add_logo(slide7)
    add_title(slide7, "6. LAMENESS & HEALTH DIAGNOSTICS")
    add_body_text(slide7, [
        "Stage 4 Predictive Alerts:",
        "• Early gait scoring based on pose temporal variations.",
        "• Arch back detection indicating discomfort or spine issues.",
        "• Hoof infection alerts proactively triggered before milk yield drops.",
        "• Translates to direct veterinary savings."
    ])

    # Slide 8: AI-GOKE 3D
    slide8 = prs.slides.add_slide(blank_layout)
    set_slide_background_dark(slide8)
    add_logo(slide8)
    add_title(slide8, "7. AI-GOKE: 3D MOBILE FEED ESTIMATION")
    add_body_text(slide8, [
        "5-Step Algorithm Pipeline:",
        "1. YOLO Trough Segmentation.",
        "2. Edge Direction Fitting.",
        "3. Centerline Sampling.",
        "4. Height Integration against an empty baseline.",
        "5. Weight Estimate = Volume × Density."
    ])

    # Slide 9: Metrics
    slide9 = prs.slides.add_slide(blank_layout)
    set_slide_background_dark(slide9)
    add_logo(slide9)
    add_title(slide9, "8. AI-GOKE EMPIRICAL BENCHMARKS")
    add_body_text(slide9, [
        "Rigorous Algorithm Validation (Windows & Jetson V6):",
        "• 1.5m / 2m Density: Measured 85.44 kg/m³ vs. Actual 32.45 kg.",
        "• 1m Density: Measured 31.32 kg/m³ vs. Actual 11.10 kg.",
        "• Deep calibration across varying depths ensures accurate feeding metrics."
    ])

    # Slide 10: Sprinkler
    slide10 = prs.slides.add_slide(blank_layout)
    set_slide_background_dark(slide10)
    add_logo(slide10)
    add_title(slide10, "9. AI SPRINKLER & ENVIRONMENTAL SYSTEM")
    add_body_text(slide10, [
        "Smart Climate Control:",
        "• Real-time temperature/humidity integration.",
        "• Cow spatial heatmaps overlaying thermal distribution.",
        "• Targeted mist cooling actuation.",
        "• Prevents heat stress and stabilizes milk production."
    ])

    # Slide 11: Robots
    slide11 = prs.slides.add_slide(blank_layout)
    set_slide_background_dark(slide11)
    add_logo(slide11)
    add_title(slide11, "10. AUTOMATED FEEDING ROBOT SCHEDULING")
    add_body_text(slide11, [
        "Dynamic Fleet Management:",
        "• Computer vision feed distribution analysis.",
        "• Triggers automated push & refresh robots exactly when needed.",
        "• Replaces manual schedules with demand-driven automation.",
        "• Minimizes feed spoilage and optimizes labor."
    ])

    # Slide 12: Dashboard
    slide12 = prs.slides.add_slide(blank_layout)
    set_slide_background_dark(slide12)
    add_logo(slide12)
    add_title(slide12, "11. REAL-TIME COMMAND & CONTROL")
    add_body_text(slide12, [
        "Centralized Dashboard (1,000+ Barns):",
        "• Matte-dark industrial UI aesthetic.",
        "• Real-time KPI counters & streaming telemetry.",
        "• Camera matrix viewing and live alert triage.",
        "• Fully responsive interface for C-suite and floor managers."
    ])

    # Slide 13: Hardware
    slide13 = prs.slides.add_slide(blank_layout)
    set_slide_background_dark(slide13)
    add_logo(slide13)
    add_title(slide13, "12. EDGE DEPLOYMENT ARCHITECTURE")
    add_body_text(slide13, [
        "Robust Infrastructure:",
        "• Nvidia Jetson Orin edge nodes for heavy lifting.",
        "• Integration with standard RTSP cameras.",
        "• Cloudflare tunnels for secure remote telemetry access.",
        "• Offline edge failover logic guarantees uninterrupted operation."
    ])

    # Slide 14: ROI
    slide14 = prs.slides.add_slide(blank_layout)
    set_slide_background_dark(slide14)
    add_logo(slide14)
    add_title(slide14, "13. ECONOMIC IMPACT & PILOT ROADMAP")
    add_body_text(slide14, [
        "Direct Value Generation:",
        "• Substantial reduction in direct feed loss (TMR).",
        "• Measurable milk yield boost via early health interventions.",
        "• Significant veterinary cost reductions.",
        "• Phased rollout pilot timeline across initial 50 barns."
    ])

    import glob
    import random
    
    images = glob.glob(r"D:\DU_AN_DAT\cow-monitoring\extracted_media\*.jpg") + glob.glob(r"D:\DU_AN_DAT\cow-monitoring\extracted_media\*.png")
    random.seed(42)
    for i, slide in enumerate(prs.slides):
        if i > 0 and len(images) > 0:
            img = random.choice(images)
            try:
                slide.shapes.add_picture(img, Inches(8.5), Inches(2), width=Inches(7))
            except Exception as e:
                print(f"Failed to add image to slide {i}: {e}")

    out_path = r"D:\DU_AN_DAT\cow-monitoring\TH_TrueMilk_Cow_Monitoring.pptx"
    prs.save(out_path)
    print("Presentation saved successfully at", out_path)

if __name__ == '__main__':
    main()

