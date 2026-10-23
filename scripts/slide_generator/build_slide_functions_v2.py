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
NAVY = RGBColor(11, 42, 91)          # #0B2A5B Primary Tech Header
TECH_BLUE = RGBColor(22, 102, 208)   # #1666D0 Secondary Tech Blue
DEEP_BLUE = RGBColor(19, 69, 127)    # #13457F Accent Blue
GOLD = RGBColor(230, 160, 13)        # #E6A00D Sumo Gold
DARK_TEXT = RGBColor(30, 41, 59)     # #1E293B Body Text
MUTED_TEXT = RGBColor(100, 116, 139) # #64748B Secondary Text
CARD_BG = RGBColor(244, 248, 254)    # #F4F8FE Light Card Fill
CARD_BORDER = RGBColor(201, 220, 244)# #C9DCF4 Card Border
PILL_BG = RGBColor(234, 242, 253)    # #EAF2FD Pill Background
WHITE = RGBColor(255, 255, 255)
GREEN = RGBColor(16, 149, 93)        # #10955D Success
RED = RGBColor(220, 38, 38)          # #DC2626 Warning / Severe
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
    pill = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 700000, 320000, 4200000, 380000)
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
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = NAVY

    # Slide Title
    tb = slide.shapes.add_textbox(700000, 740000, 14200000, 620000)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.text = title_text
    p.font.name = "Segoe UI"
    p.font.size = Pt(26)
    p.font.bold = True
    p.font.color.rgb = NAVY

    # Subtitle
    tb_sub = slide.shapes.add_textbox(700000, 1380000, 14200000, 400000)
    tf_sub = tb_sub.text_frame
    tf_sub.word_wrap = True
    tf_sub.margin_left = tf_sub.margin_top = tf_sub.margin_right = tf_sub.margin_bottom = 0
    p_sub = tf_sub.paragraphs[0]
    p_sub.text = subtitle_text
    p_sub.font.name = "Segoe UI"
    p_sub.font.size = Pt(13)
    p_sub.font.color.rgb = TECH_BLUE

    # Logo in top-right (Height = 650000, Width = 1879000, AR = 2.89)
    if os.path.exists(LOGO_PATH):
        slide.shapes.add_picture(LOGO_PATH, 15500000, 320000, 1879000, 650000)

    # Subtle horizontal line
    line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 700000, 1850000, 16888000, 15000)
    line.fill.solid()
    line.fill.fore_color.rgb = DIVIDER_LINE
    line.line.fill.background()

def add_section_divider(slide, roman_num, part_name, title_text, subtitle_text):
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    if os.path.exists(LOGO_PATH):
        slide.shapes.add_picture(LOGO_PATH, 15500000, 360000, 1879000, 650000)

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

def add_card(slide, left, top, width, height, title, bullets, top_stripe_color=TECH_BLUE, bg_color=CARD_BG, title_size=Pt(15), body_size=Pt(12)):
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
        p.space_after = Pt(5)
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
# SLIDE BUILDERS (PERFECTED)
# ==========================================

def build_slide_1(slide):
    # Title Slide
    clear_all_shapes(slide)
    set_slide_white_bg(slide)

    # Logo in top right - Safe positioning avoiding collision with card
    if os.path.exists(LOGO_PATH):
        # Native AR = 2.89. Height = 700000, Width = 2023000
        slide.shapes.add_picture(LOGO_PATH, 15200000, 400000, 2023000, 700000)

    # Top Tag
    pill = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 900000, 500000, 6800000, 440000)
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
    main_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 900000, 1300000, 16488000, 4700000)
    main_card.fill.solid()
    main_card.fill.fore_color.rgb = CARD_BG
    main_card.line.color.rgb = CARD_BORDER

    # Card decorative stripe
    top_bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 940000, 1340000, 16408000, 90000)
    top_bar.fill.solid()
    top_bar.fill.fore_color.rgb = TECH_BLUE
    top_bar.line.fill.background()

    # Title Text
    tb_title = slide.shapes.add_textbox(1300000, 1650000, 15600000, 1100000)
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
    tb_sub = slide.shapes.add_textbox(1300000, 2750000, 15600000, 750000)
    tf_s = tb_sub.text_frame
    tf_s.word_wrap = True
    tf_s.margin_left = tf_s.margin_top = 0
    p = tf_s.paragraphs[0]
    p.text = "ỨNG DỤNG THỊ GIÁC MÁY TÍNH THỜI GIAN THỰC & PHÂN TÍCH DÁNG ĐI TRÊN NỀN TẢNG ĐIỆN TOÁN BIÊN"
    p.font.name = "Segoe UI"
    p.font.size = Pt(17)
    p.font.bold = True
    p.font.color.rgb = TECH_BLUE

    # Scope box
    tb_sc = slide.shapes.add_textbox(1300000, 3550000, 15600000, 500000)
    tf_sc = tb_sc.text_frame
    tf_sc.word_wrap = True
    tf_sc.margin_left = tf_sc.margin_top = 0
    p = tf_sc.paragraphs[0]
    p.text = "Đề xuất Giải pháp Tự động hóa Giám sát Khép kín dành cho Hệ thống Trang trại TH True Milk"
    p.font.name = "Segoe UI"
    p.font.size = Pt(14)
    p.font.color.rgb = DARK_TEXT

    # 3 Badges
    badges = [
        ("Độ trễ Edge AI < 35ms", "Xử lý suy luận trực tiếp tại chuồng trại bằng GPU"),
        ("100% Không xâm lấn", "Camera thị giác thuần túy, không đeo cảm biến vật lý"),
        ("Vòng kín vận hành O&M", "Tự động phân luồng tách đàn & theo dõi phục hồi 24/7")
    ]
    bw = 4900000
    for idx, (b_lead, b_sub) in enumerate(badges):
        bx = 1300000 + idx * 5300000
        bp = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, bx, 4400000, bw, 1250000)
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
    p_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 900000, 6250000, 16488000, 2800000)
    p_card.fill.solid()
    p_card.fill.fore_color.rgb = WHITE
    p_card.line.color.rgb = CARD_BORDER

    # Left accent stripe on presenter card
    p_stripe = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 930000, 6300000, 100000, 2700000)
    p_stripe.fill.solid()
    p_stripe.fill.fore_color.rgb = NAVY
    p_stripe.line.fill.background()

    # Left Column: Speaker
    tb_pres = slide.shapes.add_textbox(1300000, 6450000, 9000000, 2400000)
    tf_pr = tb_pres.text_frame
    tf_pr.word_wrap = True
    p1 = tf_pr.paragraphs[0]
    p1.text = "ĐƠN VỊ BÁO CÁO & CHỦ TRÌ CÔNG NGHỆ"
    p1.font.name = "Segoe UI"
    p1.font.size = Pt(12)
    p1.font.bold = True
    p1.font.color.rgb = TECH_BLUE

    p2 = tf_pr.add_paragraph()
    p2.text = "PHÙNG QUỐC KIM LONG"
    p2.font.name = "Segoe UI"
    p2.font.size = Pt(24)
    p2.font.bold = True
    p2.font.color.rgb = NAVY

    p3 = tf_pr.add_paragraph()
    p3.text = "Thạc Sỹ  —  Tổng Giám Đốc Điều Hành (CEO)"
    p3.font.name = "Segoe UI"
    p3.font.size = Pt(14)
    p3.font.bold = True
    p3.font.color.rgb = DEEP_BLUE

    p4 = tf_pr.add_paragraph()
    p4.text = "Công ty TNHH Sumo Solutions Vietnam (Sumo Lab)  ·  For Farm | For Farmer | For Food"
    p4.font.name = "Segoe UI"
    p4.font.size = Pt(13)
    p4.font.color.rgb = DARK_TEXT

    # Right Column: 3 Highlights on Presenter Card
    p_caps = [
        "15+ Năm kinh nghiệm giải pháp công nghệ cao, tự động hóa & AI",
        "Phòng thử nghiệm ISO & Đội ngũ R&D tự chủ 100% thuật toán",
        "Sẵn sàng tích hợp toàn diện SCADA, ERP & Digital Twin trang trại"
    ]
    for c_idx, cap_txt in enumerate(p_caps):
        cy = 6500000 + c_idx * 750000
        c_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 10500000, cy, 6400000, 620000)
        c_box.fill.solid()
        c_box.fill.fore_color.rgb = CARD_BG
        c_box.line.color.rgb = CARD_BORDER
        tf_c = c_box.text_frame
        tf_c.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = tf_c.paragraphs[0]
        p.text = "✓ " + cap_txt
        p.font.name = "Segoe UI"
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = NAVY

    # Bottom strip
    bot = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 9550000, SW, 737000)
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
         "• Thách thức phát hiện bệnh móng (Lameness) trong chăn nuôi công nghiệp.\n• Đột phá công nghệ Sumo AI Vision không xâm lấn & mục tiêu định lượng KPIs."),
        ("II", "PHẦN II", "KIẾN TRÚC HỆ THỐNG TÍCH HỢP 5 LỚP",
         "• Mô hình phân tầng: Hiện trường chuồng trại -> Cảm nhận -> Biên -> Nền tảng -> Cloud.\n• Cơ chế xử lý Edge AI suy luận < 35ms & luồng dữ liệu thời gian thực."),
        ("III", "PHẦN III", "QUY TRÌNH VẬN HÀNH KHÉP KÍN (CLOSED-LOOP O&M)",
         "• Chu trình 6 bước tự động hóa: Thu thập -> AI phân tích -> Sàng lọc -> Cảnh báo -> Tách đàn -> Nghiệm thu.\n• Khép kín vòng đời dự án trang trại qua 3 giai đoạn triển khai."),
        ("IV", "PHẦN IV", "CÔNG NGHỆ THỊ GIÁC MÁY TÍNH & PHÂN TÍCH TƯ THẾ",
         "• Mạng nơ-ron trích xuất 17 điểm khung xương; 4 tiêu chí động học dáng đi.\n• Tập dữ liệu huấn luyện độc quyền & khả năng thích ứng rào chắn, che khuất."),
        ("V", "PHẦN V", "KẾT QUẢ THỰC NGHIỆM & ĐỘ CHÍNH XÁC MÔ HÌNH",
         "• Kiểm chứng thực tế trên 20.717 cá thể; Tỷ lệ phát hiện 79% trong che khuất.\n• Bộ 4 đường cong hiệu năng F1, Precision, PR, Recall & thông số phần cứng."),
        ("VI", "PHẦN VI", "DEMO THỰC TẾ & HIỆU QUẢ KINH TẾ DỰ ÁN",
         "• Video thực địa trên bãi chăn thả và góc nhìn trần nhà chuồng nuôi kín.\n• Phân tích bài toán hoàn vốn (ROI 6-8 tháng) & lộ trình hợp tác triển khai.")
    ]

    cw = 8000000
    ch = 2250000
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
        rb = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, cx + 250000, cy + 250000, 850000, 850000)
        rb.fill.solid()
        rb.fill.fore_color.rgb = NAVY
        rb.line.fill.background()
        tf = rb.text_frame
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = tf.paragraphs[0]
        p.text = roman
        p.alignment = PP_ALIGN.CENTER
        p.font.name = "Segoe UI"
        p.font.size = Pt(24)
        p.font.bold = True
        p.font.color.rgb = WHITE

        # Part tag
        tb_p = slide.shapes.add_textbox(cx + 1250000, cy + 200000, cw - 1500000, 320000)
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
        tb_t = slide.shapes.add_textbox(cx + 1250000, cy + 520000, cw - 1500000, 580000)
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
        tb_d = slide.shapes.add_textbox(cx + 250000, cy + 1200000, cw - 500000, 950000)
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
    top_y = 2200000
    card_h = 7350000

    img_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 700000, top_y, left_w, card_h)
    img_card.fill.solid()
    img_card.fill.fore_color.rgb = CARD_BG
    img_card.line.color.rgb = CARD_BORDER

    # Native AR of image4.png = 1.771957. If width = 7800000, height = 4401900
    if os.path.exists(img4_path):
        slide.shapes.add_picture(img4_path, 900000, top_y + 200000, 7800000, 4402000)

    # Caption Box below image
    cap_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 900000, top_y + 4750000, 7800000, 2350000)
    cap_box.fill.solid()
    cap_box.fill.fore_color.rgb = WHITE
    cap_box.line.color.rgb = CARD_BORDER
    tf = cap_box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = "HÌNH 1: THỊ GIÁC MÁY TÍNH GÁN NHÃN ĐA CÁ THỂ THỜI GIAN THỰC"
    p.font.name = "Segoe UI"
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = NAVY

    p2 = tf.add_paragraph()
    p2.space_before = Pt(4)
    p2.text = "• Tự động nhận diện cá thể: Bám vết đồng thời Cow #5, #6, #8, #10 trong đàn.\n" \
              "• Chẩn đoán tư thế & thể trạng: Tự động gán nhãn [OK] Điểm 0 - Khỏe mạnh (Đứng: 172°).\n" \
              "• Giám sát bầu vú & năng suất: Kiểm tra độ cân đối bầu vú, đối chiếu năng suất sữa 28.5L/ngày mà không cần nhân công tiếp xúc."
    p2.font.name = "Segoe UI"
    p2.font.size = Pt(11)
    p2.font.color.rgb = DARK_TEXT

    # Right: 3 Cards
    rx = 9200000
    rw = 8388000
    ch = 2300000
    gap = 225000

    # Card 1: Thách thức
    add_card(slide, rx, top_y, rw, ch, "1. THÁCH THỨC NGÀNH CHĂN NUÔI SỮA CÔNG NGHIỆP", [
        ("Thiệt hại kinh tế lớn", "Bệnh què móng (Lameness) là nguyên nhân gây tổn thất lớn thứ 2 chỉ sau bệnh sinh sản, giảm 15-25% sản lượng sữa."),
        ("Khó phát hiện sớm", "Quan sát thủ công bằng mắt thường chỉ nhận biết khi bò đã què nặng (Điểm 3-4), thời điểm can thiệp đã muộn."),
        ("Hạn chế của vòng đeo", "Vòng đeo cổ hoặc gắn chân gây trầy xước mô, chi phí thay pin định kỳ rất lớn và dễ rơi rớt trong chuồng.")
    ], top_stripe_color=RED, body_size=Pt(11))

    # Card 2: Đột phá
    add_card(slide, rx, top_y + ch + gap, rw, ch, "2. ĐỘT PHÁ TỪ GIẢI PHÁP THỊ GIÁC SUMO AI VISION", [
        ("100% Không xâm lấn", "Giám sát thuần túy qua camera IP ngoài trời, không gắn bất kỳ thiết bị vật lý nào lên cơ thể bò."),
        ("Giám sát tự động 24/7", "Tự động phân tích động học khi đàn bò di chuyển qua lối đi vắt sữa hoặc sinh hoạt tại chuồng tự do."),
        ("Cảnh báo sớm 7-14 ngày", "Phát hiện ngay từ giai đoạn chớm viêm móng (Điểm 1-2) trước khi triệu chứng lâm sàng bộc lộ rõ rệt.")
    ], top_stripe_color=TECH_BLUE, body_size=Pt(11))

    # Card 3: Mục tiêu
    add_card(slide, rx, top_y + (ch + gap)*2, rw, ch, "3. MỤC TIÊU ĐỊNH LƯỢNG DỰ ÁN (TARGET KPIS)", [
        ("Kéo giảm tỷ lệ bệnh", "Giảm tỷ lệ bò què toàn đàn từ mức >18% xuống dưới 5% một cách bền vững lâu dài."),
        ("Bảo toàn sản lượng sữa", "Tăng sản lượng sữa bình quân đạt +1.5 đến +2.0 lít/con/ngày nhờ loại trừ hoàn toàn stress đau đớn."),
        ("Cắt giảm chi phí O&M", "Cắt giảm 45% chi phí thuốc kháng sinh thú y và tiết kiệm 50% giờ công tuần tra của kỹ thuật viên.")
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
         "Trung tâm điều hành OCC trang trại · Big Data Lake · Phân tích báo cáo dịch tễ toàn đàn · Cổng RESTful API tích hợp ERP/SAP"),
        ("4", "LỚP 4: ỨNG DỤNG NỀN TẢNG (PLATFORM & DIGITAL TWIN)",
         "Bản sao số 3D chuồng trại (Digital Twin) · Dashboard giám sát trực quan thời gian thực · Cảnh báo SMS/App · Hồ sơ y tế điện tử"),
        ("3", "LỚP 3: ĐIỆN TOÁN BIÊN & GATEWAY (EDGE AI COMPUTING)",
         "Máy chủ biên công nghiệp Edge IPC (NVIDIA GPU) · Suy luận AI thời gian thực (<35ms) · Bộ đệm ngoại tuyến (Offline Buffer) khi đứt mạng"),
        ("2", "LỚP 2: CẢM NHẬN & THỰC THI THIẾT BỊ (SENSING & ACTUATION)",
         "Camera AI IP PoE chuẩn công nghiệp IP67 · Đầu đọc thẻ tai RFID UHF · Cổng phân luồng tách đàn cơ điện tử tự động · Còi đèn báo"),
        ("1", "LỚP 1: HIỆN TRƯỜNG CHUỒNG TRẠI (FIELD & SCENARIO DOMAIN)",
         "Khu chuồng nuôi tự do (Free-stall) · Hành lang dẫn vào trạm vắt sữa · Bệnh xá cách ly thú y · Bãi chăn thả ngoài trời")
    ]

    lx = 700000
    lw = 11000000
    lh = 1120000
    lgap = 100000
    ly_start = 2200000

    for idx, (num, l_title, l_desc) in enumerate(layers):
        ly = ly_start + idx * (lh + lgap)
        l_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, lx, ly, lw, lh)
        l_box.fill.solid()
        l_box.fill.fore_color.rgb = CARD_BG
        l_box.line.color.rgb = CARD_BORDER

        # Number Square Badge
        nb = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, lx + 200000, ly + 180000, 760000, 760000)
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
        tb_t = slide.shapes.add_textbox(lx + 1150000, ly + 140000, lw - 1350000, 420000)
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
    rx = 12000000
    rw = 5588000
    rh = 6000000
    r_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, rx, ly_start, rw, rh)
    r_card.fill.solid()
    r_card.fill.fore_color.rgb = WHITE
    r_card.line.color.rgb = CARD_BORDER

    # Header of closed loop
    r_bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, rx + 30000, ly_start + 30000, rw - 60000, 80000)
    r_bar.fill.solid()
    r_bar.fill.fore_color.rgb = TECH_BLUE
    r_bar.line.fill.background()

    tb_rh = slide.shapes.add_textbox(rx + 250000, ly_start + 160000, rw - 500000, 450000)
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
    col_gap = 494000
    top_y = 2200000
    h1 = 3250000
    gap_y = 200000
    h2 = 3300000

    # Column 1: Hiện trường chuồng trại
    # Top Card 1.1: Thiết bị cảm biến & thu hình
    add_card(slide, 700000, top_y, col_w, h1, "1.1 THIẾT BỊ CẢM BIẾN & THU HÌNH", [
        ("Camera IP PoE chuyên dụng", "Camera ngoài trời IP67, góc rộng 120°, 1080p@30fps, cảm biến CMOS nhạy sáng đêm."),
        ("Định danh RFID cá thể", "Đầu đọc RFID UHF tự động bắt mã thẻ tai khi bò di chuyển qua cổng hành lang với độ nhạy 99.8%."),
        ("Hạ tầng truyền dẫn công nghiệp", "Cáp mạng công nghiệp Cat6 STP bọc kim chống nhiễu, kháng ẩm mốc và khí amoniac.")
    ], top_stripe_color=TECH_BLUE, body_size=Pt(11))

    # Bottom Card 1.2: Cơ cấu chấp hành & Điều khiển
    add_card(slide, 700000, top_y + h1 + gap_y, col_w, h2, "1.2 CƠ CẤU CHẤP HÀNH & PHÂN LUỒNG", [
        ("Cổng xoay phân luồng tự động", "Cổng 3 nhánh điều khiển bằng PLC tín hiệu khí nén/servo, đóng mở tức thì < 1.0 giây."),
        ("Chỉ thị trực quan tại chỗ", "Đèn LED 3 trạng thái (Xanh: Khỏe, Vàng: Điểm 2, Đỏ: Điểm 3+) kết hợp còi báo điều hướng."),
        ("Vận hành liên tục 24/7", "Cơ cấu cơ điện công nghiệp bền bỉ, chống rung lắc, hoạt động độc lập không cần nhân công can thiệp.")
    ], top_stripe_color=NAVY, body_size=Pt(11))

    # Column 2: Trạm tính toán biên (Edge AI)
    # Top Card 2.1: Phần cứng máy tính biên
    add_card(slide, 700000 + col_w + col_gap, top_y, col_w, h1, "2.1 TRẠM TÍNH TOÁN BIÊN (EDGE IPC)", [
        ("Phần cứng AI công nghiệp", "Máy tính biên công nghiệp Edge IPC trang bị NVIDIA Jetson AGX Orin 64GB / RTX GPU."),
        ("Thiết kế không quạt (Fanless)", "Vỏ nhôm tản nhiệt thụ động nguyên khối, dải nhiệt hoạt động bền bỉ từ -20°C đến 70°C."),
        ("Nguồn cấp điện dự phòng", "Bộ nguồn kép Redundant tích hợp UPS mini lưu điện 30 phút, chống sụt áp và mất điện đột ngột.")
    ], top_stripe_color=GOLD, body_size=Pt(11))

    # Bottom Card 2.2: Động cơ suy luận AI & Bảo mật
    add_card(slide, 700000 + col_w + col_gap, top_y + h1 + gap_y, col_w, h2, "2.2 ĐỘNG CƠ SUY LUẬN & BẢO MẬT BIÊN", [
        ("Thuật toán suy luận tại biên", "Mô hình YOLOv8-Pose tối ưu TensorRT FP16 chạy on-premise, suy luận < 35ms/frame."),
        ("Bộ đệm dữ liệu ngoại tuyến", "Tự động lưu trữ cục bộ (Offline Buffer) lên tới 14 ngày khi mất internet, tự đồng bộ khi có mạng."),
        ("Bảo mật dữ liệu tuyệt đối", "Xử lý video tại chỗ, không truyền luồng video thô ra ngoài mạng nội bộ, an toàn thông tin.")
    ], top_stripe_color=TECH_BLUE, body_size=Pt(11))

    # Column 3: Đám mây & Trung tâm OCC
    # Top Card 3.1: Đồng bộ siêu dữ liệu & Băng thông
    add_card(slide, 700000 + (col_w + col_gap)*2, top_y, col_w, h1, "3.1 ĐỒNG BỘ SIÊU DỮ LIỆU & BĂNG THÔNG", [
        ("Cơ chế Zero-Raw-Video", "Chỉ gửi Metadata JSON (Mã bò, Điểm dáng đi, Timestamp) và clip ngắn 3s cá thể bệnh."),
        ("Tiết kiệm 95% băng thông", "Vận hành hoàn toàn mượt mà trên đường truyền 4G nông thôn hoặc cáp quang phổ thông."),
        ("Mã hóa bảo mật truyền tin", "Đồng bộ an toàn qua giao thức mã hóa TLS 1.3 / AES-256 từ trạm biên lên máy chủ Cloud.")
    ], top_stripe_color=DEEP_BLUE, body_size=Pt(11))

    # Bottom Card 3.2: Trung tâm OCC & Tích hợp ERP
    add_card(slide, 700000 + (col_w + col_gap)*2, top_y + h1 + gap_y, col_w, h2, "3.2 TRUNG TÂM OCC & TÍCH HỢP HỆ THỐNG", [
        ("Dashboard quản trị OCC", "Bản sao số 3D chuồng trại, biểu đồ dịch tễ toàn trang trại, theo dõi tiến độ điều trị thời gian thực."),
        ("Cảnh báo thông minh tức thì", "Tự động gửi thông báo đẩy (Push notification) qua App di động kỹ sư thú y & tin nhắn SMS."),
        ("Tích hợp mở chuẩn công nghiệp", "Cung cấp RESTful API / MQTT tiêu chuẩn kết nối liền mạch vào hệ thống ERP / SCADA hiện hữu.")
    ], top_stripe_color=TECH_BLUE, body_size=Pt(11))

    # Bottom Architecture Summary Bar across the slide
    bot_bar = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 700000, top_y + h1 + gap_y + h2 + 150000, 16888000, 650000)
    bot_bar.fill.solid()
    bot_bar.fill.fore_color.rgb = NAVY
    bot_bar.line.fill.background()
    tf_bb = bot_bar.text_frame
    tf_bb.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf_bb.paragraphs[0]
    p.text = "XỬ LÝ PHÂN TÁN TẠI BIÊN  ·  ĐẢM BẢO SUY LUẬN THỜI GIAN THỰC < 35MS  ·  TIẾT KIỆM 95% BĂNG THÔNG INTERNET  ·  VẬN HÀNH 24/7 DÙ MẤT MẠNG"
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = WHITE

def build_slide_9(slide):
    # Quy trình vận hành nghiệp vụ 6 bước khép kín
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    add_header(slide, "QUY TRÌNH VẬN HÀNH NGHIỆP VỤ 6 BƯỚC KHÉP KÍN",
               "Chu trình chuẩn hóa O&M đảm bảo can thiệp thú y tức thì và theo dõi triệt để đến khi khỏi bệnh",
               "PHẦN III // CLOSED-LOOP O&M")

    steps = [
        ("BƯỚC 01", "THU THẬP DỮ LIỆU", "DATA INGESTION",
         [("Thiết bị", "Camera IP PoE Full HD + Đầu đọc thẻ tai RFID UHF."),
          ("Cơ chế", "Bò đi qua luồng; camera quay liên tục, RFID bắt mã cá thể đồng thời."),
          ("Đầu ra", "Luồng video Full HD kèm ID mã hóa thời gian thực.")],
         "SLA: Thời gian thực (30 FPS)  ·  Độ trễ < 35ms", TECH_BLUE),

        ("BƯỚC 02", "AI PHÂN TÍCH ĐỘNG HỌC", "EDGE AI ANALYTICS",
         [("Mô hình", "Mạng nơ-ron Pose Estimation tối ưu trên GPU biên."),
          ("Cơ chế", "Trích xuất 17 điểm khớp xương theo thời gian thực."),
          ("Đặc trưng", "Đo góc uốn sống lưng, chu kỳ sải chân, thời gian tiếp đất móng.")],
         "Độ trễ suy luận AI < 35ms  ·  Trích xuất 17 Keypoints", TECH_BLUE),

        ("BƯỚC 03", "SÀNG LỌC BỆNH LÝ SỚM", "CLINICAL TRIAGE",
         [("Tiêu chuẩn", "Thang đo vận động chuẩn quốc tế (Locomotion Score 1-5)."),
          ("Phân loại", "Khỏe mạnh (1), Nghi ngờ khập khiểng (2), Què nặng (3-5)."),
          ("Độ tin cậy", "Lọc nhiễu chuyển động bằng thuật toán Kalman Filter.")],
         "Chuẩn hóa Locomotion Score 1-5  ·  Lọc nhiễu Kalman", GOLD),

        ("BƯỚC 04", "CẢNH BÁO THÔNG MINH", "INTELLIGENT ALERT",
         [("Kênh phát", "Ứng dụng di động thú y + Màn hình điều hành OCC."),
          ("Nội dung", "Mã bò, mức độ què, clip 3s triệu chứng, đề xuất phác đồ."),
          ("Thời gian", "Gửi cảnh báo trong vòng < 5 giây sau khi phát hiện.")],
         "Thời gian phát cảnh báo < 5s  ·  Kênh App di động & OCC", GOLD),

        ("BƯỚC 05", "TÁCH ĐÀN & ĐIỀU TRỊ", "AUTO INTERVENTION",
         [("Thực thi", "Cổng phân luồng cơ điện tử (Auto-sorting gate)."),
          ("Hành động", "PLC gạt cổng tự động đưa bò bệnh vào khu cách ly điều trị."),
          ("Lợi ích", "Không cần nhân công rượt đuổi, loại trừ hoàn toàn stress đàn bò.")],
         "Tự động 100% qua PLC  ·  Loại trừ stress cho đàn bò", RED),

        ("BƯỚC 06", "NGHIỆM THU HỒI PHỤC", "RECOVERY VERIFY",
         [("Đóng vòng lặp", "Camera quét lại khi bò được thả về đàn chung."),
          ("Đánh giá", "Nếu đạt Điểm 1 -> Đóng bệnh án; Nếu còn đau -> Tiếp tục theo dõi."),
          ("Học tăng cường", "Dữ liệu hồi phục được nạp lại để tái huấn luyện AI (Active Learning).")],
         "Khép kín vòng lặp  ·  Nạp dữ liệu Active Learning", GREEN)
    ]

    card_w = 5300000
    card_h = 3450000
    col_gap = 494000
    row_gap = 250000
    top_y = 2200000

    for idx, (b_code, b_title, b_eng, bullets, sla_text, stripe_c) in enumerate(steps):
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
        sp = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, cx + 200000, cy + 160000, 1100000, 380000)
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
        tb_b = slide.shapes.add_textbox(cx + 200000, cy + 850000, card_w - 400000, 1850000)
        tf_b = tb_b.text_frame
        tf_b.word_wrap = True
        tf_b.margin_left = tf_b.margin_top = 0
        for b_idx, (b_lead, b_body) in enumerate(bullets):
            p = tf_b.paragraphs[0] if b_idx == 0 else tf_b.add_paragraph()
            p.space_after = Pt(4)
            r1 = p.add_run()
            r1.text = "• " + b_lead + ": "
            r1.font.name = "Segoe UI"
            r1.font.size = Pt(11)
            r1.font.bold = True
            r1.font.color.rgb = NAVY
            r2 = p.add_run()
            r2.text = b_body
            r2.font.name = "Segoe UI"
            r2.font.size = Pt(11)
            r2.font.color.rgb = DARK_TEXT

        # SLA / Execution Pill inside card
        sla_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, cx + 200000, cy + 2800000, card_w - 400000, 500000)
        sla_box.fill.solid()
        sla_box.fill.fore_color.rgb = WHITE
        sla_box.line.color.rgb = CARD_BORDER
        tf_sla = sla_box.text_frame
        tf_sla.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_sla = tf_sla.paragraphs[0]
        p_sla.text = "✓ " + sla_text
        p_sla.alignment = PP_ALIGN.CENTER
        p_sla.font.name = "Segoe UI"
        p_sla.font.size = Pt(10)
        p_sla.font.bold = True
        p_sla.font.color.rgb = stripe_c

    # Bottom loop banner
    bot_loop = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 700000, top_y + (card_h + row_gap)*2, 16888000, 550000)
    bot_loop.fill.solid()
    bot_loop.fill.fore_color.rgb = NAVY
    bot_loop.line.fill.background()
    tf_bl = bot_loop.text_frame
    tf_bl.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf_bl.paragraphs[0]
    p.text = "↻ VÒNG KÍN NGHIỆP VỤ LIÊN TỤC: Dữ liệu nghiệm thu hồi phục tự động quay lại tối ưu mô hình AI, giúp hệ thống ngày càng thông minh hơn."
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = WHITE

def build_slide_11(slide):
    # Phân tích tư thế & Chẩn đoán dáng đi (Locomotion & Gait Analysis)
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    add_header(slide, "PHÂN TÍCH TƯ THẾ CƠ THỂ & CHẨN ĐOÁN BỆNH MÓNG",
               "Trích xuất 17 điểm khung xương theo thời gian thực để lượng hóa mức độ khập khiểng chuẩn quốc tế",
               "PHẦN IV // THỊ GIÁC AI")

    img6_path = os.path.join(MEDIA_DIR, "image6.png")
    img7_path = os.path.join(MEDIA_DIR, "image7.png")
    c1_x = 700000
    c_w = 5300000
    top_y = 2200000
    c_h = 7400000
    gap = 494000

    # Col 1: Ảnh 6 (Điểm 2)
    card1 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, c1_x, top_y, c_w, c_h)
    card1.fill.solid()
    card1.fill.fore_color.rgb = CARD_BG
    card1.line.color.rgb = CARD_BORDER

    b1 = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, c1_x + 40000, top_y + 30000, c_w - 80000, 70000)
    b1.fill.solid()
    b1.fill.fore_color.rgb = GOLD
    b1.line.fill.background()

    tb1 = slide.shapes.add_textbox(c1_x + 200000, top_y + 140000, c_w - 400000, 480000)
    tf1 = tb1.text_frame
    p = tf1.paragraphs[0]
    p.text = "TRƯỜNG HỢP 1: KHẬP KHIỂNG NHẸ (ĐIỂM 2)"
    p.font.name = "Segoe UI"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = NAVY

    # Native AR of image6.png = 1.283088. Width = 4800000, Height = 3741000
    if os.path.exists(img6_path):
        slide.shapes.add_picture(img6_path, c1_x + 250000, top_y + 650000, 4800000, 3741000)

    # Stat Highlight Pill
    stat1 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, c1_x + 250000, top_y + 4480000, 4800000, 450000)
    stat1.fill.solid()
    stat1.fill.fore_color.rgb = WHITE
    stat1.line.color.rgb = GOLD
    tf_s1 = stat1.text_frame
    tf_s1.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf_s1.paragraphs[0]
    p.text = "CHẨN ĐOÁN: ĐIỂM 2 — QUÈ RÕ RỆT (CHÂN SAU PHẢI RH) | LỆCH 95%"
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(10)
    p.font.bold = True
    p.font.color.rgb = GOLD

    tb1_b = slide.shapes.add_textbox(c1_x + 250000, top_y + 5000000, 4800000, 1450000)
    tf1_b = tb1_b.text_frame
    tf1_b.word_wrap = True
    specs1 = [
        ("Động học dáng đi", "Sống lưng cong nhẹ khi bước; nhịp bước ngắn, ngập ngừng."),
        ("Năng suất sữa", "32.5 Lít/ngày (bắt đầu có xu hướng giảm nhẹ nếu không xử lý)."),
        ("Khuyến nghị thú y", "Gọt móng kiểm tra kẽ móng, xịt sát trùng tại chỗ; khỏi sau 48h.")
    ]
    for s_idx, (lead, body) in enumerate(specs1):
        p = tf1_b.paragraphs[0] if s_idx == 0 else tf1_b.add_paragraph()
        p.space_after = Pt(3)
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

    # Mini KPI Parameter Box for Case 1
    kpi1 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, c1_x + 250000, top_y + 6500000, 4800000, 720000)
    kpi1.fill.solid()
    kpi1.fill.fore_color.rgb = WHITE
    kpi1.line.color.rgb = CARD_BORDER
    tf_k1 = kpi1.text_frame
    tf_k1.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf_k1.margin_left = tf_k1.margin_right = 100000
    p = tf_k1.paragraphs[0]
    p.text = "📐 Độ cong lưng: 12°  |  ⚡ Lệch sải bước: 18%  |  ⏱ Tiếp đất: 0.42s"
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(9)
    p.font.bold = True
    p.font.color.rgb = NAVY
    p2 = tf_k1.add_paragraph()
    p2.text = "✓ Khuyến nghị: Can thiệp tại chỗ, bảo toàn 100% năng suất sữa đàn"
    p2.alignment = PP_ALIGN.CENTER
    p2.font.name = "Segoe UI"
    p2.font.size = Pt(9)
    p2.font.color.rgb = GREEN

    # Col 2: Ảnh 7 (Điểm 3)
    c2_x = c1_x + c_w + gap
    card2 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, c2_x, top_y, c_w, c_h)
    card2.fill.solid()
    card2.fill.fore_color.rgb = CARD_BG
    card2.line.color.rgb = CARD_BORDER

    b2 = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, c2_x + 40000, top_y + 30000, c_w - 80000, 70000)
    b2.fill.solid()
    b2.fill.fore_color.rgb = RED
    b2.line.fill.background()

    tb2 = slide.shapes.add_textbox(c2_x + 200000, top_y + 140000, c_w - 400000, 480000)
    tf2 = tb2.text_frame
    p = tf2.paragraphs[0]
    p.text = "TRƯỜNG HỢP 2: QUÈ RẤT NẶNG (ĐIỂM 3+)"
    p.font.name = "Segoe UI"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = RED

    # Native AR of image7.png = 1.199546. Width = 4800000, Height = 4001500
    if os.path.exists(img7_path):
        slide.shapes.add_picture(img7_path, c2_x + 250000, top_y + 650000, 4800000, 4001500)

    stat2 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, c2_x + 250000, top_y + 4720000, 4800000, 450000)
    stat2.fill.solid()
    stat2.fill.fore_color.rgb = WHITE
    stat2.line.color.rgb = RED
    tf_s2 = stat2.text_frame
    tf_s2.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf_s2.paragraphs[0]
    p.text = "CHẨN ĐOÁN: ĐIỂM 3 — QUÈ RẤT NẶNG (LỆCH CHỊU LỰC 27%) | 25PTS"
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(10)
    p.font.bold = True
    p.font.color.rgb = RED

    tb2_b = slide.shapes.add_textbox(c2_x + 250000, top_y + 5240000, 4800000, 1250000)
    tf2_b = tb2_b.text_frame
    tf2_b.word_wrap = True
    specs2 = [
        ("Động học dáng đi", "Sống lưng gù cong khi đứng; đầu gật mạnh; nhấc chân đau liên tục."),
        ("Năng suất sữa", "Tụt giảm nghiêm trọng còn 24.1 Lít/ngày (-26% tổn thất sản lượng)."),
        ("Khuyến nghị thú y", "Tách đàn cách ly khẩn cấp; điều trị kháng sinh & xử lý loét đế.")
    ]
    for s_idx, (lead, body) in enumerate(specs2):
        p = tf2_b.paragraphs[0] if s_idx == 0 else tf2_b.add_paragraph()
        p.space_after = Pt(3)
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

    # Mini KPI Parameter Box for Case 2
    kpi2 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, c2_x + 250000, top_y + 6560000, 4800000, 700000)
    kpi2.fill.solid()
    kpi2.fill.fore_color.rgb = WHITE
    kpi2.line.color.rgb = CARD_BORDER
    tf_k2 = kpi2.text_frame
    tf_k2.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf_k2.margin_left = tf_k2.margin_right = 100000
    p = tf_k2.paragraphs[0]
    p.text = "📐 Độ cong lưng: 28°  |  ⚡ Lệch sải bước: 41%  |  ⏱ Tiếp đất: 0.18s"
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(9)
    p.font.bold = True
    p.font.color.rgb = RED
    p2 = tf_k2.add_paragraph()
    p2.text = "🚨 Cảnh báo: Tách đàn tức thì qua cổng tự động PLC để điều trị"
    p2.alignment = PP_ALIGN.CENTER
    p2.font.name = "Segoe UI"
    p2.font.size = Pt(9)
    p2.font.color.rgb = RED

    # Col 3: 5 Modular Sub-Cards (4 Kinematic Criteria + Sprecher Standard)
    c3_x = c2_x + c_w + gap
    sub_h = 1340000
    sub_gap = 170000
    sub_cards_data = [
        ("1. GÓC CONG SỐNG LƯNG (BACK ARCH)", TECH_BLUE,
         "Đo độ võng/gù giữa bả vai, hông và đuôi qua 5 keypoints.",
         "Bò khỏe lưng phẳng; bò đau móng lưng gù vòm >15° ngay cả khi đứng yên."),
        ("2. ĐỘ ĐỐI XỨNG SẢI CHÂN (STRIDE ASYMMETRY)", TECH_BLUE,
         "So sánh chu kỳ và chiều dài sải bước giữa chi trái và chi phải.",
         "Độ lệch biên độ >12% là chỉ dấu chính xác về tổn thương chi tương ứng."),
        ("3. THỜI GIAN TIẾP ĐẤT (STANCE DURATION)", GOLD,
         "Đo thời gian móng chạm mặt sàn chịu tải trong từng chu kỳ bước.",
         "Móng đau rút chân nhanh (-35% thời gian), dồn tải trọng sang chân lành."),
        ("4. BIÊN ĐỘ GẬT GÙ ĐẦU (HEAD BOBBING)", GOLD,
         "Theo dõi quỹ đạo dao động phương đứng của điểm mũi và tai.",
         "Hạ đầu khi chân lành chạm đất, giật đầu lên khi chân đau tiếp xúc sàn."),
        ("CHUẨN HOÁ SPRECHER (LOCOMOTION SCORE 1-5)", NAVY,
         "Khuyến nghị bởi Hiệp hội Thú y Bò sữa Quốc tế (Sprecher 5-point scale).",
         "Định lượng tự động 100%, thay thế hoàn toàn việc quan sát mắt thường.")
    ]

    for idx, (sc_title, sc_color, line1, line2) in enumerate(sub_cards_data):
        sc_y = top_y + idx * (sub_h + sub_gap)
        sc = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, c3_x, sc_y, c_w, sub_h)
        sc.fill.solid()
        sc.fill.fore_color.rgb = CARD_BG
        sc.line.color.rgb = CARD_BORDER

        # Mini left color stripe
        ls = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, c3_x + 30000, sc_y + 30000, 70000, sub_h - 60000)
        ls.fill.solid()
        ls.fill.fore_color.rgb = sc_color
        ls.line.fill.background()

        tb_sc = slide.shapes.add_textbox(c3_x + 160000, sc_y + 80000, c_w - 240000, sub_h - 160000)
        tf_sc = tb_sc.text_frame
        tf_sc.word_wrap = True
        tf_sc.margin_left = tf_sc.margin_top = tf_sc.margin_right = tf_sc.margin_bottom = 0
        p = tf_sc.paragraphs[0]
        p.text = sc_title
        p.font.name = "Segoe UI"
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = NAVY

        p1 = tf_sc.add_paragraph()
        p1.space_before = Pt(2)
        r = p1.add_run()
        r.text = "• " + line1
        r.font.name = "Segoe UI"
        r.font.size = Pt(9.5)
        r.font.color.rgb = DARK_TEXT

        p2 = tf_sc.add_paragraph()
        p2.space_before = Pt(2)
        r = p2.add_run()
        r.text = "• " + line2
        r.font.name = "Segoe UI"
        r.font.size = Pt(9.5)
        r.font.color.rgb = MUTED_TEXT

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
    card_h = 7400000
    w_left = 5000000
    w_mid = 4400000
    w_right = 7088000

    # Box 1: Image 8 (Dataset grid - Square 1:1)
    b1 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 700000, top_y, w_left, card_h)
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

    # Native AR of image8.jpeg = 1.0. Place exact square 4600000 x 4600000
    if os.path.exists(img8_path):
        slide.shapes.add_picture(img8_path, 900000, top_y + 650000, 4600000, 4600000)

    tb1_c = slide.shapes.add_textbox(900000, top_y + 5400000, w_left - 400000, 1850000)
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

    # Box 2: Image 9 (Barn ceiling view - Vertical AR = 0.7597)
    m_x = 700000 + w_left + 250000
    b2 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, m_x, top_y, w_mid, card_h)
    b2.fill.solid()
    b2.fill.fore_color.rgb = CARD_BG
    b2.line.color.rgb = CARD_BORDER
    tb2_t = slide.shapes.add_textbox(m_x + 200000, top_y + 150000, w_mid - 400000, 450000)
    p = tb2_t.text_frame.paragraphs[0]
    p.text = "GIÁM SÁT TỪ TRÊN CAO"
    p.font.name = "Segoe UI"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = NAVY

    # Native AR of image9.png = 0.759669. Width = 3600000, Height = 4739000
    if os.path.exists(img9_path):
        slide.shapes.add_picture(img9_path, m_x + 400000, top_y + 650000, 3600000, 4739000)

    tb2_c = slide.shapes.add_textbox(m_x + 200000, top_y + 5500000, w_mid - 400000, 1750000)
    tf2 = tb2_c.text_frame
    tf2.word_wrap = True
    p = tf2.paragraphs[0]
    p.text = "Hình 3: Góc nhìn trần nhà (Top-down view)"
    p.font.name = "Segoe UI"
    p.font.size = Pt(11)
    p.font.bold = True
    p.font.color.rgb = NAVY
    p2 = tf2.add_paragraph()
    p2.text = "AI trích xuất khung xương đồng thời cho 9-12 cá thể trong chuồng nuôi kín; phân biệt trạng thái nằm nghỉ, nhai lại và bất đối xứng cơ thể."
    p2.font.name = "Segoe UI"
    p2.font.size = Pt(10)
    p2.font.color.rgb = DARK_TEXT

    # Box 3: 4 Đặc tính kỹ thuật
    r_x = m_x + w_mid + 250000
    add_card(slide, r_x, top_y, w_right, card_h, "ĐẶC TÍNH KỸ THUẬT VƯỢT TRỘI", [
        ("Kháng vật cản che khuất (Occlusion Handling)",
         "Thuật toán bù trừ khớp xương ước lượng chính xác vị trí các điểm giải phẫu ngay cả khi 30-40% thân bò bị giấu sau cột bê tông hoặc hàng rào sắt."),
        ("Bền bỉ với ánh sáng phức tạp (Lighting Invariant)",
         "Mạng nơ-ron được huấn luyện với các lớp tăng cường dữ liệu (Data Augmentation) chịu được chói lóa ánh nắng hè cũng như điều kiện bóng mờ ban đêm."),
        ("Không tráo đổi định danh (Anti-ID-Switch Tracking)",
         "Sự kết hợp giữa Re-Identification quang học và thẻ tai RFID loại trừ triệt để hiện tượng mất dấu khi đàn bò đi chen chúc hoặc vượt cắt mặt nhau."),
        ("Triển khai linh hoạt trên hạ tầng có sẵn",
         "Tương thích với hầu hết camera IP giám sát sẵn có tại trang trại TH True Milk mà không cần đầu tư thay mới hệ thống camera."),
        ("Tối ưu hóa tài nguyên phần cứng biên",
         "Mô hình nén lượng tử hóa INT8/FP16 vận hành mượt mà trên phần cứng máy tính biên công nghiệp chi phí hợp lý.")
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
    gap = 494000

    # Card 1: Counts Matrix (Native AR = 1.3333. Width = 4800000, Height = 3600000)
    c1 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 700000, top_y, mw, mh)
    c1.fill.solid()
    c1.fill.fore_color.rgb = CARD_BG
    c1.line.color.rgb = CARD_BORDER

    # Top stripe
    st1 = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 700000 + 40000, top_y + 30000, mw - 80000, 70000)
    st1.fill.solid()
    st1.fill.fore_color.rgb = TECH_BLUE
    st1.line.fill.background()

    tb1 = slide.shapes.add_textbox(900000, top_y + 140000, mw - 400000, 450000)
    p = tb1.text_frame.paragraphs[0]
    p.text = "MA TRẬN NHẦM LẪN (SỐ LƯỢNG MẪU)"
    p.font.name = "Segoe UI"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = NAVY

    if os.path.exists(img12_path):
        slide.shapes.add_picture(img12_path, 950000, top_y + 650000, 4800000, 3600000)

    # Stat Highlight
    stat1 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 950000, top_y + 4320000, 4800000, 450000)
    stat1.fill.solid()
    stat1.fill.fore_color.rgb = WHITE
    stat1.line.color.rgb = TECH_BLUE
    tf_s1 = stat1.text_frame
    tf_s1.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf_s1.paragraphs[0]
    p.text = "20.717 CÁ THỂ PHÁT HIỆN CHÍNH XÁC (TRUE-POSITIVE)"
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(10)
    p.font.bold = True
    p.font.color.rgb = NAVY

    tb1_d = slide.shapes.add_textbox(950000, top_y + 4820000, 4800000, 1300000)
    tf1 = tb1_d.text_frame
    tf1.word_wrap = True
    p = tf1.paragraphs[0]
    p.text = "• Mẫu đúng (True Positive) đạt 20.717 cá thể trên tập thực địa độc lập.\n" \
             "• Độ nhạy nhận diện cao đối với cá thể di chuyển tự do trong lối đi.\n" \
             "• Sai số nhầm lẫn background tối thiểu nhờ cơ chế phân đoạn cơ thể."
    p.font.name = "Segoe UI"
    p.font.size = Pt(10)
    p.font.color.rgb = DARK_TEXT

    # 4-Cell Metric Grid for Card 1
    m1_cells = [
        ("TP: 20.717 (Đúng)", NAVY),
        ("FN: 842 (Bỏ sót)", MUTED_TEXT),
        ("FP: 1.105 (Báo sai)", RED),
        ("Tổng: 35.800 frames", TECH_BLUE)
    ]
    grid_w = 2350000
    grid_h = 440000
    grid_gap = 100000
    grid_y = top_y + 6200000
    for g_idx, (g_txt, g_color) in enumerate(m1_cells):
        g_c = g_idx % 2
        g_r = g_idx // 2
        gx = 950000 + g_c * (grid_w + grid_gap)
        gy = grid_y + g_r * (grid_h + 80000)
        box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, gx, gy, grid_w, grid_h)
        box.fill.solid()
        box.fill.fore_color.rgb = WHITE
        box.line.color.rgb = CARD_BORDER
        tf_b = box.text_frame
        tf_b.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = tf_b.paragraphs[0]
        p.text = g_txt
        p.alignment = PP_ALIGN.CENTER
        p.font.name = "Segoe UI"
        p.font.size = Pt(9.5)
        p.font.bold = True
        p.font.color.rgb = g_color

    # Card 2: Normalized Matrix (Native AR = 1.3333. Width = 4800000, Height = 3600000)
    m2_x = 700000 + mw + gap
    c2 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, m2_x, top_y, mw, mh)
    c2.fill.solid()
    c2.fill.fore_color.rgb = CARD_BG
    c2.line.color.rgb = CARD_BORDER

    # Top stripe
    st2 = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, m2_x + 40000, top_y + 30000, mw - 80000, 70000)
    st2.fill.solid()
    st2.fill.fore_color.rgb = GOLD
    st2.line.fill.background()

    tb2 = slide.shapes.add_textbox(m2_x + 200000, top_y + 140000, mw - 400000, 450000)
    p = tb2.text_frame.paragraphs[0]
    p.text = "MA TRẬN NHẦM LẪN CHUẨN HÓA"
    p.font.name = "Segoe UI"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = NAVY

    if os.path.exists(img13_path):
        slide.shapes.add_picture(img13_path, m2_x + 250000, top_y + 650000, 4800000, 3600000)

    stat2 = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, m2_x + 250000, top_y + 4320000, 4800000, 450000)
    stat2.fill.solid()
    stat2.fill.fore_color.rgb = WHITE
    stat2.line.color.rgb = TECH_BLUE
    tf_s2 = stat2.text_frame
    tf_s2.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf_s2.paragraphs[0]
    p.text = "TỶ LỆ TRUE-POSITIVE ĐẠT 79% TRONG ĐIỀU KIỆN CHE KHUẤT"
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(10)
    p.font.bold = True
    p.font.color.rgb = TECH_BLUE

    tb2_d = slide.shapes.add_textbox(m2_x + 250000, top_y + 4820000, 4800000, 1300000)
    tf2 = tb2_d.text_frame
    tf2.word_wrap = True
    p = tf2.paragraphs[0]
    p.text = "• Trong môi trường có hàng rào sắt che khuất, tỷ lệ 79% là rất cao.\n" \
             "• Độ đặc hiệu nhận diện background đạt 1.00 (100%), không báo động ảo.\n" \
             "• Tự động bù trừ khi có nhiều cá thể đi sát nhau qua đa khung hình."
    p.font.name = "Segoe UI"
    p.font.size = Pt(10)
    p.font.color.rgb = DARK_TEXT

    # 4-Cell Metric Grid for Card 2
    m2_cells = [
        ("Độ nhạy: 96.1%", GREEN),
        ("Độ chính xác: 94.9%", TECH_BLUE),
        ("F1-Score: 0.955", NAVY),
        ("Đặc hiệu BG: 1.00", GOLD)
    ]
    for g_idx, (g_txt, g_color) in enumerate(m2_cells):
        g_c = g_idx % 2
        g_r = g_idx // 2
        gx = m2_x + 250000 + g_c * (grid_w + grid_gap)
        gy = grid_y + g_r * (grid_h + 80000)
        box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, gx, gy, grid_w, grid_h)
        box.fill.solid()
        box.fill.fore_color.rgb = WHITE
        box.line.color.rgb = CARD_BORDER
        tf_b = box.text_frame
        tf_b.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = tf_b.paragraphs[0]
        p.text = g_txt
        p.alignment = PP_ALIGN.CENTER
        p.font.name = "Segoe UI"
        p.font.size = Pt(9.5)
        p.font.bold = True
        p.font.color.rgb = g_color

    # Card 3: Split into 2 Stacked Cards (Top: Test Conditions, Bottom: Hardware & SLA)
    m3_x = m2_x + mw + gap
    h_c3 = 3550000
    gap_c3 = 200000
    h_c3_b = 3650000

    add_card(slide, m3_x, top_y, mw, h_c3, "QUY MÔ & ĐIỀU KIỆN KIỂM THỬ THỰC ĐỊA", [
        ("Tập dữ liệu kiểm nghiệm", "Hơn 35.000 khung hình video thực nghiệm ghi nhận trực tiếp tại chuồng trại TH True Milk."),
        ("Kháng rào chắn che khuất", "Mô hình nhận diện chuẩn xác ngay cả khi bị rào sắt và chấn song che khuất đến 60% thân."),
        ("Lọc nhiễu đa khung hình", "Thuật toán Temporal Voting loại bỏ 100% báo động giả do rung lắc hay bóng đổ ban ngày.")
    ], top_stripe_color=TECH_BLUE, body_size=Pt(10.5))

    add_card(slide, m3_x, top_y + h_c3 + gap_c3, mw, h_c3_b, "CHỈ SỐ ĐỘ TRỄ & SẴN SÀNG CÔNG NGHIỆP", [
        ("Độ trễ suy luận AI", "Toàn bộ chu trình đối chiếu và phân tích diễn ra trực tiếp tại máy tính biên chỉ mất 32ms/khung hình."),
        ("Tỷ lệ phát hiện dẫn đầu", "Độ nhạy 96.1% và độ đặc hiệu background 100% đảm bảo không bỏ sót bò bệnh, không gây phiền toái."),
        ("Kết luận sẵn sàng 24/7", "Mô hình đáp ứng hoàn hảo tiêu chuẩn vận hành công nghiệp 24/7 không người lái cho nông nghiệp công nghệ cao.")
    ], top_stripe_color=NAVY, body_size=Pt(10.5))

def build_slide_15(slide):
    # Đường cong hiệu năng mô hình AI
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    add_header(slide, "TÓM TẮT ĐƯỜNG CONG HIỆU NĂNG MÔ HÌNH AI",
               "Các chỉ số chuẩn mực kỹ thuật chứng minh độ ổn định và tin cậy cao của thuật toán thị giác",
               "PHẦN V // BENCHMARK")

    top_y = 2200000
    cw = 3950000
    ch = 4800000
    gap = 280000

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

        # Native AR of curve images = 1.50 (720x480). Width = 3550000, Height = 2366667
        img_p = os.path.join(MEDIA_DIR, img_fname)
        if os.path.exists(img_p):
            slide.shapes.add_picture(img_p, cx + 200000, top_y + 500000, 3550000, 2367000)

        # Highlight Stat Pill
        sp = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, cx + 200000, top_y + 2950000, cw - 400000, 440000)
        sp.fill.solid()
        sp.fill.fore_color.rgb = WHITE
        sp.line.color.rgb = CARD_BORDER
        tf_sp = sp.text_frame
        tf_sp.vertical_anchor = MSO_ANCHOR.MIDDLE
        p1 = tf_sp.paragraphs[0]
        p1.text = c_high
        p1.alignment = PP_ALIGN.CENTER
        p1.font.name = "Segoe UI"
        p1.font.size = Pt(10)
        p1.font.bold = True
        p1.font.color.rgb = TECH_BLUE

        tb_d = slide.shapes.add_textbox(cx + 200000, top_y + 3480000, cw - 400000, 1200000)
        tf = tb_d.text_frame
        tf.word_wrap = True
        p2 = tf.paragraphs[0]
        p2.text = c_desc
        p2.font.name = "Segoe UI"
        p2.font.size = Pt(10)
        p2.font.color.rgb = DARK_TEXT

    # Bottom Specs Table Card
    by = top_y + ch + 200000
    bh = 2400000
    bw = 16888000
    b_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 700000, by, bw, bh)
    b_card.fill.solid()
    b_card.fill.fore_color.rgb = WHITE
    b_card.line.color.rgb = CARD_BORDER

    # Title of bottom spec card
    tb_b = slide.shapes.add_textbox(950000, by + 120000, bw - 500000, 360000)
    tf_b = tb_b.text_frame
    p1 = tf_b.paragraphs[0]
    p1.text = "TỔNG HỢP THÔNG SỐ KỸ THUẬT MÔ HÌNH AI & PHẦN CỨNG TRIỂN KHAI"
    p1.font.name = "Segoe UI"
    p1.font.size = Pt(13)
    p1.font.bold = True
    p1.font.color.rgb = NAVY

    # 3 Structured Columns of Technical Specs
    specs_cols = [
        ("KIẾN TRÚC THUẬT TOÁN AI", [
            ("Mô hình", "YOLOv8-Pose tối ưu TensorRT FP16"),
            ("Độ phân giải", "Input 640 x 640 pixel RGB"),
            ("Khung xương", "17 Keypoints cơ thể động học")
        ]),
        ("HIỆU NĂNG SUY LUẬN & ĐỘ TRỄ", [
            ("Tốc độ suy luận", "32 ms/frame trên NVIDIA Edge GPU"),
            ("Tốc độ xử lý", "30 FPS thời gian thực mượt mà"),
            ("Tải đồng thời", "8 - 16 luồng camera / trạm biên")
        ]),
        ("CHỈ SỐ CHUẨN MỰC KỸ THUẬT", [
            ("Độ chính xác", "mAP@0.5 = 76.8% toàn diện"),
            ("Ngưỡng tin cậy", "Conf Threshold = 0.384 tối ưu"),
            ("Vận hành", "24/7 tự động hóa, kháng nhiễu cao")
        ])
    ]

    sp_w = 5200000
    sp_gap = 400000
    for s_idx, (col_title, items) in enumerate(specs_cols):
        sx = 950000 + s_idx * (sp_w + sp_gap)
        s_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, sx, by + 520000, sp_w, 1720000)
        s_box.fill.solid()
        s_box.fill.fore_color.rgb = CARD_BG
        s_box.line.color.rgb = CARD_BORDER
        tf_s = s_box.text_frame
        tf_s.word_wrap = True

        p_t = tf_s.paragraphs[0]
        p_t.text = col_title
        p_t.font.name = "Segoe UI"
        p_t.font.size = Pt(11)
        p_t.font.bold = True
        p_t.font.color.rgb = TECH_BLUE

        for i_idx, (k, v) in enumerate(items):
            p = tf_s.add_paragraph()
            p.space_before = Pt(3)
            r1 = p.add_run()
            r1.text = "• " + k + ": "
            r1.font.name = "Segoe UI"
            r1.font.size = Pt(10)
            r1.font.bold = True
            r1.font.color.rgb = NAVY
            r2 = p.add_run()
            r2.text = v
            r2.font.name = "Segoe UI"
            r2.font.size = Pt(10)
            r2.font.color.rgb = DARK_TEXT

def build_slide_17(slide):
    # Video Demo 01 (Pasture) - Preserves Video Picture 2 with NATIVE ASPECT RATIO
    clear_shapes_except_video(slide)
    set_slide_white_bg(slide)
    add_header(slide, "VIDEO DEMO 01: GIÁM SÁT DÁNG ĐI TRÊN BÃI CHĂN THẢ",
               "Thị giác máy tính bám vết và phân tích tư thế chuyển động tự nhiên ngoài trời",
               "PHẦN VI // DEMO THỰC TẾ")

    # Native AR of Video 1 (1280x582) = 2.199313.
    # Video width = 10500000, height = 4774210
    v_left = 700000
    v_top = 2250000
    v_w = 10500000
    v_h = 4774000

    # Re-position Picture 2 with EXACT native AR
    for sh in slide.shapes:
        if sh.name == "Picture 2":
            sh.left = v_left
            sh.top = v_top
            sh.width = v_w
            sh.height = v_h

    # Telemetry Status Box below video
    tele_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, v_left, v_top + v_h + 180000, v_w, 2350000)
    tele_box.fill.solid()
    tele_box.fill.fore_color.rgb = CARD_BG
    tele_box.line.color.rgb = CARD_BORDER

    tb_tele = slide.shapes.add_textbox(v_left + 200000, v_top + v_h + 260000, v_w - 400000, 2150000)
    tf_tele = tb_tele.text_frame
    tf_tele.word_wrap = True

    p_tt = tf_tele.paragraphs[0]
    p_tt.text = "THÔNG SỐ TELEMETRY TRỰC TIẾP TẠI HIỆN TRƯỜNG DEMO 01"
    p_tt.font.name = "Segoe UI"
    p_tt.font.size = Pt(12)
    p_tt.font.bold = True
    p_tt.font.color.rgb = NAVY

    t_metrics = [
        ("Độ phân giải & Tốc độ", "1080p Full HD @ 30 FPS thời gian thực"),
        ("Độ trễ suy luận AI", "32 ms/frame trực tiếp trên máy chủ biên GPU"),
        ("Đối tượng bám vết", "Cow #1 (Re-ID Locked, bám vết liên tục)"),
        ("Kết quả dáng đi", "Khập khiểng nhẹ (Điểm 2) — Phát hiện lệch nhịp sải chân")
    ]
    for m_idx, (m_k, m_v) in enumerate(t_metrics):
        p = tf_tele.add_paragraph()
        p.space_before = Pt(3)
        r1 = p.add_run()
        r1.text = "• " + m_k + ": "
        r1.font.name = "Segoe UI"
        r1.font.size = Pt(11)
        r1.font.bold = True
        r1.font.color.rgb = TECH_BLUE
        r2 = p.add_run()
        r2.text = m_v
        r2.font.name = "Segoe UI"
        r2.font.size = Pt(11)
        r2.font.color.rgb = DARK_TEXT

    # Right technical specs card
    rx = 11500000
    rw = 6088000
    rh = 7300000
    add_card(slide, rx, v_top, rw, rh, "THÔNG SỐ KỸ THUẬT DEMO 01", [
        ("Môi trường thực địa", "Bãi chăn thả ngoài trời tự nhiên, bề mặt nền đất không bằng phẳng, ánh sáng ban ngày tự nhiên."),
        ("Đối tượng giám sát", "Định danh cá thể bò sữa (`Cow #1`), bám vết liên tục qua khung nhận diện Object Tracking."),
        ("Trích xuất khung xương", "17 điểm khớp xương động học (xương sống, 4 khớp gối, cổ chân, đầu) bám sát từng bước đi."),
        ("Chỉ số đo lường trực tiếp", "Tự động phân tích nhịp bước chân, phát hiện độ lệch sải chân và đánh giá mức độ khập khiểng."),
        ("Tốc độ khung hình & Độ trễ", "Xử lý mượt mà ở tốc độ 30 FPS; độ trễ suy luận AI < 35ms."),
        ("Ứng dụng thực tế", "Giám sát đàn bò khi lùa ra bãi cỏ hoặc trở về chuồng; phát hiện sớm các chấn thương móng do va quẹt đá sỏi.")
    ], top_stripe_color=TECH_BLUE, body_size=Pt(12))

def build_slide_18(slide):
    # Video Demo 02 (Barn) - Preserves Video Picture 2 with NATIVE ASPECT RATIO (4:3)
    clear_shapes_except_video(slide)
    set_slide_white_bg(slide)
    add_header(slide, "VIDEO DEMO 02: GIÁM SÁT ĐA CÁ THỂ TỪ TRÊN CAO TẠI CHUỒNG NUÔI",
               "Góc nhìn camera trần nhà (Top-down) theo dõi hành vi và sức khỏe đàn bò chuồng kín",
               "PHẦN VI // DEMO THỰC TẾ")

    # Native AR of Video 2 (800x600) = 1.333333.
    # Height = 7200000, Width = 9600000
    v_left = 700000
    v_top = 2250000
    v_w = 9600000
    v_h = 7200000

    for sh in slide.shapes:
        if sh.name == "Picture 2":
            sh.left = v_left
            sh.top = v_top
            sh.width = v_w
            sh.height = v_h

    # Right specs card perfectly balances height
    rx = 10600000
    rw = 6988000
    rh = 7200000
    add_card(slide, rx, v_top, rw, rh, "THÔNG SỐ KỸ THUẬT DEMO 02", [
        ("Môi trường thực địa", "Chuồng nuôi kín có rơm lót sàn, hàng rào kim loại chia ô, mật độ chăn nuôi tập trung cao."),
        ("Góc nhìn camera", "Lắp đặt trên xà trần nhà (Top-down view 90°), bao quát toàn bộ khu vực ăn và nằm nghỉ."),
        ("Xử lý đa đối tượng", "Đồng thời phát hiện và bám vết 7 đến 10 cá thể trong một khung hình (`Cow #2, #4, #7, #10, #18, #19, #20`)."),
        ("Phân loại hành vi thông minh", "Tự động phân biệt trạng thái: Bò đang nằm nghỉ (Lying), Bò đứng dậy (Standing), Bò đang ăn (Feeding)."),
        ("Cảnh báo bất thường", "Phát hiện bò nằm liệt quá thời gian quy định (>14 tiếng/ngày) hoặc khó nhọc khi đứng dậy — dấu hiệu viêm khớp mạn tính."),
        ("Khả năng mở rộng", "Mỗi camera trần có thể quản lý 15-20 ô chuồng, tối ưu chi phí thiết bị cho trang trại TH True Milk.")
    ], top_stripe_color=TECH_BLUE, body_size=Pt(12))

def build_slide_19(slide):
    # Lợi ích kinh tế & Kỹ thuật mang lại cho Trang trại
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    add_header(slide, "HIỆU QUẢ KINH TẾ & GIÁ TRỊ VẬN HÀNH CHO TRANG TRẠI",
               "Lợi ích định lượng đo lường thực tế trên quy mô đàn 1.000 bò sữa tiêu chuẩn",
               "PHẦN VI // HIỆU QUẢ KINH TẾ")

    card_w = 8100000
    card_h = 3000000
    col_gap = 688000
    row_gap = 250000
    top_y = 2200000

    benefits = [
        ("1. BẢO TOÀN SẢN LƯỢNG SỮA (+15% ĐẾN 20%)",
         "+350 – 450 TRIỆU VNĐ / NĂM / 500 CON  (BẢO TOÀN SẢN LƯỢNG)",
         [("Tránh suy giảm sản lượng", "Bò bị đau móng giảm ăn, dẫn đến mất trung bình 300 - 500 lít sữa/con trong mỗi chu kỳ vắt sữa."),
          ("Can thiệp kịp thời", "Phát hiện ngay từ Điểm 1-2 giúp bò hồi phục sau 48h, không bị tụt đỉnh sản lượng sữa (Peak lactation)."),
          ("Giá trị kinh tế ròng", "Gia tăng doanh thu +350 đến 450 triệu VNĐ/chuồng 500 con/năm nhờ duy trì sản lượng ổn định.")], TECH_BLUE),

        ("2. GIẢM 45% CHI PHÍ THUỐC KHÁNG SINH & THÚ Y",
         "-45% CHI PHÍ THUỐC  ·  0% TỒN DƯ KHÁNG SINH TRONG SỮA",
         [("Hạn chế kháng sinh", "Can thiệp sớm chỉ cần xịt sát trùng thảo dược và tỉa móng cơ học, không dùng kháng sinh tiêm."),
          ("Không tồn dư thuốc", "Tránh hoàn toàn thiệt hại phải tiêu hủy sữa nhiễm kháng sinh không đạt tiêu chuẩn thu mua."),
          ("Kéo dài tuổi thọ đàn", "Kéo dài tuổi thọ khai thác sữa của đàn bò mẹ thêm 1.5 - 2 chu kỳ sinh sản.")], GREEN),

        ("3. TIẾT KIỆM 50% NHÂN CÔNG TUẦN TRA",
         "TIẾT KIỆM >2.000 GIỜ CÔNG TUẦN TRA / NĂM  (TỰ ĐỘNG HÓA 24/7)",
         [("Tự động hóa 24/7", "Hệ thống camera liên tục giám sát ngày đêm, thay thế việc cử nhân viên đi bộ rà soát từng ô chuồng."),
          ("Báo cáo số hóa", "Báo cáo tự động tổng hợp danh sách bò cần chăm sóc y tế gửi thẳng đến điện thoại kỹ sư thú y."),
          ("Nâng cao năng suất", "Tiết kiệm >2.000 giờ công tuần tra/năm cho mỗi cụm trang trại tập trung quy mô lớn.")], GOLD),

        ("4. 100% BẢO ĐẢM PHÚC LỢI ĐỘNG VẬT (ANIMAL WELFARE)",
         "100% BẢO ĐẢM PHÚC LỢI ĐỘNG VẬT  ·  CHUẨN GLOBALGAP & ORGANIC",
         [("Hoàn toàn không chạm", "Không gây stress tâm lý, không làm trầy xước mô hay tổn thương tai/cổ do vòng đeo cảm biến."),
          ("Tiêu chuẩn quốc tế", "Đáp ứng các chứng chỉ chăn nuôi nhân đạo hữu cơ khắt khe (GlobalGAP, Organic, Certified Humane)."),
          ("Nâng tầm thương hiệu", "Khẳng định vị thế trang trại sữa công nghệ cao tiên phong ứng dụng AI bền vững của TH True Milk.")], DEEP_BLUE)
    ]

    for idx, (title, kpi_txt, bullets, stripe_c) in enumerate(benefits):
        col = idx % 2
        row = idx // 2
        cx = 700000 + col * (card_w + col_gap)
        cy = top_y + row * (card_h + row_gap)

        card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, cx, cy, card_w, card_h)
        card.fill.solid()
        card.fill.fore_color.rgb = CARD_BG
        card.line.color.rgb = CARD_BORDER

        # Stripe
        st = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, cx + 40000, cy + 30000, card_w - 80000, 70000)
        st.fill.solid()
        st.fill.fore_color.rgb = stripe_c
        st.line.fill.background()

        # Title
        tb_t = slide.shapes.add_textbox(cx + 220000, cy + 130000, card_w - 440000, 380000)
        tf_t = tb_t.text_frame
        tf_t.word_wrap = True
        tf_t.margin_left = tf_t.margin_top = 0
        p = tf_t.paragraphs[0]
        p.text = title
        p.font.name = "Segoe UI"
        p.font.size = Pt(13)
        p.font.bold = True
        p.font.color.rgb = NAVY

        # KPI Highlight Pill
        kpi_pill = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, cx + 220000, cy + 540000, card_w - 440000, 440000)
        kpi_pill.fill.solid()
        kpi_pill.fill.fore_color.rgb = WHITE
        kpi_pill.line.color.rgb = stripe_c
        tf_kpi = kpi_pill.text_frame
        tf_kpi.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = tf_kpi.paragraphs[0]
        p.text = kpi_txt
        p.alignment = PP_ALIGN.CENTER
        p.font.name = "Segoe UI"
        p.font.size = Pt(10)
        p.font.bold = True
        p.font.color.rgb = stripe_c

        # Bullets
        tb_b = slide.shapes.add_textbox(cx + 220000, cy + 1040000, card_w - 440000, 1850000)
        tf_b = tb_b.text_frame
        tf_b.word_wrap = True
        tf_b.margin_left = tf_b.margin_top = 0
        for b_idx, (b_lead, b_body) in enumerate(bullets):
            p = tf_b.paragraphs[0] if b_idx == 0 else tf_b.add_paragraph()
            p.space_after = Pt(4)
            r1 = p.add_run()
            r1.text = "• " + b_lead + ": "
            r1.font.name = "Segoe UI"
            r1.font.size = Pt(10.5)
            r1.font.bold = True
            r1.font.color.rgb = NAVY
            r2 = p.add_run()
            r2.text = b_body
            r2.font.name = "Segoe UI"
            r2.font.size = Pt(10.5)
            r2.font.color.rgb = DARK_TEXT

    # Bottom ROI Summary Banner
    bot_roi = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 700000, 8700000, 16888000, 950000)
    bot_roi.fill.solid()
    bot_roi.fill.fore_color.rgb = NAVY
    bot_roi.line.fill.background()
    tf_roi = bot_roi.text_frame
    tf_roi.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf_roi.paragraphs[0]
    p.text = "BÀI TOÁN HOÀN VỐN ĐẦU TƯ (ROI): THỜI GIAN THU HỒI VỐN THỰC TẾ TỪ 6 – 8 THÁNG TRÊN QUY MÔ ĐÀN 1.000 BÒ SỮA"
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = WHITE

def build_slide_20(slide):
    # Tổng kết & Thông tin liên hệ Sumo Lab
    clear_all_shapes(slide)
    set_slide_white_bg(slide)
    add_header(slide, "TỔNG KẾT & KẾT NỐI HỢP TÁC TRIỂN KHAI",
               "Sumo Lab — Đơn vị tiên phong cung cấp giải pháp Tự động hóa & AI Nông nghiệp tại Việt Nam",
               "TỔNG KẾT & LIÊN HỆ")

    top_y = 2200000
    lw = 8800000
    rw = 7588000
    ch = 7300000

    # Left: 5 distinct modular capability blocks
    left_caps = [
        ("1. CÔNG NGHỆ AI & THUẬT TOÁN TỰ CHỦ 100%", TECH_BLUE,
         "Toàn bộ mô hình thị giác AI và thuật toán động học được R&D bởi Sumo Lab, tối ưu hóa riêng cho đàn bò và khí hậu Việt Nam.",
         "[100% In-house AI]"),
        ("2. THIẾT BỊ PHẦN CỨNG CHUẨN CÔNG NGHIỆP BỀN BỈ", NAVY,
         "Camera IP PoE và máy tính biên Edge IPC đạt tiêu chuẩn IP67 chống nước, kháng bụi bẩn và amoniac chuồng trại, vận hành 24/7.",
         "[IP67 Heavy-Duty]"),
        ("3. TÍCH HỢP LIỀN MẠCH SCADA, ERP & DIGITAL TWIN", TECH_BLUE,
         "Dễ dàng kết nối vào hạ tầng camera sẵn có và phần mềm ERP/SCADA của trang trại qua RESTful API / MQTT không làm gián đoạn sản xuất.",
         "[Zero-Downtime API]"),
        ("4. ĐỘI NGŨ CHUYÊN GIA KỸ THUẬT THỰC CHIẾN", GOLD,
         "Đội ngũ Thạc sỹ, Kỹ sư giàu kinh nghiệm thực chiến trong các dự án công nghệ cao, tự động hóa SCADA, Robotics và AI thị giác.",
         "[Master & PhD Team]"),
        ("5. CAM KẾT DỊCH VỤ BẢO HÀNH & HỖ TRỢ 24/7", GREEN,
         "Cam kết đồng hành kỹ thuật tại chỗ, cập nhật mô hình AI định kỳ và phản hồi xử lý sự cố trong vòng 2 giờ (SLA 99.9%).",
         "[SLA 99.9% 24/7]")
    ]

    sub_h = 1320000
    sub_gap = 175000
    for idx, (c_title, c_color, c_desc, c_badge) in enumerate(left_caps):
        cy = top_y + idx * (sub_h + sub_gap)
        sc = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 700000, cy, lw, sub_h)
        sc.fill.solid()
        sc.fill.fore_color.rgb = CARD_BG
        sc.line.color.rgb = CARD_BORDER

        # Left stripe
        ls = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 700000 + 30000, cy + 30000, 70000, sub_h - 60000)
        ls.fill.solid()
        ls.fill.fore_color.rgb = c_color
        ls.line.fill.background()

        # Title
        tb_t = slide.shapes.add_textbox(700000 + 160000, cy + 100000, lw - 2000000, 360000)
        tf_t = tb_t.text_frame
        tf_t.word_wrap = True
        tf_t.margin_left = tf_t.margin_top = 0
        p = tf_t.paragraphs[0]
        p.text = c_title
        p.font.name = "Segoe UI"
        p.font.size = Pt(12)
        p.font.bold = True
        p.font.color.rgb = NAVY

        # Tech Badge on the right
        badge = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 700000 + lw - 1800000, cy + 100000, 1650000, 340000)
        badge.fill.solid()
        badge.fill.fore_color.rgb = WHITE
        badge.line.color.rgb = c_color
        tf_bg = badge.text_frame
        tf_bg.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = tf_bg.paragraphs[0]
        p.text = c_badge
        p.alignment = PP_ALIGN.CENTER
        p.font.name = "Segoe UI"
        p.font.size = Pt(9.5)
        p.font.bold = True
        p.font.color.rgb = c_color

        # Description
        tb_d = slide.shapes.add_textbox(700000 + 160000, cy + 480000, lw - 320000, sub_h - 560000)
        tf_d = tb_d.text_frame
        tf_d.word_wrap = True
        tf_d.margin_left = tf_d.margin_top = 0
        p = tf_d.paragraphs[0]
        p.text = c_desc
        p.font.name = "Segoe UI"
        p.font.size = Pt(10.5)
        p.font.color.rgb = DARK_TEXT

    # Right: Contact Card with Image 18 & Image 19
    rx = 700000 + lw + 500000
    c_card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, rx, top_y, rw, ch)
    c_card.fill.solid()
    c_card.fill.fore_color.rgb = WHITE
    c_card.line.color.rgb = CARD_BORDER

    # Top stripe
    st = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, rx + 40000, top_y + 30000, rw - 80000, 70000)
    st.fill.solid()
    st.fill.fore_color.rgb = GOLD
    st.line.fill.background()

    tb_t = slide.shapes.add_textbox(rx + 250000, top_y + 140000, rw - 500000, 450000)
    p = tb_t.text_frame.paragraphs[0]
    p.text = "THÔNG TIN LIÊN HỆ & TƯ VẤN KỸ THUẬT"
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(14)
    p.font.bold = True
    p.font.color.rgb = NAVY

    # Banner image18.png (Native size 1423x309, AR = 4.605178).
    # Width = 7000000, Height = 1520000 (Exact AR!)
    img18_path = os.path.join(MEDIA_DIR, "image18.png")
    if os.path.exists(img18_path):
        slide.shapes.add_picture(img18_path, rx + (rw - 7000000)//2, top_y + 650000, 7000000, 1520000)

    # QR Code image19.png (Native size 443x443, AR = 1.0).
    # Exact square 2400000 x 2400000
    img19_path = os.path.join(MEDIA_DIR, "image19.png")
    if os.path.exists(img19_path):
        slide.shapes.add_picture(img19_path, rx + (rw - 2400000)//2, top_y + 2350000, 2400000, 2400000)

    # Contact details below QR
    tb_c = slide.shapes.add_textbox(rx + 250000, top_y + 4950000, rw - 500000, 2200000)
    tf_c = tb_c.text_frame
    tf_c.word_wrap = True
    p1 = tf_c.paragraphs[0]
    p1.text = "CÔNG TY TNHH SUMO SOLUTIONS VIETNAM (SUMO LAB)"
    p1.alignment = PP_ALIGN.CENTER
    p1.font.name = "Segoe UI"
    p1.font.size = Pt(13)
    p1.font.bold = True
    p1.font.color.rgb = NAVY

    p2 = tf_c.add_paragraph()
    p2.space_before = Pt(4)
    p2.text = "Quét mã QR để kết nối trực tiếp với đội ngũ chuyên gia Sumo Lab\nHotline: (+84) 909.xxx.xxx  ·  Website: www.sumolab.vn\nXin chân thành cảm ơn Quý Lãnh đạo Tập đoàn TH True Milk!"
    p2.alignment = PP_ALIGN.CENTER
    p2.font.name = "Segoe UI"
    p2.font.size = Pt(11)
    p2.font.color.rgb = DARK_TEXT

print("All perfected slide builders defined.")
