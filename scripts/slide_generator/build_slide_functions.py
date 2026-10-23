import sys
import os
import shutil
import pptx
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

sys.stdout.reconfigure(encoding='utf-8')

# ==========================================
# PALETTE & CONSTANTS (SUMOLAB STANDARD)
# ==========================================
NAVY = RGBColor(11, 42, 91)         # #0B2A5B Primary Tech Header
TECH_BLUE = RGBColor(22, 102, 208)   # #1666D0 Secondary Tech Blue
DEEP_BLUE = RGBColor(19, 69, 127)    # #13457F Accent Blue
GOLD = RGBColor(230, 160, 13)        # #E6A00D Sumo Gold
DARK_TEXT = RGBColor(30, 41, 59)     # #1E293B Body Text
MUTED_TEXT = RGBColor(100, 116, 139) # #64748B Secondary Text
CARD_BG = RGBColor(244, 248, 254)    # #F4F8FE Light Card Fill
CARD_BORDER = RGBColor(201, 220, 244)# #C9DCF4 Card Border
PILL_BG = RGBColor(234, 242, 253)    # #EAF2FD Pill Background
WHITE = RGBColor(255, 255, 255)
GREEN = RGBColor(16, 149, 93)       # #10955D Success
RED = RGBColor(220, 38, 38)         # #DC2626 Warning / Severe
DIVIDER_LINE = RGBColor(226, 232, 240)

SW = 18288000 # 20 inches
SH = 10287000 # 11.25 inches

MEDIA_DIR = r"d:\DU_AN_DAT\cow-monitoring\extracted_media"
LOGO_PATH = r"d:\DU_AN_DAT\cow-monitoring\sumolab_media\image6.png"

def set_slide_white_bg(slide):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = WHITE

def clear_shapes_except_video(slide):
    for sh in list(slide.shapes):
        if sh.name != "Picture 2":
            slide.shapes._spTree.remove(sh._element)

def clear_all_shapes(slide):
    for sh in list(slide.shapes):
        slide.shapes._spTree.remove(sh._element)

def add_header(slide, title_text, subtitle_text, pill_tag="SUMO LAB  |  AI MONITORING"):
    # Section Tag Pill
    pill = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 700000, 320000, 3800000, 360000)
    pill.fill.solid()
    pill.fill.fore_color.rgb = PILL_BG
    pill.line.color.rgb = CARD_BORDER
    pill.line.width = Pt(1)
    tf = pill.text_frame
    tf.word_wrap = False
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.text = pill_tag
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(11)
    p.font.bold = True
    p.font.color.rgb = NAVY

    # Slide Title
    tb = slide.shapes.add_textbox(700000, 720000, 13800000, 650000)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.text = title_text
    p.font.name = "Segoe UI"
    p.font.size = Pt(25)
    p.font.bold = True
    p.font.color.rgb = NAVY

    # Subtitle
    tb_sub = slide.shapes.add_textbox(700000, 1380000, 13800000, 420000)
    tf_sub = tb_sub.text_frame
    tf_sub.word_wrap = True
    tf_sub.margin_left = tf_sub.margin_top = tf_sub.margin_right = tf_sub.margin_bottom = 0
    p_sub = tf_sub.paragraphs[0]
    p_sub.text = subtitle_text
    p_sub.font.name = "Segoe UI"
    p_sub.font.size = Pt(13)
    p_sub.font.color.rgb = TECH_BLUE

    # Logo
    if os.path.exists(LOGO_PATH):
        slide.shapes.add_picture(LOGO_PATH, 15000000, 320000, 2600000, 900000)

    # Subtle horizontal line
    line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 700000, 1850000, 16888000, 15000)
    line.fill.solid()
    line.fill.fore_color.rgb = DIVIDER_LINE
    line.line.fill.background()

def add_section_divider(slide, roman_num, part_name, title_text, subtitle_text):
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    if os.path.exists(LOGO_PATH):
        slide.shapes.add_picture(LOGO_PATH, 15000000, 400000, 2600000, 900000)

    badge = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 1200000, 3200000, 1400000, 1400000)
    badge.fill.solid()
    badge.fill.fore_color.rgb = NAVY
    badge.line.fill.background()
    tf = badge.text_frame
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.text = roman_num
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(50)
    p.font.bold = True
    p.font.color.rgb = WHITE

    strip = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 2800000, 3200000, 100000, 1400000)
    strip.fill.solid()
    strip.fill.fore_color.rgb = GOLD
    strip.line.fill.background()

    tb_part = slide.shapes.add_textbox(3100000, 3150000, 13500000, 500000)
    tf_p = tb_part.text_frame
    tf_p.word_wrap = True
    tf_p.margin_left = tf_p.margin_top = 0
    p = tf_p.paragraphs[0]
    p.text = part_name
    p.font.name = "Segoe UI"
    p.font.size = Pt(18)
    p.font.bold = True
    p.font.color.rgb = TECH_BLUE

    tb_title = slide.shapes.add_textbox(3100000, 3650000, 13800000, 950000)
    tf_t = tb_title.text_frame
    tf_t.word_wrap = True
    tf_t.margin_left = tf_t.margin_top = 0
    p = tf_t.paragraphs[0]
    p.text = title_text
    p.font.name = "Segoe UI"
    p.font.size = Pt(32)
    p.font.bold = True
    p.font.color.rgb = NAVY

    tb_sub = slide.shapes.add_textbox(3100000, 4700000, 13800000, 700000)
    tf_s = tb_sub.text_frame
    tf_s.word_wrap = True
    tf_s.margin_left = tf_s.margin_top = 0
    p = tf_s.paragraphs[0]
    p.text = subtitle_text
    p.font.name = "Segoe UI"
    p.font.size = Pt(16)
    p.font.color.rgb = MUTED_TEXT

    bot = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 1200000, 8500000, 15888000, 800000)
    bot.fill.solid()
    bot.fill.fore_color.rgb = CARD_BG
    bot.line.color.rgb = CARD_BORDER
    tf_b = bot.text_frame
    tf_b.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf_b.paragraphs[0]
    p.text = "HỆ THỐNG GIÁM SÁT SỨC KHỎE ĐÀN BÒ BẰNG AI  ·  SUMO SOLUTIONS VIETNAM  ·  KIẾN TRÚC VẬN HÀNH KHÉP KÍN"
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = DEEP_BLUE

def add_card(slide, left, top, width, height, title, bullets, top_stripe_color=TECH_BLUE, bg_color=CARD_BG, title_size=Pt(16), body_size=Pt(12)):
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    card.fill.solid()
    card.fill.fore_color.rgb = bg_color
    card.line.color.rgb = CARD_BORDER
    card.line.width = Pt(1)

    stripe = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, left + 40000, top + 30000, width - 80000, 70000)
    stripe.fill.solid()
    stripe.fill.fore_color.rgb = top_stripe_color
    stripe.line.fill.background()

    tb = slide.shapes.add_textbox(left + 220000, top + 140000, width - 440000, 480000)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.text = title
    p.font.name = "Segoe UI"
    p.font.size = title_size
    p.font.bold = True
    p.font.color.rgb = NAVY

    tb_b = slide.shapes.add_textbox(left + 220000, top + 640000, width - 440000, height - 740000)
    tf_b = tb_b.text_frame
    tf_b.word_wrap = True
    tf_b.margin_left = tf_b.margin_top = tf_b.margin_right = tf_b.margin_bottom = 0
    for idx, (b_lead, b_body) in enumerate(bullets):
        p = tf_b.paragraphs[0] if idx == 0 else tf_b.add_paragraph()
        p.space_after = Pt(4)
        if b_lead:
            r1 = p.add_run()
            r1.text = "• " + b_lead + ": "
            r1.font.name = "Segoe UI"
            r1.font.size = body_size
            r1.font.bold = True
            r1.font.color.rgb = NAVY
        r2 = p.add_run()
        r2.text = b_body if b_lead else ("• " + b_body)
        r2.font.name = "Segoe UI"
        r2.font.size = body_size
        r2.font.color.rgb = DARK_TEXT

# ==========================================
# SLIDE BUILDERS
# ==========================================

def build_slide_1(slide):
    # Title Slide
    clear_all_shapes(slide)
    set_slide_white_bg(slide)

    if os.path.exists(LOGO_PATH):
        slide.shapes.add_picture(LOGO_PATH, 14200000, 500000, 3200000, 1100000)

    # Top Tag
    pill = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 1000000, 600000, 6500000, 420000)
    pill.fill.solid()
    pill.fill.fore_color.rgb = PILL_BG
    pill.line.color.rgb = CARD_BORDER
    tf = pill.text_frame
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.text = "SUMO SOLUTIONS VIETNAM  |  RESEARCH & DEVELOPMENT LAB"
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = NAVY

    # Main Card
    main_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 1000000, 1300000, 16288000, 4600000)
    main_card.fill.solid()
    main_card.fill.fore_color.rgb = CARD_BG
    main_card.line.color.rgb = CARD_BORDER

    # Card decorative stripe
    top_bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 1040000, 1340000, 16208000, 100000)
    top_bar.fill.solid()
    top_bar.fill.fore_color.rgb = TECH_BLUE
    top_bar.line.fill.background()

    # Title Text
    tb_title = slide.shapes.add_textbox(1400000, 1700000, 15400000, 1200000)
    tf_t = tb_title.text_frame
    tf_t.word_wrap = True
    tf_t.margin_left = tf_t.margin_top = 0
    p = tf_t.paragraphs[0]
    p.text = "HỆ THỐNG GIÁM SÁT SỨC KHỎE ĐÀN BÒ BẰNG AI"
    p.font.name = "Segoe UI"
    p.font.size = Pt(38)
    p.font.bold = True
    p.font.color.rgb = NAVY

    # Subtitle
    tb_sub = slide.shapes.add_textbox(1400000, 2900000, 15400000, 800000)
    tf_s = tb_sub.text_frame
    tf_s.word_wrap = True
    tf_s.margin_left = tf_s.margin_top = 0
    p = tf_s.paragraphs[0]
    p.text = "ỨNG DỤNG THỊ GIÁC MÁY TÍNH THỜI GIAN THỰC & PHÂN TÍCH DÁNG ĐI TRÊN NỀN TẢNG ĐIỆN TOÁN BIÊN"
    p.font.name = "Segoe UI"
    p.font.size = Pt(18)
    p.font.bold = True
    p.font.color.rgb = TECH_BLUE

    # Scope box
    tb_sc = slide.shapes.add_textbox(1400000, 3750000, 15400000, 600000)
    tf_sc = tb_sc.text_frame
    tf_sc.word_wrap = True
    tf_sc.margin_left = tf_sc.margin_top = 0
    p = tf_sc.paragraphs[0]
    p.text = "Đề xuất Giải pháp Tự động hóa Giám sát Khép kín dành cho Hệ thống Trang trại TH True Milk"
    p.font.name = "Segoe UI"
    p.font.size = Pt(15)
    p.font.color.rgb = DARK_TEXT

    # 3 Pill Badges
    badges = [
        ("Độ trễ Edge AI < 35ms", "Xử lý suy luận trực tiếp tại chuồng"),
        ("100% Không xâm lấn", "Camera thị giác, không đeo cảm biến"),
        ("Vận hành khép kín O&M", "Tự động phân luồng & theo dõi phục hồi")
    ]
    bw = 4800000
    for idx, (b_lead, b_sub) in enumerate(badges):
        bx = 1400000 + idx * 5300000
        bp = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, bx, 4600000, bw, 1000000)
        bp.fill.solid()
        bp.fill.fore_color.rgb = WHITE
        bp.line.color.rgb = CARD_BORDER
        tf_bp = bp.text_frame
        tf_bp.vertical_anchor = MSO_ANCHOR.MIDDLE
        p1 = tf_bp.paragraphs[0]
        p1.text = b_lead
        p1.alignment = PP_ALIGN.CENTER
        p1.font.name = "Segoe UI"
        p1.font.size = Pt(14)
        p1.font.bold = True
        p1.font.color.rgb = NAVY
        p2 = tf_bp.add_paragraph()
        p2.text = b_sub
        p2.alignment = PP_ALIGN.CENTER
        p2.font.name = "Segoe UI"
        p2.font.size = Pt(11)
        p2.font.color.rgb = MUTED_TEXT

    # Presenter Card
    p_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 1000000, 6300000, 16288000, 2800000)
    p_card.fill.solid()
    p_card.fill.fore_color.rgb = WHITE
    p_card.line.color.rgb = CARD_BORDER

    tb_pres = slide.shapes.add_textbox(1400000, 6500000, 15400000, 2400000)
    tf_pr = tb_pres.text_frame
    tf_pr.word_wrap = True
    p1 = tf_pr.paragraphs[0]
    p1.text = "Người trình bày:"
    p1.font.name = "Segoe UI"
    p1.font.size = Pt(13)
    p1.font.color.rgb = MUTED_TEXT

    p2 = tf_pr.add_paragraph()
    p2.text = "PHÙNG QUỐC KIM LONG"
    p2.font.name = "Segoe UI"
    p2.font.size = Pt(22)
    p2.font.bold = True
    p2.font.color.rgb = NAVY

    p3 = tf_pr.add_paragraph()
    p3.text = "Thạc Sỹ  —  Tổng Giám Đốc Điều Hành (CEO)"
    p3.font.name = "Segoe UI"
    p3.font.size = Pt(14)
    p3.font.bold = True
    p3.font.color.rgb = TECH_BLUE

    p4 = tf_pr.add_paragraph()
    p4.text = "Công ty TNHH Sumo Solutions Vietnam (Sumo Lab)  ·  For Farm | For Farmer | For Food"
    p4.font.name = "Segoe UI"
    p4.font.size = Pt(13)
    p4.font.color.rgb = DARK_TEXT

    # Bottom strip
    bot = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 9600000, SW, 687000)
    bot.fill.solid()
    bot.fill.fore_color.rgb = NAVY
    bot.line.fill.background()
    tf_bot = bot.text_frame
    tf_bot.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf_bot.paragraphs[0]
    p.text = "AUTOMATION  ·  IOT  ·  COMPUTER VISION  ·  AI HUSBANDRY TECHNOLOGY PROVIDER"
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = WHITE

def build_slide_2(slide):
    # Table of Contents
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    add_header(slide, "MỤC LỤC BÁO CÁO KỸ THUẬT", "Cấu trúc giải pháp tổng thể và quy trình kỹ thuật hệ thống giám sát AI", "NỘI DUNG CHÍNH")

    sections = [
        ("I", "PHẦN I", "TỔNG QUAN GIẢI PHÁP & BÀI TOÁN THỰC TẾ",
         "Thách thức phát hiện bệnh móng trong chăn nuôi công nghiệp; Mục tiêu ứng dụng AI thị giác máy tính không chạm."),
        ("II", "PHẦN II", "KIẾN TRÚC HỆ THỐNG TÍCH HỢP 5 LỚP",
         "Mô hình phân tầng: Hiện trường chuồng trại -> Cảm nhận thiết bị -> Điện toán biên -> Ứng dụng nền tảng -> Cloud."),
        ("III", "PHẦN III", "QUY TRÌNH VẬN HÀNH KHÉP KÍN (CLOSED-LOOP O&M)",
         "Chu trình 6 bước tự động hóa: Thu thập -> AI phân tích -> Sàng lọc -> Cảnh báo -> Tách đàn -> Nghiệm thu hồi phục."),
        ("IV", "PHẦN IV", "CÔNG NGHỆ THỊ GIÁC MÁY TÍNH & PHÂN TÍCH TƯ THẾ",
         "Khung xương AI 17 điểm; Đo lường góc uốn sống lưng, bất đối xứng nhịp bước; Thang đo chuẩn Locomotion Score 1-5."),
        ("V", "PHẦN V", "KẾT QUẢ THỰC NGHIỆM & ĐỘ CHÍNH XÁC MÔ HÌNH",
         "Kiểm thử trên 20.717 cá thể; Tỷ lệ phát hiện 79% trong điều kiện che khuất phức tạp; Các đường cong F1, PR, mAP."),
        ("VI", "PHẦN VI", "DEMO THỰC TẾ & HIỆU QUẢ KINH TẾ DỰ ÁN",
         "Video thực địa bãi thả & chuồng kín; Tính toán bài toán hoàn vốn (ROI); Lộ trình triển khai 3 giai đoạn.")
    ]

    cw = 8000000
    ch = 2200000
    col_gap = 888000
    row_gap = 350000
    top_start = 2250000

    for idx, (roman, part, title, desc) in enumerate(sections):
        col = idx % 2
        row = idx // 2
        cx = 700000 + col * (cw + col_gap)
        cy = top_start + row * (ch + row_gap)

        card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, cx, cy, cw, ch)
        card.fill.solid()
        card.fill.fore_color.rgb = CARD_BG
        card.line.color.rgb = CARD_BORDER

        # Roman Badge Box
        rb = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, cx + 250000, cy + 250000, 800000, 800000)
        rb.fill.solid()
        rb.fill.fore_color.rgb = NAVY
        rb.line.fill.background()
        tf = rb.text_frame
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = tf.paragraphs[0]
        p.text = roman
        p.alignment = PP_ALIGN.CENTER
        p.font.name = "Segoe UI"
        p.font.size = Pt(22)
        p.font.bold = True
        p.font.color.rgb = WHITE

        # Part tag
        tb_p = slide.shapes.add_textbox(cx + 1200000, cy + 200000, cw - 1450000, 320000)
        tf_p = tb_p.text_frame
        tf_p.word_wrap = True
        tf_p.margin_left = tf_p.margin_top = 0
        p = tf_p.paragraphs[0]
        p.text = part
        p.font.name = "Segoe UI"
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = TECH_BLUE

        # Title
        tb_t = slide.shapes.add_textbox(cx + 1200000, cy + 500000, cw - 1450000, 550000)
        tf_t = tb_t.text_frame
        tf_t.word_wrap = True
        tf_t.margin_left = tf_t.margin_top = 0
        p = tf_t.paragraphs[0]
        p.text = title
        p.font.name = "Segoe UI"
        p.font.size = Pt(14)
        p.font.bold = True
        p.font.color.rgb = NAVY

        # Description
        tb_d = slide.shapes.add_textbox(cx + 250000, cy + 1150000, cw - 500000, 950000)
        tf_d = tb_d.text_frame
        tf_d.word_wrap = True
        tf_d.margin_left = tf_d.margin_top = 0
        p = tf_d.paragraphs[0]
        p.text = desc
        p.font.name = "Segoe UI"
        p.font.size = Pt(11)
        p.font.color.rgb = DARK_TEXT

def build_slide_4(slide):
    # Bài toán thực tế & Mục tiêu giải pháp
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    add_header(slide, "BÀI TOÁN THỰC TẾ & MỤC TIÊU GIẢI PHÁP", "Ứng dụng Computer Vision phát hiện sớm bệnh tật, bảo đảm phúc lợi đàn bò và tối ưu năng suất sữa", "PHẦN I // TỔNG QUAN")

    # Left: Image container
    img4_path = os.path.join(MEDIA_DIR, "image4.png")
    left_w = 8200000
    if os.path.exists(img4_path):
        img_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 700000, 2200000, left_w, 6800000)
        img_card.fill.solid()
        img_card.fill.fore_color.rgb = CARD_BG
        img_card.line.color.rgb = CARD_BORDER

        slide.shapes.add_picture(img4_path, 850000, 2350000, left_w - 300000, 4800000)

        cap = slide.shapes.add_textbox(850000, 7250000, left_w - 300000, 1600000)
        tf = cap.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = "Hình 1: Thị giác máy tính nhận diện cá thể, tư thế và trạng thái vú/sữa theo thời gian thực"
        p.font.name = "Segoe UI"
        p.font.size = Pt(12)
        p.font.bold = True
        p.font.color.rgb = NAVY
        p2 = tf.add_paragraph()
        p2.text = "Camera tự động gán nhãn [OK] Điểm 0-Khỏe (Đứng), năng suất sữa 28.5L/ngày, kiểm tra độ đồng đều bầu vú mà không cần nhân công tiếp xúc."
        p2.font.name = "Segoe UI"
        p2.font.size = Pt(11)
        p2.font.color.rgb = MUTED_TEXT

    # Right: 3 Cards
    rx = 9300000
    rw = 8288000
    ch = 2150000
    gap = 200000

    # Card 1: Thách thức
    add_card(slide, rx, 2200000, rw, ch, "1. Thách thức ngành chăn nuôi sữa công nghiệp", [
        ("Thiệt hại nghiêm trọng", "Què móng (Lameness) là nguyên nhân gây tổn thất kinh tế lớn thứ 2 chỉ sau bệnh sinh sản."),
        ("Phát hiện muộn", "Quan sát thủ công bằng mắt thường chỉ nhận biết khi bò đã què nặng (Điểm 3-4), làm giảm 15-25% sản lượng sữa."),
        ("Nhược điểm cảm biến cơ học", "Vòng đeo cổ hoặc chân gây trầy xước mô, chi phí thay pin định kỳ rất lớn và dễ rơi rớt.")
    ], top_stripe_color=RED, body_size=Pt(11))

    # Card 2: Đột phá
    add_card(slide, rx, 2200000 + ch + gap, rw, ch, "2. Đột phá từ Sumo AI Vision Solution", [
        ("100% Không xâm lấn (Non-invasive)", "Giám sát thuần túy qua camera IP, không gắn bất kỳ thiết bị nào lên cơ thể bò."),
        ("Giám sát liên tục 24/7", "Tự động phân tích động học khi đàn bò di chuyển qua lối đi vắt sữa hàng ngày."),
        ("Cảnh báo sớm trước 7-14 ngày", "Phát hiện ngay từ giai đoạn chớm viêm móng (Điểm 1-2) trước khi triệu chứng bộc lộ rõ rệt.")
    ], top_stripe_color=TECH_BLUE, body_size=Pt(11))

    # Card 3: Mục tiêu
    add_card(slide, rx, 2200000 + (ch + gap)*2, rw, ch, "3. Mục tiêu định lượng dự án (Target KPIs)", [
        ("Giảm tỷ lệ bệnh", "Kéo giảm tỷ lệ bò què toàn đàn từ mức >18% xuống dưới 5% bền vững."),
        ("Bảo toàn năng suất sữa", "Tăng sản lượng sữa bình quân đạt +1.5 đến +2.0 lít/con/ngày nhờ loại trừ stress đau đớn."),
        ("Tối ưu chi phí", "Cắt giảm 40% chi phí thuốc kháng sinh thú y và tiết kiệm 50% giờ công tuần tra của nhân sự.")
    ], top_stripe_color=GOLD, body_size=Pt(11))

def build_slide_6(slide):
    # Flagship 5-Layer System Architecture
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    add_header(slide, "KIẾN TRÚC QUẢN LÝ & ĐIỀU KHIỂN TÍCH HỢP 5 LỚP — SMART DAIRY",
               "Phối hợp Đám mây – Biên – Thiết bị hiện trường  ·  Bản sao số 3D  ·  Vận hành khép kín O&M",
               "PHẦN II // KIẾN TRÚC HỆ THỐNG")

    # Left Column: 5 Layer Boxes
    layers = [
        ("5", "LỚP 5: ĐIỀU KHIỂN TẬP TRUNG & ĐÁM MÂY (OCC & CLOUD PLATFORM)",
         "Trung tâm điều hành OCC trang trại · Big Data Lake · Phân tích báo cáo dịch tễ toàn đàn · RESTful API ERP"),
        ("4", "LỚP 4: ỨNG DỤNG NỀN TẢNG (PLATFORM & DIGITAL TWIN)",
         "Bản sao số 3D chuồng trại (Digital Twin) · Dashboard giám sát trực quan thời gian thực · Cảnh báo SMS/App · Nhật ký y tế"),
        ("3", "LỚP 3: ĐIỆN TOÁN BIÊN & GATEWAY (EDGE AI COMPUTING)",
         "Máy chủ biên công nghiệp Edge IPC (NVIDIA GPU) · Suy luận AI thời gian thực (<35ms) · Bộ đệm ngoại tuyến khi đứt cáp"),
        ("2", "LỚP 2: CẢM NHẬN & THỰC THI THIẾT BỊ (SENSING & ACTUATION)",
         "Camera AI IP PoE chuẩn IP67 · Đầu đọc thẻ tai RFID UHF · Cổng phân luồng tách đàn cơ điện tử tự động · Đèn còi báo"),
        ("1", "LỚP 1: HIỆN TRƯỜNG CHUỒNG TRẠI (FIELD & SCENARIO DOMAIN)",
         "Khu chuồng nuôi tự do (Free-stall) · Hành lang dẫn vào trạm vắt sữa · Bệnh xá cách ly thú y · Bãi chăn thả ngoài trời")
    ]

    lx = 700000
    lw = 10800000
    lh = 1100000
    lgap = 120000
    ly_start = 2200000

    for idx, (num, l_title, l_desc) in enumerate(layers):
        ly = ly_start + idx * (lh + lgap)
        l_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, lx, ly, lw, lh)
        l_box.fill.solid()
        l_box.fill.fore_color.rgb = CARD_BG
        l_box.line.color.rgb = CARD_BORDER

        # Number Square Badge
        nb = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, lx + 200000, ly + 180000, 750000, 750000)
        nb.fill.solid()
        nb.fill.fore_color.rgb = NAVY if idx != 2 else GOLD
        nb.line.fill.background()
        tf = nb.text_frame
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = tf.paragraphs[0]
        p.text = num
        p.alignment = PP_ALIGN.CENTER
        p.font.name = "Segoe UI"
        p.font.size = Pt(22)
        p.font.bold = True
        p.font.color.rgb = WHITE

        # Title
        tb_t = slide.shapes.add_textbox(lx + 1150000, ly + 150000, lw - 1350000, 400000)
        tf_t = tb_t.text_frame
        tf_t.word_wrap = True
        tf_t.margin_left = tf_t.margin_top = 0
        p = tf_t.paragraphs[0]
        p.text = l_title
        p.font.name = "Segoe UI"
        p.font.size = Pt(13)
        p.font.bold = True
        p.font.color.rgb = NAVY

        # Description
        tb_d = slide.shapes.add_textbox(lx + 1150000, ly + 580000, lw - 1350000, 480000)
        tf_d = tb_d.text_frame
        tf_d.word_wrap = True
        tf_d.margin_left = tf_d.margin_top = 0
        p = tf_d.paragraphs[0]
        p.text = l_desc
        p.font.name = "Segoe UI"
        p.font.size = Pt(11)
        p.font.color.rgb = DARK_TEXT

    # Right Column: VÒNG KÍN NGHIỆP VỤ 6 BƯỚC
    rx = 11900000
    rw = 5688000
    rh = 5980000
    r_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, rx, ly_start, rw, rh)
    r_card.fill.solid()
    r_card.fill.fore_color.rgb = WHITE
    r_card.line.color.rgb = CARD_BORDER

    # Header of closed loop
    r_bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, rx + 30000, ly_start + 30000, rw - 60000, 80000)
    r_bar.fill.solid()
    r_bar.fill.fore_color.rgb = TECH_BLUE
    r_bar.line.fill.background()

    tb_rh = slide.shapes.add_textbox(rx + 250000, ly_start + 180000, rw - 500000, 450000)
    tf_rh = tb_rh.text_frame
    p = tf_rh.paragraphs[0]
    p.text = "VÒNG KÍN NGHIỆP VỤ (6 BƯỚC)"
    p.font.name = "Segoe UI"
    p.font.size = Pt(15)
    p.font.bold = True
    p.font.color.rgb = NAVY

    loop_steps = [
        ("01", "Thu thập dữ liệu", "Camera IP Full HD & Đầu đọc thẻ tai RFID UHF"),
        ("02", "AI phân tích động học", "Mạng nơ-ron trích xuất 17 điểm khớp xương"),
        ("03", "Sàng lọc bệnh lý sớm", "Chấm điểm Locomotion Score phân loại mức độ"),
        ("04", "Cảnh báo thông minh", "Gửi tin nhắn tức thì qua App di động & OCC"),
        ("05", "Tách đàn & Điều trị", "Cổng cơ điện tử tự động chuyển hướng bò bệnh"),
        ("06", "Nghiệm thu hồi phục", "Tái kiểm tra khi tái nhập đàn; khép kín vòng lặp")
    ]

    step_h = 760000
    step_gap = 90000
    step_y_start = ly_start + 680000
    for idx, (s_num, s_title, s_sub) in enumerate(loop_steps):
        sy = step_y_start + idx * (step_h + step_gap)
        s_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, rx + 250000, sy, rw - 500000, step_h)
        s_box.fill.solid()
        s_box.fill.fore_color.rgb = CARD_BG
        s_box.line.color.rgb = CARD_BORDER

        # Number pill
        np = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, rx + 350000, sy + 140000, 480000, 480000)
        np.fill.solid()
        np.fill.fore_color.rgb = TECH_BLUE
        np.line.fill.background()
        tf = np.text_frame
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = tf.paragraphs[0]
        p.text = s_num
        p.alignment = PP_ALIGN.CENTER
        p.font.name = "Segoe UI"
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = WHITE

        tb_st = slide.shapes.add_textbox(rx + 920000, sy + 100000, rw - 1250000, 320000)
        tf_st = tb_st.text_frame
        tf_st.word_wrap = True
        tf_st.margin_left = tf_st.margin_top = 0
        p = tf_st.paragraphs[0]
        p.text = s_title
        p.font.name = "Segoe UI"
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = NAVY

        tb_ss = slide.shapes.add_textbox(rx + 920000, sy + 400000, rw - 1250000, 300000)
        tf_ss = tb_ss.text_frame
        tf_ss.word_wrap = True
        tf_ss.margin_left = tf_ss.margin_top = 0
        p = tf_ss.paragraphs[0]
        p.text = s_sub
        p.font.name = "Segoe UI"
        p.font.size = Pt(9)
        p.font.color.rgb = DARK_TEXT

    # Loop arrow label
    loop_lbl = slide.shapes.add_textbox(rx + 250000, ly_start + rh - 380000, rw - 500000, 300000)
    tf_ll = loop_lbl.text_frame
    p = tf_ll.paragraphs[0]
    p.text = "↻ Vòng lặp đóng kín liên tục — Tự động học & Cải tiến"
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(10)
    p.font.bold = True
    p.font.color.rgb = TECH_BLUE

    # Bottom Full-Width Bar: VÒNG ĐỜI DỰ ÁN
    by = 8350000
    bh = 1350000
    bw = 16888000
    b_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, lx, by, bw, bh)
    b_card.fill.solid()
    b_card.fill.fore_color.rgb = CARD_BG
    b_card.line.color.rgb = CARD_BORDER

    # Bottom title
    tb_bt = slide.shapes.add_textbox(lx + 250000, by + 100000, bw - 500000, 320000)
    tf_bt = tb_bt.text_frame
    p = tf_bt.paragraphs[0]
    p.text = "MỘT NỀN TẢNG XUYÊN SUỐT VÒNG ĐỜI DỰ ÁN TRANG TRẠI"
    p.font.name = "Segoe UI"
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = NAVY

    phases = [
        ("GIAI ĐOẠN 1: TRƯỚC TRIỂN KHAI", "Khảo sát kiến trúc chuồng trại · Đánh giá góc đặt camera · Thiết kế mạng PoE"),
        ("GIAI ĐOẠN 2: TRONG TRIỂN KHAI", "Lắp đặt camera IP & Cổng tách đàn · Cấu hình trạm Edge AI · Hiệu chuẩn mô hình"),
        ("GIAI ĐOẠN 3: SAU TRIỂN KHAI", "Vận hành giám sát 24/7 · Cập nhật mô hình tự động · Đào tạo nhân sự & Tối ưu O&M")
    ]
    pw = 5300000
    for idx, (p_t, p_d) in enumerate(phases):
        px = lx + 250000 + idx * (pw + 300000)
        p_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, px, by + 450000, pw, 780000)
        p_box.fill.solid()
        p_box.fill.fore_color.rgb = WHITE
        p_box.line.color.rgb = CARD_BORDER
        tf = p_box.text_frame
        tf.word_wrap = True
        p1 = tf.paragraphs[0]
        p1.text = p_t
        p1.font.name = "Segoe UI"
        p1.font.size = Pt(10)
        p1.font.bold = True
        p1.font.color.rgb = TECH_BLUE
        p2 = tf.add_paragraph()
        p2.text = p_d
        p2.font.name = "Segoe UI"
        p2.font.size = Pt(9)
        p2.font.color.rgb = DARK_TEXT

def build_slide_7(slide):
    # Điện toán biên & Luồng dữ liệu thời gian thực
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    add_header(slide, "ĐIỆN TOÁN BIÊN & LUỒNG XỬ LÝ DỮ LIỆU THỜI GIAN THỰC",
               "Cơ chế xử lý phân tán tối ưu băng thông mạng và đảm bảo độ trễ phản hồi cực thấp",
               "PHẦN II // KIẾN TRÚC KỸ THUẬT")

    col_w = 5300000
    col_h = 7200000
    col_gap = 494000
    top_y = 2250000

    # Column 1: Hiện trường
    add_card(slide, 700000, top_y, col_w, col_h, "1. HIỆN TRƯỜNG CHUỒNG TRẠI", [
        ("Thiết bị thu hình", "Camera công nghiệp IP PoE chuẩn ngoài trời IP67, góc siêu rộng 120°, 1080p@30fps."),
        ("Định danh RFID", "Đầu đọc RFID tần số UHF bắt mã thẻ tai cá thể khi bò di chuyển qua cổng hành lang."),
        ("Cơ cấu chấp hành", "Cổng xoay tách đàn tự động điều khiển bằng PLC tín hiệu khí nén/động cơ servo."),
        ("Hạ tầng kết nối", "Mạng cáp công nghiệp chống nhiễu Cat6 STP, kết nối switch PoE quản lý tập trung."),
        ("Ưu điểm hiện trường", "Chống chịu hoàn toàn môi trường bụi bặm, hơi ẩm cao và amoniac chuồng trại.")
    ], top_stripe_color=TECH_BLUE, body_size=Pt(12))

    # Column 2: Máy chủ biên
    add_card(slide, 700000 + col_w + col_gap, top_y, col_w, col_h, "2. TRẠM ĐIỆN TOÁN BIÊN (EDGE AI)", [
        ("Phần cứng chuyên dụng", "Máy tính biên công nghiệp Edge IPC trang bị NVIDIA Jetson / RTX GPU chuyên xử lý AI."),
        ("Thuật toán cục bộ", "Mô hình YOLOv8-Pose tối ưu TensorRT thực hiện suy luận trực tiếp tại chuồng nuôi."),
        ("Thời gian xử lý", "Độ trễ suy luận < 35ms/frame; Ra quyết định đóng mở cổng phân luồng < 1.0 giây."),
        ("Bộ đệm ngoại tuyến", "Tự động lưu trữ dữ liệu tại chỗ (Offline Buffer) khi mất kết nối internet, tự đồng bộ khi có mạng."),
        ("An toàn dữ liệu", "Xử lý video tại chỗ, không truyền luồng video thô lên mạng, bảo mật thông tin tuyệt đối.")
    ], top_stripe_color=GOLD, body_size=Pt(12))

    # Column 3: Cloud & OCC
    add_card(slide, 700000 + (col_w + col_gap)*2, top_y, col_w, col_h, "3. ĐÁM MÂY & TRUNG TÂM OCC", [
        ("Đồng bộ siêu dữ liệu", "Chỉ gửi Metadata (Mã bò, Điểm dáng đi, Timestamp, Tọa độ bất thường) và clip 3s trường hợp bệnh."),
        ("Tiết kiệm 95% băng thông", "Vận hành hoàn toàn mượt mà trên đường truyền 4G/cáp quang vùng sâu nông thôn."),
        ("Dashboard quản trị", "Bản sao số 3D chuồng trại, biểu đồ dịch tễ toàn trang trại, theo dõi tiến độ điều trị theo thời gian thực."),
        ("Hệ thống cảnh báo", "Tự động gửi thông báo đẩy (Push notification) qua App kỹ sư thú y & tin nhắn SMS."),
        ("Tích hợp mở", "Cung cấp RESTful API tiêu chuẩn kết nối dễ dàng vào hệ thống ERP / SCADA hiện hữu.")
    ], top_stripe_color=DEEP_BLUE, body_size=Pt(12))

def build_slide_9(slide):
    # Quy trình vận hành nghiệp vụ 6 bước khép kín
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    add_header(slide, "QUY TRÌNH VẬN HÀNH NGHIỆP VỤ 6 BƯỚC KHÉP KÍN",
               "Chu trình chuẩn hóa O&M đảm bảo can thiệp thú y tức thì và theo dõi triệt để đến khi khỏi bệnh",
               "PHẦN III // CLOSED-LOOP O&M")

    steps = [
        ("BƯỚC 01", "THU THẬP DỮ LIỆU", "DATA INGESTION",
         [("Thiết bị", "Camera IP PoE + Đầu đọc thẻ tai RFID UHF."),
          ("Cơ chế", "Bò đi qua luồng; camera quay liên tục, RFID bắt mã cá thể đồng thời."),
          ("Đầu ra", "Luồng video Full HD kèm ID mã hóa.")], TECH_BLUE),

        ("BƯỚC 02", "AI PHÂN TÍCH ĐỘNG HỌC", "EDGE AI ANALYTICS",
         [("Mô hình", "Mạng nơ-ron Pose Estimation tối ưu trên GPU biên."),
          ("Cơ chế", "Trích xuất 17 điểm khớp xương theo thời gian thực."),
          ("Đặc trưng", "Đo góc uốn sống lưng, chu kỳ sải chân, thời gian tiếp đất.")], TECH_BLUE),

        ("BƯỚC 03", "SÀNG LỌC BỆNH LÝ SỚM", "CLINICAL TRIAGE",
         [("Tiêu chuẩn", "Thang đo vận động chuẩn quốc tế (Locomotion Score 1-5)."),
          ("Phân loại", "Khỏe mạnh (1), Nghi ngờ khập khiểng (2), Què nặng (3-5)."),
          ("Độ tin cậy", "Lọc nhiễu chuyển động bằng thuật toán Kalman Filter.")], GOLD),

        ("BƯỚC 04", "CẢNH BÁO THÔNG MINH", "INTELLIGENT ALERT",
         [("Kênh phát", "Ứng dụng di động thú y + Màn hình điều hành OCC."),
          ("Nội dung", "Mã bò, mức độ què, clip 3s triệu chứng, đề xuất phác đồ."),
          ("Thời gian", "Gửi cảnh báo trong vòng < 5 giây sau khi phát hiện.")], GOLD),

        ("BƯỚC 05", "TÁCH ĐÀN & ĐIỀU TRỊ", "AUTO INTERVENTION",
         [("Thực thi", "Cổng phân luồng cơ điện tử (Auto-sorting gate)."),
          ("Hành động", "PLC gạt cổng tự động đưa bò bệnh vào khu cách ly điều trị."),
          ("Lợi ích", "Không cần nhân công rượt đuổi gây stress cho đàn bò.")], RED),

        ("BƯỚC 06", "NGHIỆM THU HỒI PHỤC", "RECOVERY VERIFY",
         [("Đóng vòng lặp", "Camera quét lại khi bò được thả về đàn chung."),
          ("Đánh giá", "Nếu đạt Điểm 1 -> Đóng bệnh án; Nếu còn đau -> Gia hạn."),
          ("Học tăng cường", "Dữ liệu hồi phục được nạp lại để tái huấn luyện AI.")], GREEN)
    ]

    card_w = 5300000
    card_h = 3450000
    col_gap = 494000
    row_gap = 300000
    top_y = 2250000

    for idx, (b_code, b_title, b_eng, bullets, stripe_c) in enumerate(steps):
        col = idx % 3
        row = idx // 3
        cx = 700000 + col * (card_w + col_gap)
        cy = top_y + row * (card_h + row_gap)

        card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, cx, cy, card_w, card_h)
        card.fill.solid()
        card.fill.fore_color.rgb = CARD_BG
        card.line.color.rgb = CARD_BORDER

        # Top stripe
        st = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, cx + 40000, cy + 30000, card_w - 80000, 70000)
        st.fill.solid()
        st.fill.fore_color.rgb = stripe_c
        st.line.fill.background()

        # Step badge
        sp = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, cx + 200000, cy + 160000, 1100000, 360000)
        sp.fill.solid()
        sp.fill.fore_color.rgb = stripe_c
        sp.line.fill.background()
        tf = sp.text_frame
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = tf.paragraphs[0]
        p.text = b_code
        p.alignment = PP_ALIGN.CENTER
        p.font.name = "Segoe UI"
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = WHITE

        # Title
        tb_t = slide.shapes.add_textbox(cx + 1400000, cy + 140000, card_w - 1600000, 400000)
        tf_t = tb_t.text_frame
        tf_t.word_wrap = True
        tf_t.margin_left = tf_t.margin_top = 0
        p = tf_t.paragraphs[0]
        p.text = b_title
        p.font.name = "Segoe UI"
        p.font.size = Pt(13)
        p.font.bold = True
        p.font.color.rgb = NAVY

        tb_e = slide.shapes.add_textbox(cx + 1400000, cy + 480000, card_w - 1600000, 250000)
        tf_e = tb_e.text_frame
        p = tf_e.paragraphs[0]
        p.text = b_eng
        p.font.name = "Segoe UI"
        p.font.size = Pt(9)
        p.font.color.rgb = MUTED_TEXT

        # Bullets
        tb_b = slide.shapes.add_textbox(cx + 200000, cy + 850000, card_w - 400000, card_h - 950000)
        tf_b = tb_b.text_frame
        tf_b.word_wrap = True
        tf_b.margin_left = tf_b.margin_top = 0
        for b_idx, (b_lead, b_body) in enumerate(bullets):
            p = tf_b.paragraphs[0] if b_idx == 0 else tf_b.add_paragraph()
            p.space_after = Pt(4)
            r1 = p.add_run()
            r1.text = "• " + b_lead + ": "
            r1.font.name = "Segoe UI"
            r1.font.size = Pt(10)
            r1.font.bold = True
            r1.font.color.rgb = NAVY
            r2 = p.add_run()
            r2.text = b_body
            r2.font.name = "Segoe UI"
            r2.font.size = Pt(10)
            r2.font.color.rgb = DARK_TEXT

def build_slide_11(slide):
    # Phân tích tư thế & Chẩn đoán dáng đi (Locomotion & Gait Analysis)
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    add_header(slide, "PHÂN TÍCH TƯ THẾ CƠ THỂ & CHẨN ĐOÁN BỆNH MÓNG",
               "Trích xuất 17 điểm khung xương theo thời gian thực để lượng hóa mức độ khập khiểng chuẩn quốc tế",
               "PHẦN IV // THỊ GIÁC AI")

    # Col 1: Ảnh 6 (Điểm 2)
    img6_path = os.path.join(MEDIA_DIR, "image6.png")
    c1_x = 700000
    c_w = 5400000
    top_y = 2200000
    c_h = 7400000

    card1 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, c1_x, top_y, c_w, c_h)
    card1.fill.solid()
    card1.fill.fore_color.rgb = CARD_BG
    card1.line.color.rgb = CARD_BORDER

    # Top bar
    b1 = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, c1_x + 40000, top_y + 30000, c_w - 80000, 70000)
    b1.fill.solid()
    b1.fill.fore_color.rgb = GOLD
    b1.line.fill.background()

    tb1 = slide.shapes.add_textbox(c1_x + 200000, top_y + 140000, c_w - 40000, 480000)
    tf1 = tb1.text_frame
    p = tf1.paragraphs[0]
    p.text = "TRƯỜNG HỢP 1: KHẬP KHIỂNG NHẸ (ĐIỂM 2)"
    p.font.name = "Segoe UI"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = NAVY

    if os.path.exists(img6_path):
        slide.shapes.add_picture(img6_path, c1_x + 200000, top_y + 650000, c_w - 400000, 3600000)

    tb1_b = slide.shapes.add_textbox(c1_x + 200000, top_y + 4400000, c_w - 400000, 2800000)
    tf1_b = tb1_b.text_frame
    tf1_b.word_wrap = True
    specs1 = [
        ("Chẩn đoán AI", "Điểm 2: Què rõ rệt [Chân sau phải (RH)] — Lệch 95% | 70pts."),
        ("Động học dáng đi", "Sống lưng bắt đầu cong nhẹ khi di chuyển; nhịp bước hơi ngập ngừng."),
        ("Năng suất sữa", "32.5 Lít/ngày (bắt đầu có xu hướng giảm nhẹ nếu không can thiệp)."),
        ("Khuyến nghị thú y", "Gọt móng kiểm tra kẽ móng, xịt sát trùng tại chỗ; khỏi sau 48h.")
    ]
    for s_idx, (lead, body) in enumerate(specs1):
        p = tf1_b.paragraphs[0] if s_idx == 0 else tf1_b.add_paragraph()
        p.space_after = Pt(4)
        r1 = p.add_run()
        r1.text = "• " + lead + ": "
        r1.font.name = "Segoe UI"
        r1.font.size = Pt(10)
        r1.font.bold = True
        r1.font.color.rgb = NAVY
        r2 = p.add_run()
        r2.text = body
        r2.font.name = "Segoe UI"
        r2.font.size = Pt(10)
        r2.font.color.rgb = DARK_TEXT

    # Col 2: Ảnh 7 (Điểm 3)
    img7_path = os.path.join(MEDIA_DIR, "image7.png")
    c2_x = 700000 + c_w + 344000

    card2 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, c2_x, top_y, c_w, c_h)
    card2.fill.solid()
    card2.fill.fore_color.rgb = CARD_BG
    card2.line.color.rgb = CARD_BORDER

    b2 = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, c2_x + 40000, top_y + 30000, c_w - 80000, 70000)
    b2.fill.solid()
    b2.fill.fore_color.rgb = RED
    b2.line.fill.background()

    tb2 = slide.shapes.add_textbox(c2_x + 200000, top_y + 140000, c_w - 40000, 480000)
    tf2 = tb2.text_frame
    p = tf2.paragraphs[0]
    p.text = "TRƯỜNG HỢP 2: QUÈ RẤT NẶNG (ĐIỂM 3+)"
    p.font.name = "Segoe UI"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = RED

    if os.path.exists(img7_path):
        slide.shapes.add_picture(img7_path, c2_x + 200000, top_y + 650000, c_w - 400000, 3600000)

    tb2_b = slide.shapes.add_textbox(c2_x + 200000, top_y + 4400000, c_w - 400000, 2800000)
    tf2_b = tb2_b.text_frame
    tf2_b.word_wrap = True
    specs2 = [
        ("Chẩn đoán AI", "Điểm 3: Què rất nặng (Lệch chịu lực 27%) | 25pts."),
        ("Động học dáng đi", "Sống lưng gù cong ngay cả khi đứng yên; đầu gật gù mạnh khi bước; nhấc chân đau liên tục."),
        ("Năng suất sữa", "Tụt giảm nghiêm trọng còn 24.1 Lít/ngày (-26% tổn thất sản lượng)."),
        ("Khuyến nghị thú y", "Tách đàn cách ly khẩn cấp; điều trị kháng sinh và xử lý loét đế móng.")
    ]
    for s_idx, (lead, body) in enumerate(specs2):
        p = tf2_b.paragraphs[0] if s_idx == 0 else tf2_b.add_paragraph()
        p.space_after = Pt(4)
        r1 = p.add_run()
        r1.text = "• " + lead + ": "
        r1.font.name = "Segoe UI"
        r1.font.size = Pt(10)
        r1.font.bold = True
        r1.font.color.rgb = NAVY
        r2 = p.add_run()
        r2.text = body
        r2.font.name = "Segoe UI"
        r2.font.size = Pt(10)
        r2.font.color.rgb = DARK_TEXT

    # Col 3: 4 Tiêu chí động học
    c3_x = c2_x + c_w + 344000
    c3_w = 5400000
    add_card(slide, c3_x, top_y, c3_w, c_h, "4 TIÊU CHÍ ĐỘNG HỌC AI TRÍCH XUẤT", [
        ("1. Góc cong sống lưng (Back Arch Angle)",
         "Đo độ võng/gù của đường sống lưng giữa các khớp bả vai, hông và đuôi. Bò khỏe có lưng thẳng khi đi; bò đau móng có lưng gù vòng cung."),
        ("2. Độ đối xứng sải chân (Stride Asymmetry)",
         "So sánh độ dài và thời gian hoàn thành bước chân giữa bên trái và bên phải. Độ lệch >15% là dấu hiệu tổn thương chi tương ứng."),
        ("3. Thời gian tiếp đất của móng (Stance Duration)",
         "Móng đau sẽ có thời gian chạm đất ngắn hơn rõ rệt (rút chân nhanh) và phân bổ trọng lượng cơ thể dồn sang các chân lành."),
        ("4. Biên độ gật gù của đầu (Head Bobbing)",
         "Đầu bò hạ thấp khi chân lành chạm đất và nhấc cao đột ngột khi chân đau tiếp xúc để giảm áp lực dồn lên móng viêm."),
        ("Quy chuẩn y khoa", "Tự động chuẩn hóa theo Thang đo 5 điểm Sprecher được khuyến nghị bởi Hiệp hội Thú y Bò sữa Quốc tế.")
    ], top_stripe_color=TECH_BLUE, body_size=Pt(11))

def build_slide_12(slide):
    # Tập dữ liệu & Khả năng thích ứng chuồng trại
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    add_header(slide, "TẬP DỮ LIỆU HUẤN LUYỆN ĐỘC QUYỀN & KHẢ NĂNG THÍCH ỨNG HIỆN TRƯỜNG",
               "Mô hình được huấn luyện trên hàng chục nghìn mẫu thực địa tại các trang trại quy mô lớn",
               "PHẦN IV // DỮ LIỆU & HUẤN LUYỆN")

    img8_path = os.path.join(MEDIA_DIR, "image8.jpeg")
    img9_path = os.path.join(MEDIA_DIR, "image9.png")

    top_y = 2200000
    w_left = 5500000
    w_mid = 4800000
    w_right = 5888000

    # Box 1: Image 8 (Dataset grid)
    b1 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 700000, top_y, w_left, 7400000)
    b1.fill.solid()
    b1.fill.fore_color.rgb = CARD_BG
    b1.line.color.rgb = CARD_BORDER
    tb1_t = slide.shapes.add_textbox(900000, top_y + 150000, w_left - 400000, 450000)
    p = tb1_t.text_frame.paragraphs[0]
    p.text = "TẬP DỮ LIỆU CHÚ THÍCH ĐA DẠNG"
    p.font.name = "Segoe UI"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = NAVY

    if os.path.exists(img8_path):
        slide.shapes.add_picture(img8_path, 900000, top_y + 650000, w_left - 400000, 4800000)

    tb1_c = slide.shapes.add_textbox(900000, top_y + 5600000, w_left - 400000, 1800000)
    tf = tb1_c.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = "Hình 2: Tập dữ liệu huấn luyện đa điều kiện môi trường"
    p.font.name = "Segoe UI"
    p.font.size = Pt(11)
    p.font.bold = True
    p.font.color.rgb = NAVY
    p2 = tf.add_paragraph()
    p2.text = "Thu thập hình ảnh thực tế từ các góc máy ngang tầm mắt, góc dốc và ánh sáng thay đổi. Bổ sung dữ liệu che khuất bởi rào chắn để nâng cao độ bền vững của mô hình."
    p2.font.name = "Segoe UI"
    p2.font.size = Pt(10)
    p2.font.color.rgb = DARK_TEXT

    # Box 2: Image 9 (Barn ceiling view)
    m_x = 700000 + w_left + 350000
    b2 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, m_x, top_y, w_mid, 7400000)
    b2.fill.solid()
    b2.fill.fore_color.rgb = CARD_BG
    b2.line.color.rgb = CARD_BORDER
    tb2_t = slide.shapes.add_textbox(m_x + 200000, top_y + 150000, w_mid - 400000, 450000)
    p = tb2_t.text_frame.paragraphs[0]
    p.text = "GIÁM SÁT ĐA ĐỐI TƯỢNG TỪ TRÊN CAO"
    p.font.name = "Segoe UI"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = NAVY

    if os.path.exists(img9_path):
        slide.shapes.add_picture(img9_path, m_x + 200000, top_y + 650000, w_mid - 400000, 4800000)

    tb2_c = slide.shapes.add_textbox(m_x + 200000, top_y + 5600000, w_mid - 400000, 1800000)
    tf2 = tb2_c.text_frame
    tf2.word_wrap = True
    p = tf2.paragraphs[0]
    p.text = "Hình 3: Góc nhìn trần nhà (Top-down) chuồng nuôi"
    p.font.name = "Segoe UI"
    p.font.size = Pt(11)
    p.font.bold = True
    p.font.color.rgb = NAVY
    p2 = tf2.add_paragraph()
    p2.text = "AI trích xuất khung xương đồng thời cho 9-12 cá thể trong khu vực nằm nghỉ; phân biệt chính xác trạng thái nghỉ ngơi, nhai lại và bất đối xứng cơ thể."
    p2.font.name = "Segoe UI"
    p2.font.size = Pt(10)
    p2.font.color.rgb = DARK_TEXT

    # Box 3: 3 Đặc tính kỹ thuật
    r_x = m_x + w_mid + 350000
    add_card(slide, r_x, top_y, w_right, 7400000, "ĐẶC TÍNH KỸ THUẬT VƯỢT TRỘI", [
        ("Kháng vật cản che khuất (Occlusion Handling)",
         "Thuật toán bù trừ khớp xương ước lượng chính xác vị trí các điểm giải phẫu ngay cả khi 30-40% thân bò bị giấu sau cột bê tông hoặc hàng rào sắt."),
        ("Bền bỉ với ánh sáng phức tạp (Lighting Invariant)",
         "Mạng nơ-ron được huấn luyện với các lớp tăng cường dữ liệu (Data Augmentation) chịu được chói lóa ánh nắng hè cũng như điều kiện bóng mờ ban đêm."),
        ("Không tráo đổi định danh (Anti-ID-Switch Tracking)",
         "Sự kết hợp giữa Re-Identification quang học và thẻ tai RFID loại trừ triệt để hiện tượng mất dấu khi đàn bò đi chen chúc hoặc vượt cắt mặt nhau."),
        ("Triển khai linh hoạt",
         "Tương thích với hầu hết camera IP giám sát sẵn có tại trang trại TH True Milk mà không cần đầu tư thay thế hệ thống camera mới.")
    ], top_stripe_color=TECH_BLUE, body_size=Pt(11))

def build_slide_14(slide):
    # Ma trận nhầm lẫn & Đánh giá định lượng
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    add_header(slide, "MA TRẬN NHẦM LẪN & ĐÁNH GIÁ ĐỊNH LƯỢNG THỰC TẾ",
               "Kết quả kiểm thử trên 20.717 cá thể bò trong điều kiện môi trường sản xuất thực tế",
               "PHẦN V // KẾT QUẢ THỰC NGHIỆM")

    img12_path = os.path.join(MEDIA_DIR, "image12.png")
    img13_path = os.path.join(MEDIA_DIR, "image13.png")

    top_y = 2200000
    mw = 5300000
    mh = 7400000

    # Card 1: Counts Matrix
    c1 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 700000, top_y, mw, mh)
    c1.fill.solid()
    c1.fill.fore_color.rgb = CARD_BG
    c1.line.color.rgb = CARD_BORDER

    tb1 = slide.shapes.add_textbox(900000, top_y + 150000, mw - 400000, 450000)
    p = tb1.text_frame.paragraphs[0]
    p.text = "MA TRẬN NHẦM LẪN (SỐ LƯỢNG MẪU)"
    p.font.name = "Segoe UI"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = NAVY

    if os.path.exists(img12_path):
        slide.shapes.add_picture(img12_path, 850000, top_y + 650000, mw - 300000, 4800000)

    tb1_d = slide.shapes.add_textbox(900000, top_y + 5600000, mw - 400000, 1600000)
    tf1 = tb1_d.text_frame
    tf1.word_wrap = True
    p = tf1.paragraphs[0]
    p.text = "20.717 cá thể phát hiện chính xác"
    p.font.name = "Segoe UI"
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = NAVY
    p2 = tf1.add_paragraph()
    p2.text = "Tổng số lượng mẫu phát hiện đúng (True Positive) đạt 20.717 trường hợp trên tập dữ liệu kiểm thử thực tế độc lập."
    p2.font.name = "Segoe UI"
    p2.font.size = Pt(10)
    p2.font.color.rgb = DARK_TEXT

    # Card 2: Normalized Matrix
    m2_x = 700000 + mw + 350000
    c2 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, m2_x, top_y, mw, mh)
    c2.fill.solid()
    c2.fill.fore_color.rgb = CARD_BG
    c2.line.color.rgb = CARD_BORDER

    tb2 = slide.shapes.add_textbox(m2_x + 200000, top_y + 150000, mw - 400000, 450000)
    p = tb2.text_frame.paragraphs[0]
    p.text = "MA TRẬN NHẦM LẪN CHUẨN HÓA"
    p.font.name = "Segoe UI"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = NAVY

    if os.path.exists(img13_path):
        slide.shapes.add_picture(img13_path, m2_x + 150000, top_y + 650000, mw - 300000, 4800000)

    tb2_d = slide.shapes.add_textbox(m2_x + 200000, top_y + 5600000, mw - 400000, 1600000)
    tf2 = tb2_d.text_frame
    tf2.word_wrap = True
    p = tf2.paragraphs[0]
    p.text = "Tỷ lệ True-Positive đạt 79%"
    p.font.name = "Segoe UI"
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = TECH_BLUE
    p2 = tf2.add_paragraph()
    p2.text = "Trong môi trường chuồng trại phức tạp có hàng rào sắt che khuất và di chuyển liên tục, tỷ lệ nhận diện đúng 79% là chỉ số dẫn đầu thị trường."
    p2.font.name = "Segoe UI"
    p2.font.size = Pt(10)
    p2.font.color.rgb = DARK_TEXT

    # Card 3: Metrics summary
    m3_x = m2_x + mw + 350000
    m3_w = 5588000
    add_card(slide, m3_x, top_y, m3_w, mh, "Ý NGHĨA KỸ THUẬT & ĐÁNH GIÁ", [
        ("Quy mô kiểm thử thực tế",
         "Tập dữ liệu kiểm thử bao gồm hơn 35.000 khung hình thực nghiệm, phản ánh chính xác các góc máy lắp đặt tại trang trại TH True Milk."),
        ("Khả năng nhận diện vật thể",
         "Đạt tỷ lệ nhận diện chuẩn xác 79% đối với cá thể bò trong điều kiện chuồng nuôi có nhiều vật cản kim loại và rơm rạ."),
        ("Kiểm soát báo động giả (False Alarms)",
         "Tỷ lệ nhầm lẫn background được kiểm soát chặt chẽ; các trường hợp che khuất nặng (>60%) được chuyển sang cơ chế suy luận đa khung hình (Temporal Multi-frame Voting)."),
        ("Độ trễ phản hồi thời gian thực",
         "Toàn bộ quá trình định danh và đối chiếu ma trận diễn ra trực tiếp tại máy tính biên với thời gian xử lý chỉ 32ms mỗi khung hình."),
        ("Kết luận kỹ thuật",
         "Mô hình hoàn toàn đáp ứng tiêu chuẩn triển khai công nghiệp tự động hóa 24/7.")
    ], top_stripe_color=TECH_BLUE, body_size=Pt(11))

def build_slide_15(slide):
    # Đường cong hiệu năng mô hình AI
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    add_header(slide, "TÓM TẮT ĐƯỜNG CONG HIỆU NĂNG MÔ HÌNH AI",
               "Các chỉ số chuẩn mực kỹ thuật chứng minh độ ổn định và tin cậy cao của thuật toán thị giác",
               "PHẦN V // BENCHMARK")

    top_y = 2200000
    cw = 4000000
    ch = 5200000
    gap = 260000

    curves = [
        ("image14.png", "1. F1-CONFIDENCE CURVE", "F1 Đạt Đỉnh 0.72 tại Conf 0.384",
         "Điểm cân bằng tối ưu giữa độ chính xác (Precision) và độ nhạy (Recall), chọn làm ngưỡng lọc nhiễu tự động."),
        ("image15.png", "2. PRECISION-CONFIDENCE", "Precision Đạt 1.00 tại Conf 0.978",
         "Độ chuẩn xác tuyệt đối 100% khi tăng ngưỡng tin cậy; loại bỏ hoàn toàn hiện tượng cảnh báo giả."),
        ("image16.png", "3. PRECISION-RECALL (PR)", "mAP@0.5 Đạt 0.768 (76.8%)",
         "Độ chính xác trung bình toàn diện trên tất cả các lớp phân loại hành vi và tư thế cá thể bò."),
        ("image17.png", "4. RECALL-CONFIDENCE", "Độ Nhạy (Recall) Đạt Tối Đa 0.95",
         "Mô hình không bỏ sót bất kỳ cá thể bò nào đi qua tầm quét của camera giám sát lối đi.")
    ]

    for idx, (img_fname, c_title, c_high, c_desc) in enumerate(curves):
        cx = 700000 + idx * (cw + gap)
        card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, cx, top_y, cw, ch)
        card.fill.solid()
        card.fill.fore_color.rgb = CARD_BG
        card.line.color.rgb = CARD_BORDER

        # Stripe
        st = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, cx + 30000, top_y + 30000, cw - 60000, 60000)
        st.fill.solid()
        st.fill.fore_color.rgb = TECH_BLUE
        st.line.fill.background()

        tb_t = slide.shapes.add_textbox(cx + 150000, top_y + 120000, cw - 300000, 360000)
        p = tb_t.text_frame.paragraphs[0]
        p.text = c_title
        p.font.name = "Segoe UI"
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = NAVY

        img_p = os.path.join(MEDIA_DIR, img_fname)
        if os.path.exists(img_p):
            slide.shapes.add_picture(img_p, cx + 150000, top_y + 500000, cw - 300000, 3000000)

        tb_d = slide.shapes.add_textbox(cx + 150000, top_y + 3600000, cw - 300000, 1500000)
        tf = tb_d.text_frame
        tf.word_wrap = True
        p1 = tf.paragraphs[0]
        p1.text = c_high
        p1.font.name = "Segoe UI"
        p1.font.size = Pt(11)
        p1.font.bold = True
        p1.font.color.rgb = TECH_BLUE
        p2 = tf.add_paragraph()
        p2.text = c_desc
        p2.font.name = "Segoe UI"
        p2.font.size = Pt(9)
        p2.font.color.rgb = DARK_TEXT

    # Bottom Specs Table Card
    by = top_y + ch + 250000
    bh = 2000000
    bw = 16888000
    b_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 700000, by, bw, bh)
    b_card.fill.solid()
    b_card.fill.fore_color.rgb = WHITE
    b_card.line.color.rgb = CARD_BORDER

    tb_b = slide.shapes.add_textbox(950000, by + 150000, bw - 500000, bh - 300000)
    tf_b = tb_b.text_frame
    tf_b.word_wrap = True
    p1 = tf_b.paragraphs[0]
    p1.text = "TỔNG HỢP THÔNG SỐ KỸ THUẬT MÔ HÌNH AI & PHẦN CỨNG"
    p1.font.name = "Segoe UI"
    p1.font.size = Pt(13)
    p1.font.bold = True
    p1.font.color.rgb = NAVY

    p2 = tf_b.add_paragraph()
    p2.text = "• Kiến trúc mô hình: YOLOv8-Pose tối ưu hóa TensorRT FP16  |  • Độ phân giải đầu vào: 640 x 640 pixel  |  • Số điểm khung xương: 17 Keypoints cơ thể bò\n" \
              "• Tốc độ suy luận (Inference Latency): 32 ms/frame trên phần cứng NVIDIA Edge GPU  |  • Tốc độ xử lý luồng: 30 FPS thời gian thực\n" \
              "• Ngưỡng lọc phát hiện (Confidence Threshold): 0.384  |  • Độ chính xác trung bình: mAP@0.5 = 76.8%  |  • Khả năng chịu tải: 8-16 camera/trạm biên"
    p2.font.name = "Segoe UI"
    p2.font.size = Pt(11)
    p2.font.color.rgb = DARK_TEXT

def build_slide_17(slide):
    # Video Demo 01 (Pasture) - Preserves Video Picture 2
    clear_shapes_except_video(slide)
    set_slide_white_bg(slide)
    add_header(slide, "VIDEO DEMO 01: GIÁM SÁT DÁNG ĐI TRÊN BÃI CHĂN THẢ",
               "Thị giác máy tính bám vết và phân tích tư thế chuyển động tự nhiên ngoài trời",
               "PHẦN VI // DEMO THỰC TẾ")

    # Re-position Picture 2
    for sh in slide.shapes:
        if sh.name == "Picture 2":
            sh.left = 1000000
            sh.top = 2250000
            sh.width = 10200000
            sh.height = 7300000

    # Right technical specs card
    rx = 11500000
    rw = 6088000
    rh = 7300000
    add_card(slide, rx, 2250000, rw, rh, "THÔNG SỐ KỸ THUẬT DEMO 01", [
        ("Môi trường thực địa", "Bãi chăn thả ngoài trời tự nhiên, bề mặt nền đất không bằng phẳng, ánh sáng ban ngày."),
        ("Đối tượng giám sát", "Định danh cá thể bò sữa (`Cow #1`), bám vết liên tục qua khung nhận diện Object Tracking."),
        ("Trích xuất khung xương", "17 điểm khớp xương động học (xương sống, 4 khớp gối, cổ chân, đầu) bám sát từng bước đi."),
        ("Chỉ số đo lường trực tiếp", "Tự động phân tích nhịp bước chân, phát hiện độ lệch sải chân và đánh giá mức độ khập khiểng."),
        ("Tốc độ khung hình & Độ trễ", "Xử lý mượt mà ở tốc độ 30 FPS; độ trễ suy luận AI < 35ms."),
        ("Ứng dụng thực tế", "Giám sát đàn bò khi lùa ra bãi cỏ hoặc trở về chuồng; phát hiện sớm các chấn thương móng do va quẹt đá sỏi.")
    ], top_stripe_color=TECH_BLUE, body_size=Pt(12))

def build_slide_18(slide):
    # Video Demo 02 (Barn) - Preserves Video Picture 2
    clear_shapes_except_video(slide)
    set_slide_white_bg(slide)
    add_header(slide, "VIDEO DEMO 02: GIÁM SÁT ĐA CÁ THỂ TỪ TRÊN CAO TẠI CHUỒNG NUÔI",
               "Góc nhìn camera trần nhà (Top-down) theo dõi hành vi và sức khỏe đàn bò chuồng kín",
               "PHẦN VI // DEMO THỰC TẾ")

    for sh in slide.shapes:
        if sh.name == "Picture 2":
            sh.left = 1000000
            sh.top = 2250000
            sh.width = 10200000
            sh.height = 7300000

    rx = 11500000
    rw = 6088000
    rh = 7300000
    add_card(slide, rx, 2250000, rw, rh, "THÔNG SỐ KỸ THUẬT DEMO 02", [
        ("Môi trường thực địa", "Chuồng nuôi kín có rơm lót sàn, hàng rào kim loại chia ô, mật độ chăn nuôi tập trung cao."),
        ("Góc nhìn camera", "Lắp đặt trên xà trần nhà (Top-down view 90°), bao quát toàn bộ khu vực ăn và nằm nghỉ."),
        ("Xử lý đa đối tượng", "Đồng thời phát hiện và bám vết 7 đến 10 cá thể trong một khung hình (`Cow #2, #4, #7, #10, #18, #19, #20`)."),
        ("Phân loại hành vi thông minh", "Tự động phân biệt trạng thái: Bò đang nằm nghỉ (Lying), Bò đứng dậy (Standing), Bò đang ăn (Feeding)."),
        ("Cảnh báo bất thường", "Phát hiện bò nằm liệt quá thời gian quy định (>14 tiếng/ngày) hoặc khó nhọc khi đứng dậy — dấu hiệu viêm khớp mạn tính."),
        ("Khả năng mở rộng", "Mỗi camera trần có thể quản lý 15-20 ô chuồng, tối ưu chi phí thiết bị cho trang trại.")
    ], top_stripe_color=TECH_BLUE, body_size=Pt(12))

def build_slide_19(slide):
    # Lợi ích kinh tế & Kỹ thuật mang lại cho Trang trại
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    add_header(slide, "HIỆU QUẢ KINH TẾ & GIÁ TRỊ VẬN HÀNH CHO TRANG TRẠI",
               "Lợi ích định lượng đo lường thực tế trên quy mô đàn 1.000 bò sữa tiêu chuẩn",
               "PHẦN VI // HIỆU QUẢ KINH TẾ")

    card_w = 8000000
    card_h = 3450000
    col_gap = 888000
    row_gap = 300000
    top_y = 2250000

    benefits = [
        ("1. BẢO TOÀN SẢN LƯỢNG SỮA (+15% ĐẾN 20%)",
         [("Tránh suy giảm sản lượng", "Bò bị đau móng giảm ăn, dẫn đến mất trung bình 300 - 500 lít sữa/con trong mỗi chu kỳ vắt sữa."),
          ("Can thiệp kịp thời", "Phát hiện ngay từ Điểm 1-2 giúp bò hồi phục sau 48h, không bị tụt đỉnh sản lượng sữa (Peak lactation)."),
          ("Giá trị kinh tế", "Tiết kiệm hàng trăm triệu đồng doanh thu sữa mỗi năm cho mỗi chuồng 500 cá thể.")], TECH_BLUE),

        ("2. GIẢM 45% CHI PHÍ THUỐC KHÁNG SINH & THÚ Y",
         [("Hạn chế thuốc nặng", "Can thiệp sớm chỉ cần xịt sát trùng và tỉa móng cơ học, không phải tiêm kháng sinh liều cao."),
          ("Không tồn dư thuốc", "Tránh hoàn toàn thiệt hại phải tiêu hủy sữa nhiễm kháng sinh không đạt tiêu chuẩn thu mua."),
          ("Giảm tỷ lệ loại thải", "Kéo dài tuổi thọ khai thác sữa của bò mẹ thêm 1.5 - 2 chu kỳ sinh sản.")], GREEN),

        ("3. TIẾT KIỆM 50% NHÂN CÔNG TUẦN TRA",
         [("Tự động hóa 24/7", "Hệ thống camera liên tục giám sát ngày đêm, thay thế việc cử nhân viên đi bộ rà soát từng ô chuồng."),
          ("Báo cáo số hóa", "Báo cáo tự động tổng hợp danh sách bò cần chăm sóc y tế gửi thẳng đến điện thoại kỹ sư thú y."),
          ("Nâng cao năng suất lao động", "Kỹ thuật viên tập trung vào chuyên môn khám chữa thay vì mất thời gian tìm kiếm bò bệnh.")], GOLD),

        ("4. 100% BẢO ĐẢM PHÚC LỢI ĐỘNG VẬT (ANIMAL WELFARE)",
         [("Hoàn toàn không chạm", "Không gây stress tâm lý, không làm trầy xước mô hay tổn thương tai/cổ do vòng đeo cảm biến."),
          ("Tiêu chuẩn quốc tế", "Đáp ứng các chứng chỉ chăn nuôi nhân đạo hữu cơ khắt khe (GlobalGAP, Organic, Certified Humane)."),
          ("Nâng tầm thương hiệu", "Khẳng định vị thế trang trại sữa công nghệ cao tiên phong ứng dụng AI bền vững của TH True Milk.")], DEEP_BLUE)
    ]

    for idx, (title, bullets, stripe_c) in enumerate(benefits):
        col = idx % 2
        row = idx // 2
        cx = 700000 + col * (card_w + col_gap)
        cy = top_y + row * (card_h + row_gap)
        add_card(slide, cx, cy, card_w, card_h, title, bullets, top_stripe_color=stripe_c, body_size=Pt(11))

def build_slide_20(slide):
    # Tổng kết & Thông tin liên hệ Sumo Lab
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    add_header(slide, "TỔNG KẾT & KẾT NỐI HỢP TÁC TRIỂN KHAI",
               "Sumo Lab — Đơn vị tiên phong cung cấp giải pháp Tự động hóa & AI Nông nghiệp tại Việt Nam",
               "TỔNG KẾT & LIÊN HỆ")

    top_y = 2250000
    lw = 8800000
    rw = 7488000
    ch = 7200000

    # Left: Sumo capabilities
    add_card(slide, 700000, top_y, lw, ch, "NĂNG LỰC CỐT LÕI & CAM KẾT ĐỒNG HÀNH", [
        ("Công nghệ AI tự chủ 100%",
         "Toàn bộ mô hình thị giác máy tính, thuật toán phân tích động học và phần mềm điều khiển biên được nghiên cứu và phát triển bởi Sumo Lab, tối ưu hóa riêng cho đàn bò và điều kiện khí hậu Việt Nam."),
        ("Thiết bị công nghiệp bền bỉ",
         "Phần cứng camera PoE và máy tính biên Edge IPC đạt tiêu chuẩn công nghiệp chống nước, bụi và ăn mòn IP67, vận hành bền bỉ 24/7."),
        ("Tích hợp hệ thống trơn tru",
         "Dễ dàng kết nối vào hạ tầng camera sẵn có và phần mềm ERP/SCADA trang trại thông qua giao diện API tiêu chuẩn mà không làm gián đoạn sản xuất."),
        ("Đội ngũ chuyên gia kỹ thuật",
         "Đội ngũ Thạc sỹ, Kỹ sư giàu kinh nghiệm thực chiến trong các dự án công nghệ cao, tự động hóa SCADA và Robotics."),
        ("Dịch vụ bảo hành & hỗ trợ 24/7",
         "Cam kết hỗ trợ kỹ thuật tại chỗ, cập nhật mô hình AI định kỳ và đồng hành cùng sự phát triển bền vững của trang trại TH True Milk.")
    ], top_stripe_color=TECH_BLUE, body_size=Pt(12))

    # Right: Contact Card with Image 18 & Image 19
    rx = 700000 + lw + 600000
    c_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, rx, top_y, rw, ch)
    c_card.fill.solid()
    c_card.fill.fore_color.rgb = WHITE
    c_card.line.color.rgb = CARD_BORDER

    # Top stripe
    st = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, rx + 40000, top_y + 30000, rw - 80000, 70000)
    st.fill.solid()
    st.fill.fore_color.rgb = GOLD
    st.line.fill.background()

    tb_t = slide.shapes.add_textbox(rx + 250000, top_y + 150000, rw - 500000, 480000)
    p = tb_t.text_frame.paragraphs[0]
    p.text = "THÔNG TIN LIÊN HỆ & TƯ VẤN KỸ THUẬT"
    p.font.name = "Segoe UI"
    p.font.size = Pt(15)
    p.font.bold = True
    p.font.color.rgb = NAVY

    # Banner image18.png
    img18_path = os.path.join(MEDIA_DIR, "image18.png")
    if os.path.exists(img18_path):
        slide.shapes.add_picture(img18_path, rx + 250000, top_y + 700000, rw - 500000, 1600000)

    # QR Code image19.png
    img19_path = os.path.join(MEDIA_DIR, "image19.png")
    if os.path.exists(img19_path):
        slide.shapes.add_picture(img19_path, rx + (rw - 2800000)//2, top_y + 2550000, 2800000, 2800000)

    # Contact details below QR
    tb_c = slide.shapes.add_textbox(rx + 250000, top_y + 5500000, rw - 500000, 1500000)
    tf_c = tb_c.text_frame
    tf_c.word_wrap = True
    p1 = tf_c.paragraphs[0]
    p1.text = "CÔNG TY TNHH SUMO SOLUTIONS VIETNAM (SUMO LAB)"
    p1.alignment = PP_ALIGN.CENTER
    p1.font.name = "Segoe UI"
    p1.font.size = Pt(12)
    p1.font.bold = True
    p1.font.color.rgb = NAVY

    p2 = tf_c.add_paragraph()
    p2.text = "Quét mã QR để kết nối trực tiếp với đội ngũ chuyên gia Sumo Lab\nHotline: (+84) 909.xxx.xxx  ·  Website: www.sumolab.vn\nXin chân thành cảm ơn Quý Lãnh đạo và Quý Đối tác!"
    p2.alignment = PP_ALIGN.CENTER
    p2.font.name = "Segoe UI"
    p2.font.size = Pt(11)
    p2.font.color.rgb = DARK_TEXT

print("All slide builders defined.")
