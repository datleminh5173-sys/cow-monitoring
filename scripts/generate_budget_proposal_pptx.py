import os
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE

def build_budget_presentation():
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

    def add_header(slide, title, category="PHƯƠNG ÁN TỐI ƯU CHI PHÍ • THỰC ĐỊA TH TRUE MILK"):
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
    # SLIDE 1: COVER
    # ==========================================
    s1 = prs.slides.add_slide(blank_layout)
    set_bg(s1, C_NAVY_DARK)

    badge = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.0), Inches(1.0), Inches(5.2), Inches(0.45))
    badge.fill.solid()
    badge.fill.fore_color.rgb = C_NAVY_CARD
    badge.line.color.rgb = C_GREEN
    p_b = badge.text_frame.paragraphs[0]
    p_b.text = "CHI PHÍ SIÊU TỐI ƯU • TIẾT KIỆM ĐẾN 75-85%"
    p_b.alignment = PP_ALIGN.CENTER
    p_b.font.size = Pt(11)
    p_b.font.bold = True
    p_b.font.color.rgb = C_GREEN

    t_box = s1.shapes.add_textbox(Inches(1.0), Inches(1.7), Inches(11.3), Inches(2.6))
    tf = t_box.text_frame
    tf.word_wrap = True
    p1 = tf.paragraphs[0]
    p1.text = "KẾ HOẠCH ĐỀ XUẤT BỘ KIT CAMERA CƠ ĐỘNG"
    p1.font.size = Pt(32)
    p1.font.bold = True
    p1.font.color.rgb = C_WHITE

    p2 = tf.add_paragraph()
    p2.text = "PHƯƠNG ÁN TIẾT KIỆM NGÂN SÁCH (CHỈ TỪ 2.7 TR - 7.1 TRIỆU VNĐ)"
    p2.font.size = Pt(28)
    p2.font.bold = True
    p2.font.color.rgb = C_CYAN

    p3 = tf.add_paragraph()
    p3.text = "Khảo sát giá Shopee / Đại lý đa hãng: Imou, Ezviz, TP-Link Tapo & Camera Nhiệt Type-C điện thoại"
    p3.font.size = Pt(15)
    p3.font.color.rgb = RGBColor(203, 213, 225)
    p3.space_before = Pt(10)

    summary_cards = [
        ("Camera 3K/5MP Giá Rẻ", "Dùng Imou / Ezviz chỉ 600k - 900k nhưng độ nét tới 5MP 3K, ban đêm có màu, hỗ trợ RTSP."),
        ("Camera Nhiệt Type-C", "Dùng InfiRay / UNI-T cắm thẳng điện thoại Android chỉ ~4.3 triệu, đo nhiệt độ chuẩn 256x192."),
        ("Sếp Duyệt Ngay Lập Tức", "Tổng ngân sách gói cơ bản chỉ 2.7 triệu (Gói đủ nhiệt chỉ 7.1 triệu). Giảm 70-80% so với cam công nghiệp.")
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
    # SLIDE 2: SO SÁNH CÁC HÃNG THỊ TRƯỜNG
    # ==========================================
    s2 = prs.slides.add_slide(blank_layout)
    set_bg(s2, C_SLATE_BG)
    add_header(s2, "Khảo Sát Các Hãng Camera Thay Thế: Rẻ Hơn Gấp 3-5 Lần Nhưng Vẫn Đủ Dùng")

    brands = [
        ("IMOU (By Dahua) & EZVIZ (By Hikvision)",
         "• Phân khúc: Camera tiêu dùng thông minh phổ biến nhất VN.\n"
         "• Độ phân giải: 3K / 5MP siêu nét (2880 × 1620), vượt cả 4MP công nghiệp!\n"
         "• Ban đêm CÓ MÀU Full-color, chuẩn chống nước IP67.\n"
         "• QUAN TRỌNG: Đều hỗ trợ luồng chuẩn RTSP (cổng 554) để Python / OpenCV đọc trực tiếp!\n"
         "• Giá Shopee Mall: Chỉ 650.000 đ – 950.000 đ/chiếc!",
         C_GREEN),
        ("TP-LINK TAPO (C320WS / C520WS)",
         "• Phân khúc: Dòng camera ngoài trời cực bền của hãng thiết bị mạng TP-Link.\n"
         "• Độ nét 2K QHD (4MP) cảm biến Starlight cực nhạy sáng.\n"
         "• Bắt sóng Wi-Fi cực xa hoặc cắm dây LAN trực tiếp.\n"
         "• Hỗ trợ RTSP stream nội bộ không cần qua cloud trung gian.\n"
         "• Giá Shopee: Khoảng 700.000 đ – 890.000 đ/chiếc!",
         C_BLUE),
        ("CAMERA NHIỆT CẮM ĐIỆN THOẠI (TYPE-C)",
         "• Các thương hiệu: UNI-T (UTi720M/UTi120M), InfiRay (P2 Pro/T2L), Topdon (TC001).\n"
         "• Cắm trực tiếp vào cổng USB-C điện thoại Android.\n"
         "• Độ phân giải nhiệt 256x192 (chuẩn công nghiệp), tần số 25Hz mượt mà.\n"
         "• Mở app điện thoại là quay video nhiệt soi viêm vú, lưu thẳng vào máy!\n"
         "• Giá Shopee: Chỉ 4.200.000 đ – 4.900.000 đ (Rẻ hơn cam Hikvision 5 - 15 triệu)!",
         C_ORANGE)
    ]
    for i, (title, desc, clr) in enumerate(brands):
        c = s2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8 + i * 4.0), Inches(1.6), Inches(3.7), Inches(5.2))
        c.fill.solid()
        c.fill.fore_color.rgb = C_WHITE
        c.line.color.rgb = clr
        c.line.width = Pt(1.5)
        tf = c.text_frame
        tf.margin_left = tf.margin_top = Inches(0.25)
        p = tf.paragraphs[0]
        p.text = title
        p.font.size = Pt(13)
        p.font.bold = True
        p.font.color.rgb = clr
        p_d = tf.add_paragraph()
        p_d.text = desc
        p_d.font.size = Pt(11)
        p_d.font.color.rgb = C_TEXT_DARK
        p_d.space_before = Pt(14)

    # ==========================================
    # SLIDE 3: CHI TIẾT CAM TOÀN CẢNH SIÊU RẺ (IMOU / EZVIZ 3K 5MP)
    # ==========================================
    s3 = prs.slides.add_slide(blank_layout)
    set_bg(s3, C_SLATE_BG)
    add_header(s3, "Cam Toàn Cảnh: Imou Bullet 3 (3K 5MP) / Ezviz H3c 2K — Chỉ Từ 650k - 750k")

    card_l3 = s3.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(1.5), Inches(5.7), Inches(4.5))
    card_l3.fill.solid()
    card_l3.fill.fore_color.rgb = C_WHITE
    card_l3.line.color.rgb = C_GREEN
    tf_l3 = card_l3.text_frame
    tf_l3.margin_left = tf_l3.margin_top = Inches(0.25)
    p_t = tf_l3.paragraphs[0]
    p_t.text = "LỰA CHỌN 1: IMOU BULLET 3 (5MP 3K) — ~720.000 Đ"
    p_t.font.bold = True
    p_t.font.size = Pt(13)
    p_t.font.color.rgb = C_GREEN
    p_body = tf_l3.add_paragraph()
    p_body.text = (
        "• Độ phân giải siêu cao: 5 Megapixel (3K: 2880 × 1620) cực kỳ sắc nét.\n"
        "• Ban đêm có màu thông minh (Full Color) với 4 chế độ nhìn đêm.\n"
        "• Vỏ kim loại chống chịu thời tiết IP67, chịu mưa nắng và amoniac.\n"
        "• Có cổng cắm dây mạng LAN + Ăng-ten Wi-Fi 6 bắt sóng cực xa.\n"
        "• Tương thích 100% với Code: Bật luồng RTSP rtsp://admin:pass@ip:554/cam/realmonitor là OpenCV đọc mượt mà.\n"
        "• Giá Shopee Mall: ~720.000 đ (Quá rẻ cho 1 cam 5MP chất lượng cao)."
    )
    p_body.font.size = Pt(11)
    p_body.font.color.rgb = C_TEXT_DARK
    p_body.space_before = Pt(10)

    btn_s3_l = s3.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(6.15), Inches(5.7), Inches(0.55))
    btn_s3_l.fill.solid()
    btn_s3_l.fill.fore_color.rgb = RGBColor(238, 242, 255)
    btn_s3_l.line.color.rgb = C_LINK
    p_bl = btn_s3_l.text_frame.paragraphs[0]
    p_bl.alignment = PP_ALIGN.CENTER
    r_bl = p_bl.add_run()
    r_bl.text = "🔗 Xem & Mua Imou Bullet 3 trên Shopee Mall"
    r_bl.font.bold = True
    r_bl.font.size = Pt(11)
    r_bl.font.color.rgb = C_LINK
    r_bl.hyperlink.address = "https://shopee.vn/search?keyword=imou%20bullet%203%205mp"

    card_r3 = s3.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(6.8), Inches(1.5), Inches(5.7), Inches(4.5))
    card_r3.fill.solid()
    card_r3.fill.fore_color.rgb = C_WHITE
    card_r3.line.color.rgb = C_BLUE
    tf_r3 = card_r3.text_frame
    tf_r3.margin_left = tf_r3.margin_top = Inches(0.25)
    p_tr = tf_r3.paragraphs[0]
    p_tr.text = "LỰA CHỌN 2: EZVIZ H3c 2K / H3 3K — ~680.000 Đ"
    p_tr.font.bold = True
    p_tr.font.size = Pt(13)
    p_tr.font.color.rgb = C_BLUE
    p_body_r = tf_r3.add_paragraph()
    p_body_r.text = (
        "• Thương hiệu con của Hikvision (thừa hưởng thuật toán hình ảnh cao cấp).\n"
        "• Độ nét 2K (3MP) hoặc 3K (5MP), có màu ban đêm với đèn spotlight.\n"
        "• Vỏ kim loại nguyên khối chuẩn IP67 xịt nước vô tư.\n"
        "• Xem trực tiếp và trích xuất video trực tiếp trên app Ezviz hoặc lưu qua RTSP.\n"
        "• Khe thẻ nhớ hỗ trợ lên đến 512GB (lưu được 10-14 ngày video).\n"
        "• Giá Shopee Mall: ~680.000 đ – 850.000 đ."
    )
    p_body_r.font.size = Pt(11)
    p_body_r.font.color.rgb = C_TEXT_DARK
    p_body_r.space_before = Pt(10)

    btn_s3_r = s3.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(6.8), Inches(6.15), Inches(5.7), Inches(0.55))
    btn_s3_r.fill.solid()
    btn_s3_r.fill.fore_color.rgb = RGBColor(238, 242, 255)
    btn_s3_r.line.color.rgb = C_LINK
    p_br = btn_s3_r.text_frame.paragraphs[0]
    p_br.alignment = PP_ALIGN.CENTER
    r_br = p_br.add_run()
    r_br.text = "🔗 Xem & Mua Ezviz H3c trên Shopee Mall"
    r_br.font.bold = True
    r_br.font.size = Pt(11)
    r_br.font.color.rgb = C_LINK
    r_br.hyperlink.address = "https://shopee.vn/search?keyword=ezviz%20h3c%202k"

    # ==========================================
    # SLIDE 4: CAM ZOOM / PTZ XOAY ĐỌC THẺ TAI (CHỈ DƯỚI 1 TRIỆU)
    # ==========================================
    s4 = prs.slides.add_slide(blank_layout)
    set_bg(s4, C_SLATE_BG)
    add_header(s4, "Cam Bắt Thẻ Tai & Khớp Móng: Camera PTZ Xoay 360 & Zoom Số — Chỉ ~980.000 Đ")

    card_s4 = s4.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(1.5), Inches(11.7), Inches(4.5))
    card_s4.fill.solid()
    card_s4.fill.fore_color.rgb = C_WHITE
    card_s4.line.color.rgb = C_ORANGE
    tf_s4 = card_s4.text_frame
    tf_s4.margin_left = tf_s4.margin_top = Inches(0.3)
    p_s4 = tf_s4.paragraphs[0]
    p_s4.text = "THAY VÌ MUA CAM ZOOM CÔNG NGHIỆP 6.8 TRIỆU: DÙNG IMOU CRUISER 2 (5MP 3K) HOẶC EZVIZ C8W"
    p_s4.font.bold = True
    p_s4.font.size = Pt(13)
    p_s4.font.color.rgb = C_ORANGE

    p_s4_body = tf_s4.add_paragraph()
    p_s4_body.text = (
        "• Độ nét siêu cao 5 Megapixel (3K): Với cảm biến 5MP, bạn có thể zoom số 8x kỹ thuật số mà chữ số trên thẻ tai vẫn cực kỳ rõ nét!\n"
        "• Khả năng xoay 360 độ (Pan-Tilt): Ngồi tại bàn kỹ sư dùng điện thoại xoay camera theo hướng đàn bò đi, không cần chạy ra chuồng chỉnh góc tay.\n"
        "• Tính năng Smart Tracking (Tự động bám đuổi): Khi 1 con bò đi qua lối vắt sữa, camera tự động xoay bám theo thân bò từ đầu đến đuôi.\n"
        "• Thu thập dữ liệu cực nhàn: Camera tự động giữ con bò ở giữa khung hình, giúp lấy chuỗi bước chân (Pose 16 khớp) dài và chuẩn xác.\n"
        "• Giá Shopee Mall: Chỉ khoảng 950.000 đ – 1.150.000 đ/chiếc (Tiết kiệm gần 6 triệu đồng so với cam zoom cơ học!)."
    )
    p_s4_body.font.size = Pt(11.5)
    p_s4_body.font.color.rgb = C_TEXT_DARK
    p_s4_body.space_before = Pt(12)

    btn_s4 = s4.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(6.15), Inches(11.7), Inches(0.55))
    btn_s4.fill.solid()
    btn_s4.fill.fore_color.rgb = RGBColor(238, 242, 255)
    btn_s4.line.color.rgb = C_LINK
    p_b4 = btn_s4.text_frame.paragraphs[0]
    p_b4.alignment = PP_ALIGN.CENTER
    r_b4 = p_b4.add_run()
    r_b4.text = "🔗 Xem & Mua Imou Cruiser 2 3K 5MP trên Shopee Mall"
    r_b4.font.bold = True
    r_b4.font.size = Pt(11)
    r_b4.font.color.rgb = C_LINK
    r_b4.hyperlink.address = "https://shopee.vn/search?keyword=imou%20cruiser%202%205mp"

    # ==========================================
    # SLIDE 5: CAMERA NHIỆT TYPE-C ĐIỆN THOẠI (TIẾT KIỆM 50%)
    # ==========================================
    s5 = prs.slides.add_slide(blank_layout)
    set_bg(s5, C_SLATE_BG)
    add_header(s5, "Camera Nhiệt Tiết Kiệm: Cắm Trực Tiếp Cổng Type-C Điện Thoại (UNI-T / InfiRay)")

    thm_diag = Path("docs/images/thermal_concept_diagram.png")
    if thm_diag.exists():
        s5.shapes.add_picture(str(thm_diag), Inches(0.8), Inches(1.5), Inches(5.8), Inches(4.3))

    btn5 = s5.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(5.95), Inches(5.8), Inches(0.6))
    btn5.fill.solid()
    btn5.fill.fore_color.rgb = RGBColor(238, 242, 255)
    btn5.line.color.rgb = C_LINK
    p_b5 = btn5.text_frame.paragraphs[0]
    p_b5.alignment = PP_ALIGN.CENTER
    r5 = p_b5.add_run()
    r5.text = "🔗 Xem Camera Nhiệt Điện Thoại UNI-T UTi720M trên Shopee"
    r5.font.size = Pt(11)
    r5.font.bold = True
    r5.font.color.rgb = C_LINK
    r5.hyperlink.address = "https://shopee.vn/search?keyword=camera%20nhiet%20type%20c%20uni-t"

    card_thm = s5.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(6.8), Inches(1.5), Inches(5.7), Inches(5.05))
    card_thm.fill.solid()
    card_thm.fill.fore_color.rgb = C_WHITE
    card_thm.line.color.rgb = C_RED
    tf_thm = card_thm.text_frame
    tf_thm.margin_left = tf_thm.margin_top = Inches(0.25)
    p_tthm = tf_thm.paragraphs[0]
    p_tthm.text = "MODEL ĐỀ XUẤT: UNI-T UTi720M / Topdon TC001 (~4.4 TRIỆU)"
    p_tthm.font.bold = True
    p_tthm.font.size = Pt(12)
    p_tthm.font.color.rgb = C_RED

    p_bthm = tf_thm.add_paragraph()
    p_bthm.text = (
        "• Thay vì mua máy nhiệt cồng kềnh 9 - 25 triệu: Camera nhiệt Type-C nhỏ bằng bao diêm, cắm thẳng vào đuôi điện thoại Android.\n"
        "• Độ phân giải nhiệt: 256 × 192 (49.152 điểm đo nhiệt thực tế), tần số 25Hz mượt mà.\n"
        "• Dải đo nhiệt: -20°C đến 550°C, độ chính xác ±2°C hoặc ±2%.\n"
        "• Tiện lợi tuyệt đối: Kỹ sư/Bác sĩ thú y cầm điện thoại đi lại tự do trong chuồng, chĩa vào bầu vú và 4 móng chân là quay video nhiệt lưu ngay vào bộ nhớ máy!\n"
        "• Có thể xuất file ảnh nhiệt kèm dữ liệu nhiệt độ thô (Radiometric data) để nạp thẳng vào Python train model AI Viêm Vú.\n"
        "• Giá Shopee: Chỉ ~4.400.000 VNĐ (Rẻ hơn một nửa so với cam chuyên dụng!)."
    )
    p_bthm.font.size = Pt(10.5)
    p_bthm.font.color.rgb = C_TEXT_DARK
    p_bthm.space_before = Pt(6)

    # ==========================================
    # SLIDE 6: BẢNG SO SÁNH 3 GÓI NGÂN SÁCH (SẾP DỄ DUYỆT)
    # ==========================================
    s6 = prs.slides.add_slide(blank_layout)
    set_bg(s6, C_SLATE_BG)
    add_header(s6, "Bảng So Sánh 3 Gói Ngân Sách Đầu Tư: Từ 2.7 Triệu Đến 24.8 Triệu")

    rows = 7
    cols = 5
    tbl_shape = s6.shapes.add_table(rows, cols, Inches(0.8), Inches(1.4), Inches(11.7), Inches(4.7))
    tbl = tbl_shape.table
    tbl.columns[0].width = Inches(3.2) # Thiết bị
    tbl.columns[1].width = Inches(2.1) # Gói 1: Siêu Rẻ (2.7M)
    tbl.columns[2].width = Inches(2.2) # Gói 2: Rẻ Đủ Nhiệt (7.1M)
    tbl.columns[3].width = Inches(2.1) # Gói 3: Hikvision (15.5M)
    tbl.columns[4].width = Inches(2.1) # Gói 4: Hikvision Full (24.8M)

    headers = ["Hạng Mục Thiết Bị", "GÓI 1: SIÊU TIẾT KIỆM\n(Shopee Không Nhiệt)", "GÓI 2: ĐỦ CẢ NHIỆT\n(Shopee Có Nhiệt Type-C)", "GÓI 3: HIKVISION CƠ BẢN\n(Hãng Công Nghiệp)", "GÓI 4: HIKVISION ĐỦ NHIỆT\n(Chuyên Dụng Cao Cấp)"]
    for j, h in enumerate(headers):
        cell = tbl.cell(0, j)
        cell.fill.solid()
        cell.fill.fore_color.rgb = C_BLUE if j != 2 else C_GREEN
        p = cell.text_frame.paragraphs[0]
        p.text = h
        p.font.bold = True
        p.font.size = Pt(9.5)
        p.font.color.rgb = C_WHITE
        p.alignment = PP_ALIGN.CENTER

    data_comparison = [
        ("1. Cam Toàn Cảnh (Bò đứng/nằm/đếm)", "Imou Bullet 3 (5MP 3K)\n~720.000 đ", "Imou Bullet 3 (5MP 3K)\n~720.000 đ", "Hikvision ColorVu 4MP\n~3.600.000 đ", "Hikvision ColorVu 4MP\n~3.600.000 đ"),
        ("2. Cam Thẻ Tai & Móng (Zoom/PTZ)", "Imou Cruiser 2 (5MP 3K)\n~980.000 đ", "Imou Cruiser 2 (5MP 3K)\n~980.000 đ", "Hikvision Zoom 4MP\n~6.800.000 đ", "Hikvision Zoom 4MP\n~6.800.000 đ"),
        ("3. Camera Nhiệt (Soi Viêm Vú & Móng)", "—\n(Không có)", "UNI-T Type-C Điện Thoại\n~4.400.000 đ", "—\n(Không có)", "HIKMICRO B10 Cầm Tay\n~9.300.000 đ"),
        ("4. Nguồn & Truyền Dẫn Mạng", "Cục nguồn 12V có sẵn\n+ Ổ cắm điện Lioa 200k", "Cục nguồn 12V có sẵn\n+ Ổ cắm điện Lioa 200k", "Switch PoE Hikvision\n~950.000 đ", "Switch PoE Hikvision\n~950.000 đ"),
        ("5. Thẻ Nhớ & Phụ Kiện Gá Đỡ", "2 Thẻ 128GB + 2 Tripod\n~860.000 đ", "2 Thẻ 128GB + 2 Tripod\n~860.000 đ", "2 Thẻ 256GB + 2 Tripod\n~3.000.000 đ", "2 Thẻ 256GB + 2 Tripod\n~3.000.000 đ"),
        ("TỔNG CHI PHÍ ĐỀ XUẤT", "2.760.000 VNĐ\n(Hai triệu bảy trăm)", "7.160.000 VNĐ\n(Bảy triệu một trăm)", "15.550.000 VNĐ\n(Mười lăm triệu)", "24.850.000 VNĐ\n(Hai mươi tư triệu)")
    ]

    for i, row in enumerate(data_comparison):
        for j, val in enumerate(row):
            cell = tbl.cell(i+1, j)
            cell.fill.solid()
            if i == 5:
                cell.fill.fore_color.rgb = RGBColor(220, 252, 231) if j in [1, 2] else RGBColor(241, 245, 249)
            else:
                cell.fill.fore_color.rgb = C_WHITE if i % 2 == 0 else RGBColor(248, 250, 252)
            p = cell.text_frame.paragraphs[0]
            p.text = val
            p.font.size = Pt(9.5 if i < 5 else 10.5)
            p.font.bold = (i == 5 or j == 0)
            p.font.color.rgb = RGBColor(6, 95, 70) if (i == 5 and j in [1, 2]) else C_TEXT_DARK
            if j > 0:
                p.alignment = PP_ALIGN.CENTER

    # Advice box
    adv = s6.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(6.25), Inches(11.7), Inches(0.8))
    adv.fill.solid()
    adv.fill.fore_color.rgb = RGBColor(254, 243, 199)
    adv.line.color.rgb = C_ORANGE
    tf_adv = adv.text_frame
    p_adv = tf_adv.paragraphs[0]
    p_adv.text = "💡 KHUYẾN NGHỊ KỸ THUẬT: ĐỀ XUẤT SẾP DUYỆT GÓI 2 (7.160.000 VNĐ)"
    p_adv.font.bold = True
    p_adv.font.size = Pt(11)
    p_adv.font.color.rgb = RGBColor(180, 83, 9)
    p_adv_sub = tf_adv.add_paragraph()
    p_adv_sub.text = "Vừa có 2 Camera 5MP 3K siêu nét để đếm bò, đọc thẻ tai, vừa có Camera Nhiệt Type-C cắm điện thoại để soi Viêm Vú và Tật Móng. Chi phí chỉ 7.1 triệu, bằng 1/3 giá của 1 chiếc camera Hikvision chuyên dụng!"
    p_adv_sub.font.size = Pt(10)
    p_adv_sub.font.color.rgb = C_TEXT_DARK

    # ==========================================
    # SLIDE 7: KẾ HOẠCH THU THẬP & LƯU TRỮ
    # ==========================================
    s7 = prs.slides.add_slide(blank_layout)
    set_bg(s7, C_SLATE_BG)
    add_header(s7, "Cách Kết Nối & Lưu Trữ Với Dàn Thiết Bị Siêu Tiết Kiệm Này")

    cards_how = [
        ("KẾT NỐI CAMERA IMOU / EZVIZ",
         "• Cấp nguồn: Cắm cục nguồn 12V (đi kèm sẵn trong hộp camera) vào ổ cắm kéo dài Lioa.\n"
         "• Kết nối mạng: Bật phát Wi-Fi từ điện thoại 4G hoặc cắm 1 sợi dây mạng LAN ngắn từ Camera sang cổng LAN Laptop.\n"
         "• Thu video: Bật phần mềm VLC hoặc script Python OpenCV chạy luồng RTSP lưu thẳng video vào máy tính.\n"
         "• Dự phòng: Cắm thẻ nhớ 128GB trong camera để tự ghi song song.",
         C_BLUE),
        ("KẾT NỐI CAMERA NHIỆT TYPE-C",
         "• Cắm trực tiếp camera UNI-T vào cổng sạc Type-C của điện thoại Android.\n"
         "• Mở ứng dụng chuyên dụng (UNI-T Thermal App) miễn phí trên CH Play.\n"
         "• Cầm điện thoại đi lại trong chuồng, bấm nút Quay/Chụp: Video nhiệt và ảnh nhiệt tự động lưu ngay vào Thư viện ảnh điện thoại.\n"
         "• Tối về cắm cáp USB sang máy tính copy dữ liệu vào thư mục data/quarantine/ để huấn luyện AI.",
         C_GREEN),
        ("GÁ ĐỠ & DI CHUYỂN CƠ ĐỘNG",
         "• Chân Tripod máy ảnh loại 2.1m (mua Shopee 180k/cái): Rất nhẹ, gấp gọn 60cm, có ốc ren tiêu chuẩn 1/4 inch vừa khít đế camera Imou/Ezviz.\n"
         "• Toàn bộ dàn thiết bị (2 camera + 1 cam nhiệt + dây điện + 2 chân tripod) xếp gọn trong 1 balo du lịch xách tay mang đi xe máy hoặc ô tô cực kỳ thuận tiện.",
         C_ORANGE)
    ]
    for i, (title, content, color) in enumerate(cards_how):
        card = s7.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8 + i * 4.0), Inches(1.6), Inches(3.7), Inches(5.2))
        card.fill.solid()
        card.fill.fore_color.rgb = C_WHITE
        card.line.color.rgb = color
        card.line.width = Pt(1.5)
        tf = card.text_frame
        tf.margin_left = tf.margin_top = Inches(0.25)
        p_t = tf.paragraphs[0]
        p_t.text = title
        p_t.font.size = Pt(13)
        p_t.font.bold = True
        p_t.font.color.rgb = color
        p_c = tf.add_paragraph()
        p_c.text = content
        p_c.font.size = Pt(11)
        p_c.font.color.rgb = C_TEXT_DARK
        p_c.space_before = Pt(14)

    # ==========================================
    # SLIDE 8: KẾT LUẬN & TRÌNH PHÊ DUYỆT
    # ==========================================
    s8 = prs.slides.add_slide(blank_layout)
    set_bg(s8, C_NAVY_DARK)

    t_box = s8.shapes.add_textbox(Inches(1.0), Inches(0.8), Inches(11.3), Inches(1.2))
    tf = t_box.text_frame
    p1 = tf.paragraphs[0]
    p1.text = "KẾT LUẬN & ĐỀ XUẤT SẾP PHÊ DUYỆT"
    p1.font.size = Pt(28)
    p1.font.bold = True
    p1.font.color.rgb = C_GREEN

    conclusions = [
        ("TIẾT KIỆM NGÂN SÁCH TỐI ĐA",
         "• Chỉ 7.160.000 VNĐ cho đầy đủ 3 loại cảm biến: 5MP Quang học + Xoay 360 bám bò + Cảm biến Nhiệt Type-C.\n"
         "• Mức kinh phí quá nhỏ, hoàn toàn có thể trích từ quỹ nghiên cứu hoặc tạm ứng cá nhân mua ngay trên Shopee/Lazada trong 2-3 ngày."),
        ("ĐÁP ỨNG 100% NHU CẦU DATASET",
         "• Độ nét 5MP 3K thậm chí còn sắc nét hơn camera công nghiệp 4MP thông thường.\n"
         "• Camera nhiệt 256x192 cung cấp dữ liệu nhiệt chuẩn mực để huấn luyện tính năng chẩn đoán Viêm Vú & Viêm Móng."),
        ("LỜI KẾT TRÌNH LÃNH ĐẠO",
         "• Kính đề nghị Ban Giám Đốc duyệt chi phương án Gói 2: 7.160.000 VNĐ.\n"
         "• Đặt hàng ngay hôm nay để cuối tuần nhóm kỹ sư có thiết bị mang thẳng đến trang trại TH True Milk bắt đầu thu thập dữ liệu.")
    ]
    for i, (hd, desc) in enumerate(conclusions):
        card = s8.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.0 + i * 3.9), Inches(2.2), Inches(3.6), Inches(4.5))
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

    out_file = Path("docs/De_Xuat_Bo_Kit_Camera_Gia_Re_Shopee.pptx")
    prs.save(str(out_file))
    print(f"Budget Presentation saved to: {out_file.resolve()}")

if __name__ == "__main__":
    build_budget_presentation()
