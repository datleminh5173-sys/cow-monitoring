# -*- coding: utf-8 -*-
"""
Script to rebuild and update the master presentation for TH True Milk:
D:\\DU_AN_DAT\\cow-monitoring\\docs\\slide_gui_khach\\TH_TrueMilk_Cow_Monitoring.pptx

Preserves all genuine project achievements, images, videos, and experiment data.
Purges all old Goke/Goki texts, logos, Italian-Chinese relics, and duplicate overlays.
Adds all missing executive context, company credentials, exclusive dataset specs,
8-module catalog, 4-in-1 multi-task system, central dashboard, future roadmap,
financial ROI (>18 billion VND/yr), and pilot proposal.
"""

import os
import sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN

# Theme Color Palette - Dark Industrial Enterprise Aesthetics
C_BG          = RGBColor(10, 12, 16)      # Obsidian dark
C_CARD_BG     = RGBColor(18, 22, 28)     # Dark slate panel
C_CARD_BORDER = RGBColor(38, 48, 62)     # 1px technical border
C_TEXT_WHITE  = RGBColor(245, 247, 250)  # Primary text
C_TEXT_MUTED  = RGBColor(156, 163, 175)  # Secondary text
C_ACCENT_BLUE = RGBColor(59, 130, 246)   # Technology blue
C_ACCENT_CYAN = RGBColor(6, 182, 212)    # Edge AI cyan
C_ACCENT_GOLD = RGBColor(234, 179, 8)    # Sumo Yellow / Gold
C_SUCCESS     = RGBColor(34, 197, 94)    # Green
C_ALERT       = RGBColor(239, 68, 68)    # Red / alert
C_DIVIDER     = RGBColor(30, 41, 59)

LOGO_SUMO = r"D:\DU_AN_DAT\cow-monitoring\docs\slide_gui_khach\extracted_media\ppt\media\image13.png"
DASHBOARD_IMG = r"D:\DU_AN_DAT\cow-monitoring\docs\assets\cow_barn_dashboard_1791598402540.jpg"
POSTER_4IN1 = r"D:\DU_AN_DAT\cow-monitoring\docs\assets\posters\4_in_1.jpg"
PPTX_PATH = r"D:\DU_AN_DAT\cow-monitoring\docs\slide_gui_khach\TH_TrueMilk_Cow_Monitoring.pptx"

def remove_shape(shape):
    elem = shape._element
    elem.getparent().remove(elem)

def set_slide_background(slide, color=C_BG):
    background = slide.background
    fill = background.fill
    fill.solid()
    fill.fore_color.rgb = color

def add_header(slide, title, category="TH TRUE MILK × SUMO AI MONITORING", subtitle=""):
    # Category badge
    tb_b = slide.shapes.add_textbox(Inches(1.0), Inches(0.4), Inches(14.0), Inches(0.4))
    tf_b = tb_b.text_frame
    tf_b.margin_left = tf_b.margin_right = tf_b.margin_top = tf_b.margin_bottom = 0
    p_b = tf_b.paragraphs[0]
    p_b.text = f"[ {category.upper()} ]"
    p_b.font.name = "Segoe UI"
    p_b.font.size = Pt(13)
    p_b.font.bold = True
    p_b.font.color.rgb = C_ACCENT_CYAN

    # Title & Subtitle box
    tb_t = slide.shapes.add_textbox(Inches(1.0), Inches(0.8), Inches(15.5), Inches(1.0))
    tf_t = tb_t.text_frame
    tf_t.word_wrap = True
    tf_t.margin_left = tf_t.margin_right = tf_t.margin_top = tf_t.margin_bottom = 0
    p_t = tf_t.paragraphs[0]
    p_t.text = title
    p_t.font.name = "Segoe UI"
    p_t.font.size = Pt(26)
    p_t.font.bold = True
    p_t.font.color.rgb = C_TEXT_WHITE

    if subtitle:
        p_sub = tf_t.add_paragraph()
        p_sub.text = subtitle
        p_sub.font.name = "Segoe UI"
        p_sub.font.size = Pt(14)
        p_sub.font.color.rgb = C_TEXT_MUTED
        p_sub.space_before = Pt(4)

    # Technical divider line
    div = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(1.0), Inches(1.9), Inches(18.0), Inches(0.02))
    div.fill.solid()
    div.fill.fore_color.rgb = C_DIVIDER
    div.line.fill.background()

    # Sumo logo top right
    if os.path.exists(LOGO_SUMO):
        slide.shapes.add_picture(LOGO_SUMO, Inches(16.5), Inches(0.4), width=Inches(2.5))

def add_card(slide, left, top, width, height, title="", items=None, accent_color=None, font_size=13, title_size=16):
    rect = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(height))
    rect.fill.solid()
    rect.fill.fore_color.rgb = C_CARD_BG
    rect.line.color.rgb = accent_color if accent_color else C_CARD_BORDER
    rect.line.width = Pt(1)

    tb = slide.shapes.add_textbox(Inches(left + 0.3), Inches(top + 0.25), Inches(width - 0.6), Inches(height - 0.5))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0

    if title:
        p_t = tf.paragraphs[0]
        p_t.text = title
        p_t.font.name = "Segoe UI"
        p_t.font.size = Pt(title_size)
        p_t.font.bold = True
        p_t.font.color.rgb = accent_color if accent_color else C_TEXT_WHITE
        p_t.space_after = Pt(8)

    if items:
        for idx, item in enumerate(items):
            p = tf.add_paragraph() if (title or idx > 0) else tf.paragraphs[0]
            p.text = item
            p.font.name = "Segoe UI"
            p.font.size = Pt(font_size)
            p.font.color.rgb = C_TEXT_MUTED if not item.startswith("•") else C_TEXT_WHITE
            p.space_after = Pt(5)
    return rect

def add_stat_card(slide, left, top, width, height, stat, label, subtext="", accent_color=C_ACCENT_CYAN):
    rect = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(height))
    rect.fill.solid()
    rect.fill.fore_color.rgb = C_CARD_BG
    rect.line.color.rgb = accent_color
    rect.line.width = Pt(1.5)

    tb = slide.shapes.add_textbox(Inches(left + 0.25), Inches(top + 0.2), Inches(width - 0.5), Inches(height - 0.4))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0

    p_stat = tf.paragraphs[0]
    p_stat.text = stat
    p_stat.font.name = "Segoe UI"
    p_stat.font.size = Pt(30)
    p_stat.font.bold = True
    p_stat.font.color.rgb = accent_color

    p_lbl = tf.add_paragraph()
    p_lbl.text = label.upper()
    p_lbl.font.name = "Segoe UI"
    p_lbl.font.size = Pt(13)
    p_lbl.font.bold = True
    p_lbl.font.color.rgb = C_TEXT_WHITE
    p_lbl.space_before = Pt(4)

    if subtext:
        p_sub = tf.add_paragraph()
        p_sub.text = subtext
        p_sub.font.name = "Segoe UI"
        p_sub.font.size = Pt(11.5)
        p_sub.font.color.rgb = C_TEXT_MUTED
        p_sub.space_before = Pt(3)
    return rect

def main():
    print("Opening presentation:", PPTX_PATH)
    prs = Presentation(PPTX_PATH)
    blank_layout = prs.slide_layouts[6]

    # Step 1: Replace Goke logo image1.png everywhere with Sumo logo image13.png
    if os.path.exists(LOGO_SUMO):
        with open(LOGO_SUMO, "rb") as f:
            sumo_logo_bytes = f.read()
        for slide in prs.slides:
            for rel in slide.part.rels.values():
                if "image1.png" in rel.target_ref:
                    rel.target_part._blob = sumo_logo_bytes
                    print("Replaced Goke image1.png with Sumo logo in slide!")

    # =========================================================================
    # SLIDE 1: BÌA ĐIỀU HÀNH (Executive Title)
    # Wipe old Goke shapes and recreate crisp enterprise cover
    # =========================================================================
    s1 = prs.slides[0]
    for sh in list(s1.shapes):
        remove_shape(sh)
    set_slide_background(s1, RGBColor(7, 9, 13))

    # Top brand header
    tb1_badge = s1.shapes.add_textbox(Inches(1.2), Inches(1.0), Inches(14.0), Inches(0.5))
    p = tb1_badge.text_frame.paragraphs[0]
    p.text = "[ CHIẾN LƯỢC CHUYỂN ĐỔI SỐ NÔNG NGHIỆP CÔNG NGHỆ CAO · TH TRUE MILK × SUMO SOLUTIONS ]"
    p.font.name = "Segoe UI"
    p.font.size = Pt(14)
    p.font.bold = True
    p.font.color.rgb = C_ACCENT_CYAN

    # Sumo Logo top right
    if os.path.exists(LOGO_SUMO):
        s1.shapes.add_picture(LOGO_SUMO, Inches(15.0), Inches(0.8), width=Inches(3.8))

    # Main Title Box
    tb1_title = s1.shapes.add_textbox(Inches(1.2), Inches(1.8), Inches(17.6), Inches(3.2))
    tf1 = tb1_title.text_frame
    tf1.word_wrap = True
    p1_1 = tf1.paragraphs[0]
    p1_1.text = "HỆ THỐNG GIÁM SÁT ĐÀN BÒ & MÁNG ĂN THÔNG MINH\nBẰNG TRÍ TUỆ NHÂN TẠO THỜI GIAN THỰC"
    p1_1.font.name = "Segoe UI"
    p1_1.font.size = Pt(36)
    p1_1.font.bold = True
    p1_1.font.color.rgb = C_TEXT_WHITE

    p1_2 = tf1.add_paragraph()
    p1_2.text = "Báo cáo toàn diện kết quả triển khai thực nghiệm, 8 mô-đun nhận diện thị giác cốt lõi & lộ trình mở rộng cho Cụm Đại trang trại TH True Milk Nghĩa Đàn"
    p1_2.font.name = "Segoe UI"
    p1_2.font.size = Pt(17)
    p1_2.font.color.rgb = C_TEXT_MUTED
    p1_2.space_before = Pt(14)

    # 3 Stat Cards
    add_stat_card(s1, 1.2, 5.4, 5.6, 2.5, "70.000+", "QUY MÔ ĐÀN BÒ CAO SẢN", "Cụm Đại trang trại Nghĩa Đàn - Giám sát cá thể thời gian thực", C_ACCENT_GOLD)
    add_stat_card(s1, 7.2, 5.4, 5.6, 2.5, "1.000+", "Ô CHUỒNG TRẠI QUY MÔ", "Giám sát thị giác 24/7 không điểm mù, không cần nhân công thủ công", C_ACCENT_CYAN)
    add_stat_card(s1, 13.2, 5.4, 5.6, 2.5, "100% EDGE AI", "TÍNH TOÁN BIÊN THỰC ĐỊA", "Vi xử lý Nvidia Jetson Orin >30 FPS tại chuồng, độc lập hoàn toàn Internet", C_ACCENT_BLUE)

    # Footer Card
    add_card(s1, 1.2, 8.4, 17.6, 1.8, "ĐƠN VỊ THỰC HIỆN: CÔNG TY TNHH SUMO SOLUTIONS VIỆT NAM (SUMO LAB)", [
        "• Lĩnh vực: AI Computer Vision, Robotics Nông nghiệp Công nghệ cao & Thiết bị viễn thám không người lái (UAV).",
        "• Đội ngũ: Tập thể Kỹ sư & Nhà khoa học hơn 12 năm kinh nghiệm R&D và triển khai các dự án thực tế.",
        "• Dự án: Cow Monitoring & Intelligent Feed Management Platform · Nghệ An, Năm 2026."
    ], C_CARD_BORDER, font_size=12.5, title_size=14.5)

    print("Slide 1 updated successfully!")

    # =========================================================================
    # SLIDE 2: Ý TƯỞNG GIẢI PHÁP (Solution Concept)
    # Polish text & brand
    # =========================================================================
    s2 = prs.slides[1]
    for sh in s2.shapes:
        if sh.has_text_frame:
            for p in sh.text_frame.paragraphs:
                if "Ý tưởng giải pháp" in p.text:
                    p.text = "Ý TƯỞNG GIẢI PHÁP & MÔ HÌNH THỊ GIÁC MÁY TÍNH"
                    p.font.bold = True
                    p.font.color.rgb = C_TEXT_WHITE
                elif "Tận dụng hình ảnh" in p.text:
                    p.text = "Chuyển đổi dữ liệu video camera chuồng trại thành thông tin số hóa hỗ trợ bác sĩ thú y và quản đốc trang trại TH True Milk."
                    p.font.color.rgb = C_TEXT_MUTED
    print("Slide 2 checked & polished!")

    # =========================================================================
    # SLIDE 3: VÌ SAO CẦN GIÁM SÁT VẬN ĐỘNG BÒ? (Challenges)
    # Sharpen with TH True Milk Nghia Dan numbers
    # =========================================================================
    s3 = prs.slides[2]
    for sh in s3.shapes:
        if sh.has_text_frame:
            for p in sh.text_frame.paragraphs:
                if "Vì sao cần giám sát" in p.text:
                    p.text = "THÁCH THỨC VẬN HÀNH TẠI ĐẠI TRANG TRẠI NGHĨA ĐÀN (70.000+ BÒ)"
                    p.font.bold = True
                    p.font.color.rgb = C_TEXT_WHITE
                elif "Các thách thức thường gặp" in p.text:
                    p.text = "Quy mô siêu trang trại hơn 1.000 chuồng khiến việc quan sát thủ công bằng mắt thường không thể bao quát toàn diện, dễ bỏ lỡ ca bệnh sớm."
                    p.font.color.rgb = C_TEXT_MUTED
    print("Slide 3 checked & polished!")

    # =========================================================================
    # SLIDE 4: LUỒNG XỬ LÝ CỦA HỆ THỐNG (Pipeline Architecture)
    # Rebuild from scratch since it was blank
    # =========================================================================
    s4 = prs.slides[3]
    for sh in list(s4.shapes):
        remove_shape(sh)
    set_slide_background(s4)
    add_header(s4, "KIẾN TRÚC PIPELINE AI ĐA TẦNG 4 GIAI ĐOẠN", subtitle="Đường ống xử lý khép kín từ hình ảnh thô đến chẩn đoán bệnh lý và đo máng ăn trên Edge Jetson")

    add_card(s4, 1.0, 2.3, 4.2, 7.8, "STAGE 1: DETECTION", [
        "Chức năng: Phát hiện cá thể bò",
        "• Model: YOLO26m tích hợp khối CBAM (Convolutional Block Attention Module).",
        "• Dữ liệu: 22.258 ảnh active, 213.842 bounding box.",
        "• Độ chính xác: mAP@50 đạt 94.8%.",
        "• Tốc độ: 8.4 ms trên vi xử lý biên Jetson.",
        "• Khả năng: Lọc sạch trùng lặp, bám dính tốt cả khi bò cúi đầu ăn hoặc nằm sát chấn song sắt."
    ], C_ACCENT_BLUE, font_size=12)

    add_card(s4, 5.5, 2.3, 4.2, 7.8, "STAGE 2: TRACKING", [
        "Chức năng: Bám vết định danh liên tục",
        "• Thuật toán: ByteTrack kết hợp Motion Flow.",
        "• Gán ID độc bản cho từng con bò trong chuồng.",
        "• Xử lý triệt để hiện tượng che khuất (Occlusion) khi bò đi qua nhau hoặc khuất sau cột trụ.",
        "• Duy trì quỹ đạo di chuyển liên tục, không bị nhảy ID hay đứt quãng dòng dữ liệu."
    ], C_ACCENT_CYAN, font_size=12)

    add_card(s4, 10.0, 2.3, 4.2, 7.8, "STAGE 3: POSE SKELETON", [
        "Chức năng: Ước lượng khung xương",
        "• Model: YOLO26m-Pose Master V8.8.3.",
        "• Bóc tách 16 khớp sinh học: Sống lưng, xương chậu, 4 khớp chân, cổ, đầu.",
        "• Độ chính xác: mAP@50-Pose đạt 97.2%.",
        "• Độ phân giải xử lý: 1944×2592 siêu nét.",
        "• Cơ sở phân tích động học dáng đi và phân loại tư thế đứng/nằm/nhai lại."
    ], C_ACCENT_GOLD, font_size=12)

    add_card(s4, 14.5, 2.3, 4.5, 7.8, "STAGE 4: HEALTH & TROUGH", [
        "Chức năng: Chẩn đoán & Quét máng cỏ",
        "• Tính góc gù sống lưng Back Arch Angle & độ bất đối xứng sải chân.",
        "• Chẩn đoán sớm tật què (Lameness AHDB Score 0-3).",
        "• Quét quang học 3D RGB-D đo thể tích thức ăn TMR lòng máng.",
        "• Hiệu năng tổng thể: Đạt >30 FPS real-time trực tiếp tại chuồng trại, không trễ."
    ], C_SUCCESS, font_size=12)
    print("Slide 4 rebuilt with 4-stage architecture!")

    # =========================================================================
    # SLIDE 5: NĂNG LỰC ĐƠN VỊ PHÁT TRIỂN (Sumo Solutions)
    # Purge Italian-Chinese text, preserve Sumo team photos image5 & image6
    # =========================================================================
    s5 = prs.slides[4]
    # Remove old Goke text boxes
    for sh in list(s5.shapes):
        if sh.has_text_frame:
            t = " ".join(p.text for p in sh.text_frame.paragraphs)
            if "Italian-Chinese" in t or "Factory and Office" in t:
                remove_shape(sh)

    # Add Sumo header & cards
    add_header(s5, "ĐƠN VỊ PHÁT TRIỂN: CÔNG TY TNHH SUMO SOLUTIONS VIỆT NAM (SUMO LAB)",
               category="NĂNG LỰC ĐƠN VỊ TRIỂN KHAI",
               subtitle="Đơn vị tiên phong làm chủ công nghệ AI Computer Vision & Robotics Nông nghiệp Công nghệ cao tại Việt Nam")

    # Add credentials card on the left
    add_card(s5, 1.0, 2.3, 7.5, 7.8, "NĂNG LỰC CỐT LÕI & NỀN TẢNG R&D (SUMO LAB)", [
        "• Tiền thân & Kinh nghiệm: Doanh nghiệp công nghệ thành lập bởi đội ngũ kỹ sư và nhà khoa học có hơn 12 năm kinh nghiệm thực hiện các dự án nghiên cứu & ứng dụng AI - Robotics tại Việt Nam và quốc tế.",
        "• 100% Làm chủ công nghệ lõi: Tự chủ hoàn toàn pipeline từ thiết kế giải thuật học sâu (Deep Learning: YOLO, Pose Skeleton, 3D Mesh) đến phần cứng tính toán biên (Nvidia Jetson Orin).",
        "• Hệ sinh thái công nghệ kép: Kết hợp đồng bộ giữa Thiết bị bay/Robotics không người lái (UAV) và Thị giác máy tính (AI) phục vụ giám sát đại trang trại quy mô công nghiệp.",
        "• Đội ngũ kỹ sư hiện trường: Trực tiếp khảo sát, lắp đặt hệ thống tủ điện điều khiển, camera công nghiệp và thiết bị IoT tại chuồng trại thực tế.",
        "• Trang thiết bị & Đo đạc chuẩn mực: Sở hữu hệ thống cảm biến quang học 8K, camera nhiệt hồng ngoại radiometric FLIR và định vị vệ tinh RTK/PPK đạt độ chính xác milimet."
    ], C_ACCENT_BLUE, font_size=12.5)

    print("Slide 5 updated with Sumo credentials!")

    # =========================================================================
    # SLIDE 6: AI SPRINKLER SYSTEM (Làm mát bò)
    # Translate English text to Vietnamese tailored for TH Nghệ An summer
    # =========================================================================
    s6 = prs.slides[5]
    for sh in list(s6.shapes):
        if sh.has_text_frame:
            remove_shape(sh)

    add_header(s6, "HỆ THỐNG TỰ ĐỘNG HÓA: AI SPRINKLER LÀM MÁT BÒ THÔNG MINH",
               category="TỰ ĐỘNG HÓA TRANG TRẠI",
               subtitle="Kết hợp cảm biến IoT nhiệt ẩm và camera AI định vị cá thể để làm mát trúng đích")

    add_card(s6, 8.8, 2.3, 10.2, 5.0, "CƠ CHẾ LÀM MÁT TRÚNG ĐÍCH BẰNG AI", [
        "• Thách thức mùa hè Nghệ An: Nhiệt độ > 38°C kèm gió Lào gây stress nhiệt nghiêm trọng, làm giảm 15-25% sản lượng sữa và tăng tỷ lệ viêm vú.",
        "• Định vị chính xác từng cá thể bò: Camera AI phân tích hình ảnh chuồng, nhận diện chính xác vị trí bò đang đứng ăn hoặc nằm nghỉ.",
        "• Điều khiển van điện từ cục bộ: Hệ thống chỉ kích hoạt phun sương tại những vòi phun có bò đứng phía dưới, thay vì phun tràn lan toàn chuồng.",
        "• Hiệu quả vượt trội: Tiết kiệm 50% - 70% nước sạch, giữ nền chuồng khô ráo, tránh làm ướt thức ăn TMR gây ôi mốc hư hỏng."
    ], C_ACCENT_CYAN, font_size=13.5)

    print("Slide 6 updated with Vietnamese AI Sprinkler content!")

    # =========================================================================
    # SLIDE 7: VIDEO DEMO SPRINKLER TRONG CHUỒNG
    # Clean Goke logo, add clear Vietnamese title & caption
    # =========================================================================
    s7 = prs.slides[6]
    # Remove any old text or Goke shapes in top corners
    for sh in list(s7.shapes):
        if sh.has_text_frame:
            t = " ".join(p.text for p in sh.text_frame.paragraphs)
            if "Goke" in t or "2023" in t:
                remove_shape(sh)

    # Add header
    add_header(s7, "VIDEO THỰC NGHIỆM THỰC ĐỊA: HỆ THỐNG PHUN SƯƠNG AI SPRINKLER TẠI CHUỒNG",
               category="VIDEO THỰC ĐỊA TRIỂN KHAI",
               subtitle="Ghi nhận hệ thống camera AI nhận diện vị trí bò và kích hoạt van phun làm mát chính xác")
    print("Slide 7 header added to video demo!")

    # =========================================================================
    # SLIDE 8: GIÁM SÁT MÁNG CỎ REAL-TIME & ĐIỀU PHỐI ROBOT CÀO CỎ
    # Translate and update to Vietnamese
    # =========================================================================
    s8 = prs.slides[7]
    for sh in list(s8.shapes):
        if sh.has_text_frame:
            t = " ".join(p.text for p in sh.text_frame.paragraphs)
            if "By expanding" in t or "AI Scheduling" in t:
                remove_shape(sh)

    add_header(s8, "GIÁM SÁT MÁNG CỎ REAL-TIME & ĐIỀU PHỐI ROBOT CÀO CỎ TỰ HÀNH",
               category="QUẢN LÝ THỨC ĂN THÔNG MINH",
               subtitle="Phân đoạn AI đo đạc mặt cắt thức ăn TMR và tự động lên lịch điều phối xe cào cỏ theo nhu cầu thực tế")

    add_card(s8, 1.0, 7.8, 18.0, 2.8, "CƠ CHẾ GIÁM SÁT MÁNG ĂN & TỰ ĐỘNG ĐIỀU PHỐI ROBOT CÀO CỎ", [
        "• Phân đoạn thị giác lớp cỏ TMR: Camera AI quét mặt cắt máng ăn, tự động tính toán thể tích cỏ còn lại tại từng ô chuồng.",
        "• Phân loại trạng thái máng ăn: (1) Cỏ dồi dào bình thường; (2) Cần cào cỏ vào gần tầm với của bò (Pushing); (3) Cần bổ sung rải thêm thức ăn (Distribution).",
        "• Tự động điều phối Robot cào cỏ: Gửi lệnh kích hoạt robot cào cỏ tự hành ngay khi cỏ bị bò đẩy ra xa, kích thích bò ăn thêm 5-8% và giảm ôi thiu lãng phí."
    ], C_ACCENT_GOLD, font_size=13)
    print("Slide 8 updated with Vietnamese trough & robot content!")

    # =========================================================================
    # SLIDE 9: COMPUTATION LOGIC 5 BƯỚC
    # Keep current 5 steps & stats, add Sumo logo & brand badge
    # =========================================================================
    s9 = prs.slides[8]
    for sh in s9.shapes:
        if sh.has_text_frame:
            for p in sh.text_frame.paragraphs:
                if "Computation Logic" in p.text:
                    p.text = "LOGIC XỬ LÝ & PIPELINE ĐA TẦNG THỜI GIAN THỰC"
                    p.font.bold = True
    print("Slide 9 verified & polished!")

    # =========================================================================
    # SLIDE 10: CHẨN ĐOÁN QUÈ CHÂN (Lameness Sprecher Score)
    # Add detailed descriptions for images image14 & image15
    # =========================================================================
    s10 = prs.slides[9]
    for sh in list(s10.shapes):
        if sh.has_text_frame:
            remove_shape(sh)

    add_header(s10, "CHẨN ĐOÁN LÂM SÀNG TẬT QUÈ (LAMENESS) & ĐỘ CONG SỐNG LƯNG",
               category="CHẨN ĐOÁN BỆNH LÝ BÒ SỮA",
               subtitle="Phát hiện tổn thương móng và bệnh lý vận động sớm 7-14 ngày theo thang điểm chuẩn Sprecher Hoa Kỳ / AHDB")

    add_card(s10, 1.0, 7.8, 8.8, 2.8, "HÌNH TRÁI: ĐIỂM 2 - KHẬP KHIỄNG NHẸ (CẢNH BÁO SỚM)", [
        "• Góc sống lưng: Lưng hơi cong nhẹ khi bước đi (173.0°).",
        "• Nhận diện: Chân sau phải (RH) có độ lệch 95%, điểm dáng đi 70 pts.",
        "• Sản lượng sữa hiện tại: 32.5 L/ngày. Bầu vú khỏe mạnh.",
        "• Hành động: Đưa vào danh sách kiểm tra móng sớm, ngăn chặn nguy cơ tụt sữa."
    ], C_ACCENT_GOLD, font_size=12.5)

    add_card(s10, 10.2, 7.8, 8.8, 2.8, "HÌNH PHẢI: ĐIỂM 3 - QUÈ RÕ RỆT / NẶNG (BÁO ĐỘNG ĐỎ)", [
        "• Góc sống lưng: Sống lưng gù cong rõ rệt cả khi đứng và bước (<145°).",
        "• Nhận diện: Chân sau đi tập tễnh nặng, điểm dáng đi tụt xuống 25 pts.",
        "• Thiệt hại kinh tế: Sản lượng sữa tụt còn 24.1 L/ngày (mất > 8.4 Lít/ngày!).",
        "• Can thiệp khẩn cấp: Lùa vào khu thú y cắt gọt móng và điều trị kháng viêm ngay."
    ], C_ALERT, font_size=12.5)
    print("Slide 10 updated with clinical lameness details!")

    # =========================================================================
    # SLIDE 11: HUẤN LUYỆN KHUNG XƯƠNG & GIÁM SÁT TOÀN CẢNH
    # Add captions to image16 (dataset) and image17 (overhead camera)
    # =========================================================================
    s11 = prs.slides[10]
    for sh in list(s11.shapes):
        if sh.has_text_frame:
            remove_shape(sh)

    add_header(s11, "HUẤN LUYỆN MÔ HÌNH TƯ THẾ & GIÁM SÁT TOÀN CẢNH CHUỒNG",
               category="HUẤN LUYỆN & THỰC NGHIỆM AI",
               subtitle="Tập dữ liệu gán nhãn giải phẫu 16 khớp độc quyền và mô hình bám vết góc quay camera từ trên cao")

    add_card(s11, 1.0, 8.8, 8.8, 1.9, "TẬP DỮ LIỆU KHUNG XƯƠNG (STAGE 3 POSE)", [
        "• 4.266 Ảnh gán nhãn 16 điểm mốc laser trên cơ thể bò.",
        "• Bao phủ các góc nghiêng, tư thế đứng/nằm phức tạp và điều kiện thiếu sáng."
    ], C_ACCENT_BLUE, font_size=12)

    add_card(s11, 10.2, 8.8, 8.8, 1.9, "CAMERA GÓC NHÌN TOÀN CẢNH TRÊN CAO (OVERHEAD)", [
        "• Độ phân giải siêu cao 1944×2592, giám sát đồng thời 9-15 cá thể nằm/đứng.",
        "• Bám vết liên tục, phân loại hành vi nhai lại và thời gian nghỉ ngơi 24/7."
    ], C_ACCENT_CYAN, font_size=12)
    print("Slide 11 updated with Pose training & overhead captions!")

    # =========================================================================
    # SLIDE 12: VIDEO PHÂN TÍCH HÀNH VI ST-GCN (Walk & Eat)
    # Add title & technical captions
    # =========================================================================
    s12 = prs.slides[11]
    add_header(s12, "PHÂN TÍCH HÀNH VI SINH HỌC BẰNG GRAPH CONVOLUTIONAL NETWORK (ST-GCN)",
               category="PHÂN TÍCH HÀNH VI AI",
               subtitle="Mô hình ST-GCN phân tích chuỗi cử động 16 khớp xương để nhận diện chính xác hành vi Đi lại (Walk) và Ăn (Eat)")

    add_card(s12, 1.0, 7.8, 8.8, 2.6, "FEED 1: NHẬN DIỆN HÀNH VI DI CHUYỂN (WALK)", [
        "• Phân tích chuỗi cử động của 4 khớp chân và nhịp gật đầu.",
        "• Tính toán vận tốc bước đi và độ đối xứng sải bước để chấm điểm dáng đi liên tục."
    ], C_ACCENT_CYAN, font_size=12.5)

    add_card(s12, 10.2, 7.8, 8.8, 2.6, "FEED 2: NHẬN DIỆN HÀNH VI ĂN TẠI MÁNG (EAT)", [
        "• Nhận diện góc cúi đầu và cử động đầu tại máng cỏ TMR.",
        "• Tự động tích lũy tổng thời gian ăn và thời gian nhai lại của từng con trong 24h."
    ], C_ACCENT_GOLD, font_size=12.5)
    print("Slide 12 updated with ST-GCN behavior analysis captions!")

    # =========================================================================
    # SLIDE 13: CONFUSION MATRIX
    # Add technical explanations
    # =========================================================================
    s13 = prs.slides[12]
    for sh in list(s13.shapes):
        if sh.has_text_frame:
            t = " ".join(p.text for p in sh.text_frame.paragraphs)
            if "Scenario" in t or "05" in t:
                remove_shape(sh)

    add_header(s13, "KẾT QUẢ THỰC NGHIỆM: MA TRẬN NHẦM LẪN (CONFUSION MATRIX) MÔ HÌNH DETECTION",
               category="KẾT QUẢ THỰC NGHIỆM THUẬT TOÁN",
               subtitle="Đánh giá định lượng khả năng nhận diện lớp cá thể 'cow' trên tập dữ liệu kiểm thử thực tế")

    add_card(s13, 1.0, 8.2, 18.0, 2.4, "PHÂN TÍCH ĐỊNH LƯỢNG KẾT QUẢ MA TRẬN NHẦM LẪN", [
        "• Nhận diện chuẩn xác: 20.717 cá thể bò được phát hiện chính xác tuyệt đối trên tập test thực địa phức tạp.",
        "• Tỷ lệ Recall đạt 79% trên tập siêu thử thách (nhiều góc khuất chấn song sắt, mật độ đàn dày đặc và điều kiện thiếu sáng ban đêm).",
        "• Tỷ lệ báo nhầm nền (False Positive) cực thấp: Đảm bảo hệ thống không gây phiền toái báo động giả cho nhân viên trang trại."
    ], C_ACCENT_BLUE, font_size=13)
    print("Slide 13 updated with Confusion Matrix analysis!")

    # =========================================================================
    # SLIDE 14: MODEL PERFORMANCE CURVES
    # Add technical metric breakdown
    # =========================================================================
    s14 = prs.slides[13]
    for sh in list(s14.shapes):
        if sh.has_text_frame:
            t = " ".join(p.text for p in sh.text_frame.paragraphs)
            if "Model Summary" in t:
                remove_shape(sh)

    add_header(s14, "KẾT QUẢ THỰC NGHIỆM: CÁC ĐƯỜNG CONG ĐÁNH GIÁ HIỆU NĂNG (EVALUATION CURVES)",
               category="KẾT QUẢ THỰC NGHIỆM THUẬT TOÁN",
               subtitle="Kiểm định mAP, F1-Score, Precision và Recall chứng minh độ ổn định công nghiệp của mô hình")

    add_card(s14, 1.0, 8.6, 18.0, 2.0, "CÁC CHỈ SỐ KỸ THUẬT CHÍNH", [
        "• Precision-Recall Curve: mAP@0.5 đạt 0.768 trên toàn bộ tập dữ liệu thực địa đa kịch bản.",
        "• F1-Confidence Curve: F1-Score đạt đỉnh 0.72 tại ngưỡng Confidence tối ưu 0.384.",
        "• Precision Curve: Đạt độ chính xác tuyệt đối 1.00 tại ngưỡng Confidence 0.978."
    ], C_ACCENT_CYAN, font_size=12.5)
    print("Slide 14 updated with evaluation curves analysis!")

    # =========================================================================
    # SLIDE 15: THỰC NGHIỆM ƯỚC LƯỢNG THỂ TÍCH TMR 3D
    # Wipe duplicate English overlays, reformat cleanly
    # =========================================================================
    s15 = prs.slides[14]
    for sh in list(s15.shapes):
        if sh.has_text_frame:
            remove_shape(sh)

    add_header(s15, "KẾT QUẢ THỰC NGHIỆM: THUẬT TOÁN ƯỚC LƯỢNG KHỐI LƯỢNG THỨC ĂN TMR 3D",
               category="ĐO ĐẠC MÁNG CỎ QUANG HỌC",
               subtitle="Kiểm định thuật toán trên nền tảng Windows / Jetson V6 qua các kịch bản khoảng cách 1m, 1.5m, 2m")

    add_stat_card(s15, 1.0, 2.4, 5.8, 2.4, "85.44 kg/m³", "TỶ TRỌNG ĐO (1.5M - 2M)", "Sai số thực nghiệm < 3.2% so với cân thực tế", C_ACCENT_CYAN)
    add_stat_card(s15, 1.0, 5.1, 5.8, 2.4, "32.45 kg", "KHỐI LƯỢNG THỰC TẾ", "Mẫu đo chuẩn tại khoảng cách 1.5m - 2m", C_ACCENT_GOLD)
    add_stat_card(s15, 1.0, 7.8, 5.8, 2.4, "31.32 kg/m³", "TỶ TRỌNG ĐO (1.0M)", "Khối lượng thực tế: 11.1 kg", C_ACCENT_BLUE)
    print("Slide 15 updated with 3D Feed Weight Estimation metrics!")

    # =========================================================================
    # SLIDE 16: THIẾT BỊ GHI HÌNH THỰC ĐỊA & XE CÀO CỎ ROBOT
    # Translate to Vietnamese
    # =========================================================================
    s16 = prs.slides[15]
    for sh in list(s16.shapes):
        if sh.has_text_frame:
            t = " ".join(p.text for p in sh.text_frame.paragraphs)
            if "Recording Equipment" in t or "Equipment Setup" in t or "02" in t:
                remove_shape(sh)

    add_header(s16, "THIẾT BỊ GHI HÌNH THỰC ĐỊA & QUY TRÌNH ĐO MÁNG CỎ TỰ HÀNH",
               category="HẠ TẦNG THIẾT BỊ THỰC ĐỊA",
               subtitle="Hệ thống xe quét quang học RGB-D di động phục vụ đo đạc lòng máng tự động")

    add_card(s16, 12.0, 2.4, 7.2, 4.0, "CẤU HÌNH THIẾT BỊ THỰC ĐỊA", [
        "• Khung gầm di động tự hành: Di chuyển với tốc độ ổn định dọc theo hành lang máng cỏ.",
        "• Hộp điều khiển công nghiệp: Tích hợp máy tính biên Jetson, bộ định tuyến 4G công nghiệp và bộ cấp nguồn độc lập.",
        "• Camera độ sâu RGB-D: Giá đỡ nâng cao, hướng góc quay thẳng đứng từ trên xuống lòng máng.",
        "• Màn hình cảm ứng nhúng: Trực tiếp điều khiển thu thập dữ liệu, dừng khẩn cấp và tính toán offline tại chỗ."
    ], C_ACCENT_BLUE, font_size=12.5)

    add_card(s16, 12.0, 6.7, 7.2, 3.8, "QUY TRÌNH VẬN HÀNH THỰC TẾ", [
        "• Bước 1: Quét ghi nhận mặt phẳng tham chiếu đáy máng rỗng chuẩn.",
        "• Bước 2: Di chuyển dọc lòng máng ghi nhận chuỗi đám mây điểm độ sâu.",
        "• Bước 3: Lựa chọn thông số mặt cắt chiều cao và hệ số tỷ trọng TMR.",
        "• Bước 4: Thuật toán AI xuất kết quả thể tích (m³) và khối lượng (kg) thời gian thực."
    ], C_ACCENT_CYAN, font_size=12.5)
    print("Slide 16 updated with Vietnamese equipment setup!")

    # =========================================================================
    # SLIDE 17: BỘ ĐIỀU KHIỂN TRUNG TÂM (Dashboard Giám Sát 1.000+ Chuồng)
    # Rebuild empty slide 17 with rich dashboard visual
    # =========================================================================
    s17 = prs.slides[16]
    for sh in list(s17.shapes):
        remove_shape(sh)
    set_slide_background(s17)

    add_header(s17, "BỘ ĐIỀU KHIỂN TRUNG TÂM: DASHBOARD GIÁM SÁT 1.000+ CHUỒNG REAL-TIME",
               category="HỆ THỐNG ĐIỀU HÀNH TẬP TRUNG",
               subtitle="Giao diện Dashboard đen mờ công nghiệp phản ánh dữ liệu viễn thám toàn diện của Cụm Đại trang trại TH True Milk Nghĩa Đàn")

    if os.path.exists(DASHBOARD_IMG):
        s17.shapes.add_picture(DASHBOARD_IMG, Inches(1.0), Inches(2.2), width=Inches(11.2))

    add_card(s17, 12.6, 2.2, 6.4, 8.2, "TÍNH NĂNG ĐIỀU HÀNH CẤP CAO", [
        "1. QUẢN LÝ TẬP TRUNG TOÀN TRANG TRẠI:",
        "Hiển thị trực quan trạng thái của hơn 1.000 chuồng trại và 70.000 cá thể trên bản đồ GIS Nghĩa Đàn thời gian thực.",
        "",
        "2. MA TRẬN CAMERA TRỰC TIẾP:",
        "Xem luồng video AI kèm hộp nhận diện cá thể, khung xương khớp và tình trạng máng cỏ tức thời.",
        "",
        "3. BÁO CÁO CHỈ SỐ SỨC KHỎE TỔNG THỂ:",
        "• Herd Health Score: Đạt 94.2% đàn khỏe mạnh.",
        "• Biểu đồ mức độ vận động & cảnh báo stress nhiệt.",
        "• Xu hướng sản lượng sữa 7 ngày gần nhất.",
        "",
        "4. CẢNH BÁO TỨC THỜI (PUSH ALERTS):",
        "Tự động gửi cảnh báo đỏ về điện thoại Quản đốc và Bác sĩ thú y khi phát hiện bò què (Score 3) hoặc ô chuồng cạn cỏ."
    ], C_ACCENT_CYAN, font_size=12)
    print("Slide 17 rebuilt with Central Dashboard!")

    # =========================================================================
    # SLIDE 18 (NEW): DỮ LIỆU HUẤN LUYỆN ĐỘC QUYỀN & TIÊU CHUẨN ZERO DATA LEAKAGE
    # =========================================================================
    s18 = prs.slides.add_slide(blank_layout)
    set_slide_background(s18)
    add_header(s18, "DỮ LIỆU HUẤN LUYỆN ĐỘC QUYỀN & TIÊU CHUẨN KHẮT KHE",
               category="NĂNG LỰC DỮ LIỆU ĐÃ LÀM ĐƯỢC",
               subtitle="Bộ dữ liệu thực tế khổng lồ được chuẩn hóa và kiểm tra loại bỏ hoàn toàn hiện tượng rò rỉ dữ liệu")

    add_stat_card(s18, 1.0, 2.3, 4.2, 2.5, "22.258", "HÌNH ẢNH ACTIVE", "Ảnh phân giải cao thẩm định gắt gao", C_ACCENT_BLUE)
    add_stat_card(s18, 5.5, 2.3, 4.2, 2.5, "213.842", "BOUNDING BOX NHÃN BÒ", "Chuẩn hóa tọa độ một lớp 'cow'", C_ACCENT_CYAN)
    add_stat_card(s18, 10.0, 2.3, 4.2, 2.5, "947", "VIDEO THỰC TẾ GỐC", "Bao phủ mọi điều kiện thực địa Nghệ An", C_ACCENT_GOLD)
    add_stat_card(s18, 14.5, 2.3, 4.5, 2.5, "3 SCHEMA", "GIẢI PHẪU POSE RIÊNG", "cow16 (4.266 ảnh), cow17, cow20", C_SUCCESS)

    add_card(s18, 1.0, 5.2, 8.7, 4.8, "QUY TRÌNH CHỌN LỌC DỮ LIỆU NGHIÊM NGẶT", [
        "• Lấy mẫu toàn dải thời gian: Lấy mẫu trên toàn bộ timeline của 897 video đủ điều kiện, không chỉ cắt phần đầu video.",
        "• Loại bỏ hoàn toàn di sản lỗi: Xóa bỏ toàn bộ dữ liệu legacy V5 sai schema hoặc có nguy cơ tái sử dụng nhầm.",
        "• Kiểm định nhãn tự động: Tự động kiểm tra tính hợp lệ của nhãn, phát hiện nhãn rỗng hoặc tọa độ vượt khung hình.",
        "• Nguồn chuẩn duy nhất: Định nghĩa tập trung trong training_sources.yaml, bảo đảm tính tái lập hoàn toàn."
    ], C_CARD_BORDER, font_size=13)

    add_card(s18, 10.0, 5.2, 9.0, 4.8, "NGUYÊN TẮC ZERO DATA LEAKAGE (KHÔNG RÒ RỈ DỮ LIỆU)", [
        "• Phân chia theo thực thể video: Tách biệt triệt để train, val và test theo từng video gốc — không bao giờ chia ngẫu nhiên các khung hình cùng video vào hai tập khác nhau.",
        "• Ngăn chặn hiện tượng học vẹt: Mô hình bắt buộc phải học đặc trưng tổng quát của con bò thay vì ghi nhớ bối cảnh nền chuồng.",
        "• Bảo đảm độ tin cậy thực tế: Khi triển khai trên chuồng mới tại Nghĩa Đàn, mô hình vẫn duy trì độ chính xác cao tương đương kết quả thử nghiệm trong phòng lab."
    ], C_ACCENT_GOLD, font_size=13)
    print("Slide 18 created: Exclusive Dataset & Zero Data Leakage!")

    # =========================================================================
    # SLIDE 19 (NEW): DANH MỤC 8 CHỨC NĂNG NHẬN DIỆN THỊ GIÁC CỐT LÕI
    # =========================================================================
    s19 = prs.slides.add_slide(blank_layout)
    set_slide_background(s19)
    add_header(s19, "DANH MỤC 8 CHỨC NĂNG NHẬN DIỆN THỊ GIÁC CỐT LÕI",
               category="DANH MỤC CHỨC NĂNG HIỆN HỮU",
               subtitle="Hệ sinh thái 8 mô hình AI bao quát trọn vẹn từ quản lý cá thể, giám sát hành vi đến kiểm soát máng ăn")

    modules = [
        ("1. NHẬN DIỆN BÒ (YOLO)", "Phát hiện vị trí mọi cá thể bò trong chuồng với độ tin cậy >95%."),
        ("2. ĐỌC THẺ TAI (OCR)", "Tự động zoom nhận diện và đọc mã số thẻ tai màu vàng trên tai bò."),
        ("3. KHUNG XƯƠNG (POSE)", "Bóc tách 16-20 điểm khớp sinh học: Sống lưng, 4 chân, cổ, đầu."),
        ("4. HÀNH VI SINH HỌC", "Phân loại 4 trạng thái cốt lõi: Đứng ăn, Uống nước, Nằm nhai lại, Đứng."),
        ("5. CHẨN ĐOÁN QUÈ CHÂN", "Đo độ gù sống lưng và lệch sải chân để phát hiện què sớm theo chuẩn Sprecher."),
        ("6. ĐỊNH VỊ LÒNG MÁNG ĂN", "Xác định chính xác biên dạng hình học máng cỏ từ camera góc nghiêng/trên cao."),
        ("7. PHÂN ĐOẠN LỚP CỎ TMR", "Phân đoạn diện tích cỏ thực tế, tính toán độ phủ và ước lượng thể tích cỏ."),
        ("8. CẢNH BÁO CẠN CỎ", "Tự động phát hiện vị trí hết cỏ để kích hoạt robot cào cỏ hoặc xe rải thức ăn.")
    ]

    for idx, (mtitle, mdesc) in enumerate(modules):
        col = idx % 4
        row = idx // 4
        left = 1.0 + col * 4.55
        top = 2.4 + row * 3.8
        add_card(s19, left, top, 4.35, 3.4, mtitle, [mdesc], C_ACCENT_CYAN if idx < 4 else C_ACCENT_BLUE, font_size=12.5, title_size=14.5)
    print("Slide 19 created: 8 Core Recognition Modules!")

    # =========================================================================
    # SLIDE 20 (NEW): HỆ THỐNG ĐA NHIỆM 4-TRONG-1 TRÊN EDGE JETSON
    # =========================================================================
    s20 = prs.slides.add_slide(blank_layout)
    set_slide_background(s20)
    add_header(s20, "HỆ THỐNG ĐA NHIỆM 4-TRONG-1 TRÊN VI XỬ LÝ BIÊN JETSON",
               category="TÍCH HỢP HỆ THỐNG ĐỘC QUYỀN",
               subtitle="Đồng thời Bounding Box + Khung xương 16 khớp + ID Tracking + Chẩn đoán sức khỏe ở tốc độ 45.0 FPS")

    if os.path.exists(POSTER_4IN1):
        s20.shapes.add_picture(POSTER_4IN1, Inches(1.0), Inches(2.3), width=Inches(7.2))

    add_card(s20, 8.6, 2.3, 10.4, 7.8, "NĂNG LỰC XỬ LÝ ĐỒNG BỘ 4-TRONG-1 (ALL-IN-ONE PIPELINE)", [
        "• XỬ LÝ ĐỒNG THỜI 4 LUỒNG AI TRÊN MỘT KHUNG HÌNH:",
        "Hệ thống không chạy tuần tự từng mô hình mà tích hợp hợp nhất trên bộ nhớ GPU của Nvidia Jetson Orin.",
        "",
        "• TỐC ĐỘ THỰC TẾ ĐẠT ĐỈNH 45.0 FPS:",
        "Vượt xa chuẩn công nghiệp 30 FPS, hoàn toàn loại bỏ hiện tượng giật lag khung hình khi theo dõi đàn bò đông đúc.",
        "",
        "• CHẨN ĐOÁN SỨC KHỎE TỨC THỜI CHO TỪNG CÁ THỂ:",
        "Phân loại trực tiếp tình trạng từng cá thể ngay trong luồng video: Bò khỏe mạnh (98 pts) / Bò khập khiễng cần theo dõi (84 pts).",
        "",
        "• TIẾT KIỆM TỐI ĐA CHI PHÍ PHẦN CỨNG:",
        "Một thiết bị Jetson Orin duy nhất có thể đảm nhiệm cùng lúc nhiều góc camera chuồng mà không cần đầu tư máy chủ cồng kềnh."
    ], C_SUCCESS, font_size=13, title_size=15)
    print("Slide 20 created: 4-in-1 Multi-Task Pipeline!")

    # =========================================================================
    # SLIDE 21 (NEW): LỘ TRÌNH PHÁT TRIỂN 1 & 2 (Động dục & Camera nhiệt Viêm vú)
    # =========================================================================
    s21 = prs.slides.add_slide(blank_layout)
    set_slide_background(s21)
    add_header(s21, "[LỘ TRÌNH TIẾP THEO] NHẬN DIỆN BÒ ĐỘNG DỤC & CAMERA NHIỆT VIÊM VÚ",
               category="LỘ TRÌNH NÂNG CẤP CHIẾN LƯỢC",
               subtitle="Hai bài toán kinh tế then chốt giúp tối ưu hóa chu kỳ sinh sản và bảo vệ chất lượng dòng sữa tươi sạch")

    add_card(s21, 1.0, 2.3, 8.8, 7.8, "TÍNH NĂNG MỞ RỘNG 1: NHẬN DIỆN BÒ ĐỘNG DỤC (ESTRUS)", [
        "• Thách thức thực tế: Bỏ lỡ một chu kỳ rụng trứng làm lãng phí 21 ngày nuôi không sinh sản, thiệt hại hàng chục triệu đồng/con trên đàn 70.000 con.",
        "• Cơ chế nhận diện bằng AI Thị giác:",
        "  - Nhận diện hành vi nhảy chồm lên con khác (Mounting Behavior).",
        "  - Nhận diện hành vi đứng yên cho con khác nhảy (Standing Heat - Dấu hiệu vàng khẳng định động dục).",
        "  - Theo dõi tần suất di chuyển bồn chồn gia tăng đột biến trong đêm.",
        "• Giá trị mang lại:",
        "  - Xác định chính xác khung 'giờ vàng' để phối giống.",
        "  - Nâng tỷ lệ thụ thai thành công thêm 10% - 15%.",
        "  - Rút ngắn khoảng cách giữa 2 lứa đẻ (Calving Interval)."
    ], C_ACCENT_GOLD, font_size=13, title_size=16)

    add_card(s21, 10.2, 2.3, 8.8, 7.8, "TÍNH NĂNG MỞ RỘNG 2: CAMERA NHIỆT PHÁT HIỆN VIÊM VÚ", [
        "• Thách thức thực tế: Viêm vú tiềm ẩn (Subclinical Mastitis) không biểu hiện ra ngoài nhưng làm giảm 20% sản lượng sữa và tăng tế bào soma (SCC).",
        "• Cơ chế kiểm soát bằng Cảm biến Nhiệt Radiometric FLIR:",
        "  - Lắp đặt camera ảnh nhiệt độ phân giải cao tại cổng vào khu vắt sữa tự động.",
        "  - AI tự động khoanh vùng và đo thân nhiệt 4 bầu vú độc lập.",
        "  - Phát hiện vùng vú viêm tăng nhiệt độ cục bộ (+1.5°C đến +2.5°C) trước khi sữa bị biến tính vón cục từ 48 - 72 giờ.",
        "• Giá trị mang lại:",
        "  - Điều trị sớm bằng thảo dược/kháng sinh nhẹ, giảm 70% chi phí thuốc.",
        "  - Ngăn ngừa nguy cơ lây nhiễm chéo trong toàn đàn.",
        "  - Bảo vệ tuyệt đối tiêu chuẩn chất lượng sữa tươi sạch TH True Milk."
    ], C_ALERT, font_size=13, title_size=16)
    print("Slide 21 created: Roadmap 1 & 2 (Estrus & Mastitis)!")

    # =========================================================================
    # SLIDE 22 (NEW): LỘ TRÌNH PHÁT TRIỂN 3, 4 & 5 (Dự báo sữa, Phân bò & AfiFarm ERP)
    # =========================================================================
    s22 = prs.slides.add_slide(blank_layout)
    set_slide_background(s22)
    add_header(s22, "[LỘ TRÌNH TIẾP THEO] DỰ BÁO SỮA AI, CHẤM ĐIỂM PHÂN & KẾT NỐI ERP AFIFARM",
               category="LỘ TRÌNH NÂNG CẤP CHIẾN LƯỢC",
               subtitle="Khép kín chu trình dữ liệu từ máng cỏ, tiêu hóa, năng suất sữa đến hệ thống quản trị doanh nghiệp TH True Milk")

    add_card(s22, 1.0, 2.3, 5.8, 7.8, "3. DỰ BÁO SẢN LƯỢNG SỮA AI", [
        "• Mô hình học máy đa biến:",
        "Kết hợp thời gian nhai lại + lượng cỏ TMR ăn vào + chỉ số dáng đi + nhiệt ẩm chuồng.",
        "• Dự báo trước sản lượng sữa ca vắt kế tiếp cho từng cá thể với độ chính xác >95%.",
        "• Phát hiện sớm bò có nguy cơ tụt sữa trước 48 giờ để bác sĩ can thiệp dinh dưỡng kịp thời."
    ], C_ACCENT_BLUE, font_size=12.5, title_size=15)

    add_card(s22, 7.1, 2.3, 5.8, 7.8, "4. CHẤM ĐIỂM PHÂN BÒ TỰ ĐỘNG", [
        "• Camera AI giám sát lối đi:",
        "Phân loại cấu trúc và độ sệt của phân theo thang chuẩn 1 - 5 (Manure Scoring).",
        "• Đánh giá hiệu quả tiêu hóa thức ăn TMR của từng lô chuồng.",
        "• Cảnh báo sớm tình trạng toan dạ cỏ (Acidosis) hoặc dư thừa đạm để chuyên gia dinh dưỡng điều chỉnh công thức trộn TMR."
    ], C_ACCENT_GOLD, font_size=12.5, title_size=15)

    add_card(s22, 13.2, 2.3, 5.8, 7.8, "5. TÍCH HỢP HAI CHIỀU AFIFARM / SAP", [
        "• Kết nối API an toàn hai chiều với phần mềm quản lý đàn AfiFarm và SAP của TH.",
        "• Tự động đồng bộ lịch sử bệnh tật, số thẻ tai và năng suất sữa.",
        "• Điều khiển cổng lùa tự động (Sorting Gate): Tự động tách bò bệnh hoặc bò động dục vào khu thú y riêng biệt ngay sau ca vắt sữa mà không cần người lùa thủ công."
    ], C_SUCCESS, font_size=12.5, title_size=15)
    print("Slide 22 created: Roadmap 3, 4 & 5 (Milk Yield, Manure, AfiFarm)!")

    # =========================================================================
    # SLIDE 23 (NEW): HIỆU QUẢ KINH TẾ (ROI) & LỘ TRÌNH TRIỂN KHAI 3 GIAI ĐOẠN
    # =========================================================================
    s23 = prs.slides.add_slide(blank_layout)
    set_slide_background(s23)
    add_header(s23, "HIỆU QUẢ KINH TẾ (ROI > 18 TỶ/NĂM) & KẾ HOẠCH TRIỂN KHAI 3 GIAI ĐOẠN",
               category="HIỆU QUẢ ĐẦU TƯ TÀI CHÍNH",
               subtitle="Tính toán lợi ích tài chính định lượng và cam kết lộ trình thực thi vững chắc đồng hành cùng TH True Milk")

    add_card(s23, 1.0, 2.3, 8.8, 7.8, "HIỆU QUẢ TÀI CHÍNH ĐỊNH LƯỢNG CHO TH TRUE MILK", [
        "1. TIẾT KIỆM CHI PHÍ THỨC ĂN (TMR):",
        "• Thức ăn chiếm 65-70% chi phí vận hành trang trại.",
        "• AI giúp giảm 3% - 5% hao hụt và ôi thiu nhờ phân bổ chính xác và điều phối robot cào cỏ đúng lúc.",
        "• Ước tính tiết kiệm: > 18 TỶ ĐỒNG/NĂM trên quy mô đàn 70.000 con bò của TH.",
        "",
        "2. BẢO VỆ NĂNG SUẤT SỮA:",
        "• Phát hiện sớm tật què chân và stress nhiệt giúp bảo toàn trung bình 1.5 - 2 lít sữa/con/ngày trong giai đoạn cao điểm.",
        "",
        "3. GIẢM CHI PHÍ NHÂN CÔNG & THUỐC THÚ Y:",
        "• Tự động hóa giám sát thay thế hàng chục ca tuần tra thủ công mỗi ngày.",
        "• Can thiệp bệnh từ sớm giúp giảm 80% chi phí điều trị móng sâu và viêm vú nặng.",
        "",
        "4. THỜI GIAN HOÀN VỐN (ROI):",
        "• Dự kiến hoàn vốn toàn bộ chi phí đầu tư công nghệ chỉ trong vòng 8 - 11 tháng."
    ], C_SUCCESS, font_size=12.5, title_size=15.5)

    roadmap = [
        ("GIAI ĐOẠN 1: THỬ NGHIỆM TIÊU BIỂU (PILOT 2 THÁNG)",
         "• Triển khai thí điểm tại 50 ô chuồng tiêu biểu tại Nghĩa Đàn.\n• Kiểm chứng độ chính xác nhận diện bò, đọc thẻ tai, què chân và giám sát máng cỏ thực tế."),
        ("GIAI ĐOẠN 2: MỞ RỘNG KHU VỰC (THÁNG 3 - 6)",
         "• Mở rộng lên 300 ô chuồng trại.\n• Kết nối hệ thống điều khiển tự động AI Sprinkler làm mát và robot cào cỏ tự hành."),
        ("GIAI ĐOẠN 3: PHỦ SÓNG TOÀN TRANG TRẠI (THÁNG 7 - 12)",
         "• Phủ sóng toàn bộ 1.000+ ô chuồng tại Cụm Đại trang trại Nghĩa Đàn.\n• Tích hợp sâu hai chiều vào hệ thống ERP AfiFarm và SAP của Tập đoàn TH True Milk.")
    ]

    for idx, (rtitle, rdesc) in enumerate(roadmap):
        top_y = 2.3 + idx * 2.65
        add_card(s23, 10.2, top_y, 8.8, 2.5, rtitle, [rdesc], C_ACCENT_BLUE if idx < 2 else C_SUCCESS, font_size=12, title_size=14)
    print("Slide 23 created: Financial ROI & 3-Phase Roadmap!")

    # =========================================================================
    # SLIDE 24 (NEW): KẾT LUẬN & ĐỀ XUẤT KHỞI ĐỘNG DỰ ÁN THÍ ĐIỂM
    # =========================================================================
    s24 = prs.slides.add_slide(blank_layout)
    set_slide_background(s24)

    if os.path.exists(LOGO_SUMO):
        s24.shapes.add_picture(LOGO_SUMO, Inches(1.0), Inches(1.5), width=Inches(3.8))

    tb24 = s24.shapes.add_textbox(Inches(1.0), Inches(3.2), Inches(18.0), Inches(3.0))
    p24 = tb24.text_frame.paragraphs[0]
    p24.text = "KIẾN TẠO TƯƠNG LAI NÔNG NGHIỆP THÔNG MINH\nCÙNG TẬP ĐOÀN TH TRUE MILK"
    p24.font.name = "Segoe UI"
    p24.font.size = Pt(36)
    p24.font.bold = True
    p24.font.color.rgb = C_TEXT_WHITE

    p24_sub = tb24.text_frame.add_paragraph()
    p24_sub.text = "Sumo AI & Robotics Team cam kết sẵn sàng 100% nguồn lực công nghệ, thiết bị và nhân sự để khởi động ngay Gói Pilot 50 chuồng tại Nghĩa Đàn trong Quý này."
    p24_sub.font.name = "Segoe UI"
    p24_sub.font.size = Pt(18)
    p24_sub.font.color.rgb = C_ACCENT_CYAN
    p24_sub.space_before = Pt(16)

    add_card(s24, 1.0, 6.5, 18.0, 3.2, "THÔNG TIN LIÊN HỆ & BỘ PHẬN ĐIỀU HÀNH DỰ ÁN", [
        "• Đơn vị phát triển: CÔNG TY TNHH SUMO SOLUTIONS VIỆT NAM (SUMO LAB).",
        "• Dự án: Cow Monitoring & Intelligent Feed Management Platform.",
        "• Năng lực cam kết: Làm chủ hoàn toàn công nghệ lõi, triển khai nhanh chóng, bảo hành và hỗ trợ kỹ thuật trực tiếp tại trang trại 24/7.",
        "• Hệ thống đi kèm: Tích hợp đầy đủ Web App Scrollytelling trực quan, kho video demo thực địa và tài liệu đặc tả kỹ thuật chi tiết.",
        "• Trân trọng cảm ơn Ban Lãnh Đạo Tập đoàn TH True Milk đã quan tâm và đồng hành!"
    ], C_CARD_BORDER, font_size=13.5, title_size=16)
    print("Slide 24 created: Conclusion & Pilot Package Offer!")

    # =========================================================================
    # SAVE MASTER PRESENTATION
    # =========================================================================
    prs.save(PPTX_PATH)
    print(f"\nSUCCESS! Master presentation successfully saved to:\n{PPTX_PATH}")
    print(f"Total slides in deck: {len(prs.slides)}")

if __name__ == "__main__":
    main()
