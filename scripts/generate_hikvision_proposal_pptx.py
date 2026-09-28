import os
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE

def build_presentation():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]

    # Theme Colors
    C_NAVY_DARK = RGBColor(15, 23, 42)      # Slate 900
    C_NAVY_CARD = RGBColor(30, 41, 59)      # Slate 800
    C_SLATE_BG = RGBColor(248, 250, 252)    # Slate 50
    C_WHITE = RGBColor(255, 255, 255)
    C_BORDER = RGBColor(226, 232, 240)      # Slate 200
    C_TEXT_DARK = RGBColor(15, 23, 42)
    C_TEXT_MUTED = RGBColor(100, 116, 139)
    C_CYAN = RGBColor(6, 182, 212)
    C_BLUE = RGBColor(14, 116, 144)
    C_GREEN = RGBColor(16, 185, 129)
    C_ORANGE = RGBColor(249, 115, 22)
    C_RED = RGBColor(239, 68, 68)
    C_LINK = RGBColor(2, 132, 199)

    def set_bg(slide, color):
        bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(7.5))
        bg.fill.solid()
        bg.fill.fore_color.rgb = color
        bg.line.color.rgb = color

    def add_header(slide, title, category="ĐỀ XUẤT ĐẦU TƯ BỘ KIT CAMERA HIKVISION • TH TRUE MILK"):
        box = slide.shapes.add_textbox(Inches(0.8), Inches(0.4), Inches(11.7), Inches(0.9))
        tf = box.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        p_cat = tf.paragraphs[0]
        p_cat.text = category.upper()
        p_cat.font.size = Pt(10)
        p_cat.font.bold = True
        p_cat.font.color.rgb = C_BLUE

        p_t = tf.add_paragraph()
        p_t.text = title
        p_t.font.size = Pt(22)
        p_t.font.bold = True
        p_t.font.color.rgb = C_TEXT_DARK

    # ==========================================
    # SLIDE 1: COVER SLIDE
    # ==========================================
    s1 = prs.slides.add_slide(blank_layout)
    set_bg(s1, C_NAVY_DARK)

    badge = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.0), Inches(1.0), Inches(5.0), Inches(0.45))
    badge.fill.solid()
    badge.fill.fore_color.rgb = C_NAVY_CARD
    badge.line.color.rgb = C_CYAN
    p_b = badge.text_frame.paragraphs[0]
    p_b.text = "AI SMART DAIRY • MULTI-SPECTRUM & THERMAL KIT 2026"
    p_b.alignment = PP_ALIGN.CENTER
    p_b.font.size = Pt(11)
    p_b.font.bold = True
    p_b.font.color.rgb = C_CYAN

    t_box = s1.shapes.add_textbox(Inches(1.0), Inches(1.7), Inches(11.3), Inches(2.6))
    tf = t_box.text_frame
    tf.word_wrap = True
    p1 = tf.paragraphs[0]
    p1.text = "KẾ HOẠCH ĐỀ XUẤT ĐẦU TƯ BỘ KIT CAMERA HIKVISION"
    p1.font.size = Pt(32)
    p1.font.bold = True
    p1.font.color.rgb = C_WHITE

    p2 = tf.add_paragraph()
    p2.text = "THU THẬP DỮ LIỆU AI: QUANG HỌC + NHẬN DIỆN ẢNH NHIỆT (THERMAL)"
    p2.font.size = Pt(28)
    p2.font.bold = True
    p2.font.color.rgb = C_GREEN

    p3 = tf.add_paragraph()
    p3.text = "Thiết bị di động • Camera Quang Học 4MP • Camera Nhiệt Soi Viêm Vú & Móng • Tối ưu chi phí"
    p3.font.size = Pt(15)
    p3.font.color.rgb = RGBColor(203, 213, 225)
    p3.space_before = Pt(10)

    summary_cards = [
        ("Bộ Kit Cơ Động", "Xách tay thực địa tới TH True Milk quay video train/test không cần đục đẽo dây nhợ."),
        ("Camera Đa Phổ", "Kết hợp Camera quang học F1.0 ColorVu, Zoom quang đọc thẻ tai và Camera Nhiệt chuyên dụng."),
        ("Đột Phá Bệnh Tật", "Ảnh nhiệt soi trước Viêm Vú tiềm ẩn (Mastitis) và Viêm móng (Lameness) trước 48-72h.")
    ]
    for i, (hd, sub) in enumerate(summary_cards):
        c = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.0 + i * 3.9), Inches(4.7), Inches(3.6), Inches(1.8))
        c.fill.solid()
        c.fill.fore_color.rgb = C_NAVY_CARD
        c.line.color.rgb = RGBColor(51, 65, 85)
        tf_c = c.text_frame
        tf_c.margin_left = tf_c.margin_top = Inches(0.2)
        p = tf_c.paragraphs[0]
        p.text = hd.upper()
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = C_CYAN
        p_s = tf_c.add_paragraph()
        p_s.text = sub
        p_s.font.size = Pt(11.5)
        p_s.font.color.rgb = RGBColor(226, 232, 240)
        p_s.space_before = Pt(8)

    # ==========================================
    # SLIDE 2: MỤC TIÊU & CẤU HÌNH BỘ KIT CƠ ĐỘNG
    # ==========================================
    s2 = prs.slides.add_slide(blank_layout)
    set_bg(s2, C_SLATE_BG)
    add_header(s2, "Chiến Lược Bộ Kit Cơ Động: Linh Hoạt, Tối Ưu Chi Phí & Đầy Đủ Dữ Liệu")

    cards_s2 = [
        ("1. Không Lắp Cố Định Tiền Trăm Triệu",
         "• Chuồng trại TH True Milk rộng 180m x 32m: Lắp cố định cần 16 cam, dây cáp kéo dài, chi phí 90 - 100 triệu VNĐ.\n"
         "• Rủi ro cao nếu chốt vị trí khi AI chưa thử nghiệm góc quay thực tế.\n"
         "• Bộ Kit cơ động chỉ tốn một phần nhỏ kinh phí, sếp duyệt ngay trong 1 nốt nhạc.",
         C_ORANGE),
        ("2. Bộ Kit Thực Địa Cần Những Gì?",
         "• 1 Cam ColorVu 4MP: Bao quát chuồng, nằm/đứng, stress nhiệt.\n"
         "• 1 Cam Motorized Zoom 4MP: Bắt thẻ tai OCR và khớp móng.\n"
         "• 1 Camera Nhiệt (Thermal): Quét điểm nóng viêm vú và viêm móng.\n"
         "• 1 Switch PoE Mini 4 cổng + Thẻ nhớ MicroSD 256GB + Tripod.",
         C_GREEN),
        ("3. Đáp Ứng Trọn Vẹn Codebase",
         "• src/live_stream: YOLO26 Detect + BoT-SORT Tracking.\n"
         "• src/health/kinematics.py: Góc sống lưng, khớp gối & tật chân.\n"
         "• src/live_stream/ocr_engine.py: Đọc mã số thẻ tai.\n"
         "• Model Mastitis & Heat Stress: Ảnh nhiệt soi bầu vú và thân nhiệt.",
         C_BLUE)
    ]
    for i, (title, desc, clr) in enumerate(cards_s2):
        c = s2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8 + i * 4.0), Inches(1.6), Inches(3.7), Inches(5.2))
        c.fill.solid()
        c.fill.fore_color.rgb = C_WHITE
        c.line.color.rgb = clr
        c.line.width = Pt(1.5)
        tf = c.text_frame
        tf.margin_left = tf.margin_top = Inches(0.25)
        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(14)
        p.font.bold = True
        p.font.color.rgb = clr
        p_d = tf.add_paragraph()
        p_d.text = desc
        p_d.font.size = Pt(11)
        p_d.font.color.rgb = C_TEXT_DARK
        p_d.space_before = Pt(14)

    # ==========================================
    # SLIDE 3: CAMERA COLORVU 4MP (ẢNH + LINK)
    # ==========================================
    s3 = prs.slides.add_slide(blank_layout)
    set_bg(s3, C_SLATE_BG)
    add_header(s3, "Thiết Bị 1: Hikvision DS-2CD2T47G2-LSU/SL (Quay Toàn Cảnh & Ban Đêm F1.0)")

    img_path = Path("docs/images/colorvu_bullet.jpg")
    if img_path.exists():
        s3.shapes.add_picture(str(img_path), Inches(0.8), Inches(1.6), Inches(4.2), Inches(4.2))

    btn1 = s3.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(6.0), Inches(4.2), Inches(0.6))
    btn1.fill.solid()
    btn1.fill.fore_color.rgb = RGBColor(238, 242, 255)
    btn1.line.color.rgb = C_LINK
    tf_b1 = btn1.text_frame
    p_b1 = tf_b1.paragraphs[0]
    p_b1.alignment = PP_ALIGN.CENTER
    r1 = p_b1.add_run()
    r1.text = "🔗 Xem chi tiết sản phẩm trên Hikvision.vn"
    r1.font.size = Pt(11)
    r1.font.bold = True
    r1.font.color.rgb = C_LINK
    r1.hyperlink.address = "https://hikvision.vn/?s=DS-2CD2T47G2"

    card_right = s3.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(5.3), Inches(1.6), Inches(7.2), Inches(5.0))
    card_right.fill.solid()
    card_right.fill.fore_color.rgb = C_WHITE
    card_right.line.color.rgb = C_BLUE
    tf_cr = card_right.text_frame
    tf_cr.margin_left = tf_cr.margin_top = Inches(0.3)

    p_t = tf_cr.paragraphs[0]
    p_t.text = "THÔNG SỐ KỸ THUẬT & ỨNG DỤNG THU THẬP DỮ LIỆU"
    p_t.font.bold = True
    p_t.font.size = Pt(13)
    p_t.font.color.rgb = C_BLUE

    p_body = tf_cr.add_paragraph()
    p_body.text = (
        "• Độ phân giải: 4 Megapixel (2688 × 1520 @ 25fps) cực nét.\n"
        "• Công nghệ ColorVu F1.0 siêu khẩu độ: Thu ánh sáng gấp 4 lần camera thường, cho hình ảnh CÓ MÀU ban đêm ngay cả khi tắt đèn chuồng.\n"
        "• Đèn trợ sáng ấm 60m: Không làm chói mắt hoặc hoảng loạn đàn bò.\n"
        "• Chuẩn chống nước/bụi IP67: Chịu xịt rửa áp lực cao và chống ăn mòn amoniac.\n"
        "• Khe cắm thẻ nhớ 256GB - 512GB: Tự động ghi hình độc lập.\n\n"
        "VAI TRÒ TRONG BỘ KIT CƠ ĐỘNG:\n"
        "1. Đặt trên chân Tripod cao 2.5m quay bao quát 1 ô chuồng 50 con bò TH.\n"
        "2. Thu thập dữ liệu hành vi: Đứng, nằm, nhai lại, uống nước, phát hiện bò nằm lì.\n"
        "3. Thu thập dữ liệu stress nhiệt: Quay vị trí tập trung dưới quạt làm mát.\n"
        "4. Giá dự án tham khảo: ~3.600.000 VNĐ."
    )
    p_body.font.size = Pt(11)
    p_body.font.color.rgb = C_TEXT_DARK
    p_body.space_before = Pt(8)

    # ==========================================
    # SLIDE 4: CAMERA ZOOM QUANG (ẢNH + LINK)
    # ==========================================
    s4 = prs.slides.add_slide(blank_layout)
    set_bg(s4, C_SLATE_BG)
    add_header(s4, "Thiết Bị 2: Hikvision DS-2CD2646G2-IZSU/SL (Zoom Quang Đọc Thẻ Tai & Móng)")

    img_path2 = Path("docs/images/varifocal_bullet.png")
    if img_path2.exists():
        s4.shapes.add_picture(str(img_path2), Inches(0.8), Inches(1.6), Inches(4.2), Inches(4.2))

    btn2 = s4.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(6.0), Inches(4.2), Inches(0.6))
    btn2.fill.solid()
    btn2.fill.fore_color.rgb = RGBColor(238, 242, 255)
    btn2.line.color.rgb = C_LINK
    tf_b2 = btn2.text_frame
    p_b2 = tf_b2.paragraphs[0]
    p_b2.alignment = PP_ALIGN.CENTER
    r2 = p_b2.add_run()
    r2.text = "🔗 Xem chi tiết sản phẩm trên Hikvision.vn"
    r2.font.size = Pt(11)
    r2.font.bold = True
    r2.font.color.rgb = C_LINK
    r2.hyperlink.address = "https://hikvision.vn/?s=DS-2CD2646G2"

    card_right2 = s4.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(5.3), Inches(1.6), Inches(7.2), Inches(5.0))
    card_right2.fill.solid()
    card_right2.fill.fore_color.rgb = C_WHITE
    card_right2.line.color.rgb = C_ORANGE
    tf_cr2 = card_right2.text_frame
    tf_cr2.margin_left = tf_cr2.margin_top = Inches(0.3)

    p_t2 = tf_cr2.paragraphs[0]
    p_t2.text = "ỐNG KÍNH THAY ĐỔI TIÊU CỰ 2.8 - 12MM (MOTORIZED ZOOM)"
    p_t2.font.bold = True
    p_t2.font.size = Pt(13)
    p_t2.font.color.rgb = C_ORANGE

    p_body2 = tf_cr2.add_paragraph()
    p_body2.text = (
        "• Độ phân giải: 4 Megapixel (2592 × 1944).\n"
        "• Zoom cơ học 2.8 - 12mm: Điều khiển phóng to/thu nhỏ tiêu cự từ xa qua phần mềm, tự động lấy nét (Auto-focus) siêu nhanh khi bò di chuyển.\n"
        "• WDR 120dB (Chống ngược sáng thực): Khắc phục triệt để hiện tượng chói lóa trên thẻ tai nhựa vàng dập chữ đen dưới ánh sáng chuồng.\n"
        "• Tầm xa hồng ngoại DarkFighter 60m.\n\n"
        "VAI TRÒ TRONG BỘ KIT CƠ ĐỘNG:\n"
        "1. Đặt ở cổng vắt sữa hoặc trạm khóa đầu (Headlocks): Zoom cận cảnh thẻ tai khi bò thò đầu ra ăn để thu thập hàng nghìn ảnh huấn luyện OCR.\n"
        "2. Đặt ngang sườn bò ở cự ly 3m: Zoom cận cảnh 4 móng chân và khớp gối khi bò bước đi phục vụ huấn luyện Pose 16 khớp & Lameness.\n"
        "3. Giá dự án tham khảo: ~6.800.000 VNĐ."
    )
    p_body2.font.size = Pt(11)
    p_body2.font.color.rgb = C_TEXT_DARK
    p_body2.space_before = Pt(8)

    # ==========================================
    # SLIDE 5: CAMERA NHIỆT (THERMAL VISION - ĐỘT PHÁ)
    # ==========================================
    s5 = prs.slides.add_slide(blank_layout)
    set_bg(s5, C_SLATE_BG)
    add_header(s5, "Thiết Bị 3: Camera Nhiệt (Thermal Vision) — Phát Hiện Sớm Viêm Vú & Viêm Móng")

    thm_diag = Path("docs/images/thermal_concept_diagram.png")
    if thm_diag.exists():
        s5.shapes.add_picture(str(thm_diag), Inches(0.8), Inches(1.5), Inches(5.8), Inches(4.3))

    btn3 = s5.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(5.95), Inches(5.8), Inches(0.6))
    btn3.fill.solid()
    btn3.fill.fore_color.rgb = RGBColor(238, 242, 255)
    btn3.line.color.rgb = C_LINK
    tf_b3 = btn3.text_frame
    p_b3 = tf_b3.paragraphs[0]
    p_b3.alignment = PP_ALIGN.CENTER
    r3 = p_b3.add_run()
    r3.text = "🔗 Xem Camera Nhiệt trên Hikvision.vn & HIKMICRO"
    r3.font.size = Pt(11)
    r3.font.bold = True
    r3.font.color.rgb = C_LINK
    r3.hyperlink.address = "https://hikvision.vn/?s=DS-2TD2617"

    # Right Card: Thermal Specs & AI Roles
    card_thm = s5.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(6.8), Inches(1.5), Inches(5.7), Inches(5.05))
    card_thm.fill.solid()
    card_thm.fill.fore_color.rgb = C_WHITE
    card_thm.line.color.rgb = C_RED
    tf_thm = card_thm.text_frame
    tf_thm.margin_left = tf_thm.margin_top = Inches(0.25)

    p_tthm = tf_thm.paragraphs[0]
    p_tthm.text = "TẠI SAO CAMERA NHIỆT LÀ VŨ KHÍ TỐI THƯỢNG CHO BÒ SỮA?"
    p_tthm.font.bold = True
    p_tthm.font.size = Pt(12)
    p_tthm.font.color.rgb = C_RED

    p_bthm = tf_thm.add_paragraph()
    p_bthm.text = (
        "1. PHÁT HIỆN VIÊM VÚ TIỀM ẨN (SUBCLINICAL MASTITIS):\n"
        "• Bầu vú bò bị nhiễm trùng sẽ tăng lưu lượng máu -> Nhiệt độ khoang vú viêm tăng +1.5°C đến +2.5°C so với khoang lành.\n"
        "• Camera nhiệt bắt được 'điểm nóng' (Hotspot) trước khi bầu vú sưng đỏ hoặc mất sữa lâm sàng 48 - 72 giờ!\n\n"
        "2. PHÁT HIỆN VIÊM LOÉT MÓNG (FOOT ROT & DIGITAL DERMATITIS):\n"
        "• Khi bò chớm đau móng, vùng kẽ móng và khớp cổ chân sẽ phát nhiệt đỏ rực.\n"
        "• Kết hợp với Pose 16 khớp (kinematics.py) giúp khẳng định 100% bò đang bị tổn thương móng cơ giới hay viêm nhiễm.\n\n"
        "3. ĐO THÂN NHIỆT TRUNG TÂM & STRESS NHIỆT:\n"
        "• Đo hốc mắt (orbital region) phát hiện bò sốt cao > 39.5°C không cần cặp nhiệt độ.\n\n"
        "ĐỀ XUẤT THIẾT BỊ: HIKMICRO B10 (Thuộc Hikvision Group)\n"
        "• Cầm tay, màn hình màu LCD 3.2', pin 6h, 49.152 điểm nhiệt, độ chính xác ±0.5°C. Giá ~9.300.000 đ."
    )
    p_bthm.font.size = Pt(10.5)
    p_bthm.font.color.rgb = C_TEXT_DARK
    p_bthm.space_before = Pt(6)

    # ==========================================
    # SLIDE 6: SƠ ĐỒ KẾT NỐI PHẦN CỨNG BỘ KIT
    # ==========================================
    s6 = prs.slides.add_slide(blank_layout)
    set_bg(s6, C_SLATE_BG)
    add_header(s6, "Sơ Đồ Kết Nối Phần Cứng & Cơ Chế Hoạt Động Của Bộ Kit Cơ Động")

    diag_path = Path("docs/images/connection_diagram.png")
    if diag_path.exists():
        s6.shapes.add_picture(str(diag_path), Inches(0.8), Inches(1.5), Inches(11.7), Inches(4.3))

    bot_bar = s6.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(5.95), Inches(11.7), Inches(0.95))
    bot_bar.fill.solid()
    bot_bar.fill.fore_color.rgb = RGBColor(236, 253, 245)
    bot_bar.line.color.rgb = C_GREEN
    tf_bb = bot_bar.text_frame
    tf_bb.margin_left = Inches(0.2)
    p_bb = tf_bb.paragraphs[0]
    p_bb.text = "💡 ƯU ĐIỂM CỰC KỲ TIỆN LỢI CỦA CÔNG NGHỆ CẤP NGUỒN PoE (POWER OVER ETHERNET):"
    p_bb.font.bold = True
    p_bb.font.size = Pt(11)
    p_bb.font.color.rgb = RGBColor(6, 95, 70)
    p_bb_sub = tf_bb.add_paragraph()
    p_bb_sub.text = "Chỉ cần 1 sợi dây mạng Cat6 duy nhất cắm từ Switch đến Camera: Vừa truyền video tốc độ cao, vừa cấp điện trực tiếp cho Camera hoạt động. Không cần kéo dây điện 220V nguy hiểm trong chuồng bò ẩm ướt!"
    p_bb_sub.font.size = Pt(10.5)
    p_bb_sub.font.color.rgb = C_TEXT_DARK

    # ==========================================
    # SLIDE 7: PHƯƠNG ÁN LƯU TRỮ 3 TẦNG AN TOÀN
    # ==========================================
    s7 = prs.slides.add_slide(blank_layout)
    set_bg(s7, C_SLATE_BG)
    add_header(s7, "Lấy Dữ Liệu Rồi Lưu Ở Đâu? Phương Án Lưu Trữ 3 Tầng Tuyệt Đối An Toàn")

    tiers = [
        ("TẦNG 1: LƯU TẠI HIỆN TRƯỜNG\n(Thẻ MicroSD 256GB tại Cam)",
         "• Mỗi camera gắn 1 thẻ nhớ chuyên dụng MicroSD 256GB High Endurance (SanDisk / Hikvision).\n"
         "• Ghi hình liên tục 24/7 theo chuẩn H.265+ (1 thẻ 256GB lưu được 5 - 7 ngày video 4MP).\n"
         "• Đảm bảo KHÔNG MẤT DỮ LIỆU kể cả khi dây mạng bị tuột, laptop hết pin hoặc mất kết nối LAN.",
         C_BLUE),
        ("TẦNG 2: THU THẬP VÀO LAPTOP\n(Portable SSD / RTSP Stream)",
         "• Laptop kỹ sư cắm cổng LAN vào Switch PoE, chạy script Python OpenCV / iVMS-4200 thu trực tiếp RTSP stream.\n"
         "• Ghi đồng thời ra ổ cứng SSD di động (NVMe 1TB - 2TB Type-C).\n"
         "• Kỹ sư tại trại có thể xem trực tiếp (Live Preview) để căn chỉnh góc quay và kiểm tra chất lượng nhãn.",
         C_GREEN),
        ("TẦNG 3: LƯU SERVER AI LAB\n(Central Training Storage)",
         "• Sau mỗi buổi quay, dữ liệu được đồng bộ về Máy trạm AI (RTX Server) trong phòng Lab.\n"
         "• Lưu đúng cấu trúc thư mục quy chuẩn của dự án:\n"
         "  data/sources/raw/videos/ (Video gốc)\n"
         "  data/quarantine/ (Ảnh lọc sạch gán nhãn)\n"
         "  data/active/ (Tập Train/Val/Test chính thức).",
         C_ORANGE)
    ]
    for i, (hd, body, clr) in enumerate(tiers):
        c = s7.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8 + i * 4.0), Inches(1.6), Inches(3.7), Inches(5.2))
        c.fill.solid()
        c.fill.fore_color.rgb = C_WHITE
        c.line.color.rgb = clr
        c.line.width = Pt(1.5)
        tf = c.text_frame
        tf.margin_left = tf.margin_top = Inches(0.25)
        p = tf.paragraphs[0]
        p.text = hd
        p.font.size = Pt(13)
        p.font.bold = True
        p.font.color.rgb = clr
        p_b = tf.add_paragraph()
        p_b.text = body
        p_b.font.size = Pt(11)
        p_b.font.color.rgb = C_TEXT_DARK
        p_b.space_before = Pt(14)

    # ==========================================
    # SLIDE 8: DỰ TOÁN CHI PHÍ & TỐI ƯU HÓA NGÂN SÁCH (CÓ 2 GÓI RÕ RÀNG)
    # ==========================================
    s8 = prs.slides.add_slide(blank_layout)
    set_bg(s8, C_SLATE_BG)
    add_header(s8, "Bảng Dự Toán Chi Phí Thiết Bị Bộ Kit Cơ Động (Tối Ưu Hóa Chi Phí)")

    rows = 8
    cols = 6
    tbl_shape = s8.shapes.add_table(rows, cols, Inches(0.8), Inches(1.4), Inches(11.7), Inches(4.7))
    tbl = tbl_shape.table
    tbl.columns[0].width = Inches(0.5)
    tbl.columns[1].width = Inches(4.5)
    tbl.columns[2].width = Inches(0.7)
    tbl.columns[3].width = Inches(1.8)
    tbl.columns[4].width = Inches(1.8)
    tbl.columns[5].width = Inches(2.4)

    headers = ["STT", "Tên Thiết Bị & Link Tham Khảo (Hikvision.vn)", "SL", "Đơn Giá", "Thành Tiền", "Mục Đích Sử Dụng"]
    for j, h in enumerate(headers):
        cell = tbl.cell(0, j)
        cell.fill.solid()
        cell.fill.fore_color.rgb = C_BLUE
        p = cell.text_frame.paragraphs[0]
        p.text = h
        p.font.bold = True
        p.font.size = Pt(10)
        p.font.color.rgb = C_WHITE
        p.alignment = PP_ALIGN.CENTER

    data_kit = [
        ("1", "Camera ColorVu 4MP (DS-2CD2T47G2-LSU/SL) - hikvision.vn", "1", "3.600.000 đ", "3.600.000 đ", "Quay toàn cảnh & đêm"),
        ("2", "Camera Motorized Zoom 4MP (DS-2CD2646G2-IZSU/SL) - hikvision.vn", "1", "6.800.000 đ", "6.800.000 đ", "Zoom thẻ tai & chân bò"),
        ("3", "Camera Nhiệt Cầm Tay HIKMICRO B10 (Hikvision Group) 256x192", "1", "9.300.000 đ", "9.300.000 đ", "Soi Viêm Vú & Viêm Móng"),
        ("4", "Switch PoE 4 Cổng Hikvision (DS-3E0105P-E/B) - hikvision.vn", "1", "950.000 đ", "950.000 đ", "Cấp nguồn & mạng PoE"),
        ("5", "Thẻ nhớ MicroSD 256GB SanDisk High Endurance chuyên dụng", "2", "600.000 đ", "1.200.000 đ", "Lưu trữ độc lập tại cam"),
        ("6", "Chân Tripod máy ảnh tải nặng 10kg (cao 2.5m) + Đầu ballhead", "2", "900.000 đ", "1.800.000 đ", "Gá đỡ camera cơ động"),
        ("7", "Cáp mạng Cat6 đúc sẵn chống nhiễu (2x 20m) + Hộp vali chống sốc", "1 gói", "1.200.000 đ", "1.200.000 đ", "Kết nối & bảo quản kit")
    ]
    for i, row in enumerate(data_kit):
        for j, val in enumerate(row):
            cell = tbl.cell(i+1, j)
            cell.fill.solid()
            cell.fill.fore_color.rgb = C_WHITE if i % 2 == 0 else RGBColor(241, 245, 249)
            p = cell.text_frame.paragraphs[0]
            p.text = val
            p.font.size = Pt(9.5)
            p.font.color.rgb = C_TEXT_DARK
            if j in [0, 2]:
                p.alignment = PP_ALIGN.CENTER

    tot_box = s8.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(6.2), Inches(11.7), Inches(0.85))
    tot_box.fill.solid()
    tot_box.fill.fore_color.rgb = RGBColor(236, 253, 245)
    tot_box.line.color.rgb = C_GREEN
    tf_tot = tot_box.text_frame
    p_tot = tf_tot.paragraphs[0]
    p_tot.text = "👉 TỔNG NGÂN SÁCH ĐẦU TƯ TOÀN NĂNG (GỒM CẢ CAMERA NHIỆT HIKMICRO B10): 24.850.000 VNĐ"
    p_tot.font.bold = True
    p_tot.font.size = Pt(12)
    p_tot.font.color.rgb = RGBColor(6, 95, 70)
    p_tot.alignment = PP_ALIGN.CENTER
    p_sub_tot = tf_tot.add_paragraph()
    p_sub_tot.text = "(Tùy chọn gói Cơ bản chưa kèm Camera nhiệt chỉ: 15.550.000 VNĐ. Tiết kiệm hơn 75-82% so với lắp cố định 90 triệu đồng!)"
    p_sub_tot.font.size = Pt(10)
    p_sub_tot.font.color.rgb = C_TEXT_DARK
    p_sub_tot.alignment = PP_ALIGN.CENTER

    # ==========================================
    # SLIDE 9: KẾ HOẠCH QUAY THỰC ĐỊA & KẾT LUẬN
    # ==========================================
    s9 = prs.slides.add_slide(blank_layout)
    set_bg(s9, C_NAVY_DARK)

    t_box = s9.shapes.add_textbox(Inches(1.0), Inches(0.8), Inches(11.3), Inches(1.2))
    tf = t_box.text_frame
    p1 = tf.paragraphs[0]
    p1.text = "HIỆU QUẢ ĐẦU TƯ & KIẾN NGHỊ PHÊ DUYỆT"
    p1.font.size = Pt(28)
    p1.font.bold = True
    p1.font.color.rgb = C_GREEN

    conclusions = [
        ("CHI PHÍ HỢP LÝ - DUYỆT NHANH",
         "• Mức đầu tư chỉ 24.850.000 VNĐ cho đầy đủ 3 loại cảm biến: Quang học F1.0 + Zoom đọc thẻ tai + Cảm biến Nhiệt.\n"
         "• Nằm trọn vẹn trong hạn mức phê duyệt nội bộ, triển khai ngay trong tuần."),
        ("TÀI SẢN TÁI SỬ DỤNG VĨNH VIỄN",
         "• Thiết bị chính hãng Hikvision chuẩn công nghiệp, sử dụng bền bỉ 5 - 7 năm.\n"
         "• Sau TH True Milk, tiếp tục dùng bộ kit đi demo chào hàng và thu thập dữ liệu tại Vinamilk, Mộc Châu Milk."),
        ("ĐỘT PHÁ THƯƠNG MẠI HÓA AI",
         "• Thu thập được bộ dữ liệu đa phương thức (Multimodal: RGB + Thermal) độc quyền của đàn bò Việt Nam.\n"
         "• Định vị sản phẩm AI của công ty vượt trội hoàn toàn so với các đối thủ trên thị trường.")
    ]
    for i, (hd, desc) in enumerate(conclusions):
        card = s9.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.0 + i * 3.9), Inches(2.2), Inches(3.6), Inches(4.5))
        card.fill.solid()
        card.fill.fore_color.rgb = C_NAVY_CARD
        card.line.color.rgb = RGBColor(51, 65, 85)
        tf_c = card.text_frame
        tf_c.margin_left = tf_c.margin_top = Inches(0.25)
        p = tf_c.paragraphs[0]
        p.text = hd
        p.font.bold = True
        p.font.size = Pt(13)
        p.font.color.rgb = C_CYAN
        p_d = tf_c.add_paragraph()
        p_d.text = desc
        p_d.font.size = Pt(11)
        p_d.font.color.rgb = RGBColor(226, 232, 240)
        p_d.space_before = Pt(14)

    out_file = Path("docs/De_Xuat_Bo_Kit_Camera_Hikvision_TH_True_Milk.pptx")
    prs.save(str(out_file))
    print(f"Upgraded presentation with Thermal camera saved to: {out_file.resolve()}")

if __name__ == "__main__":
    build_presentation()
