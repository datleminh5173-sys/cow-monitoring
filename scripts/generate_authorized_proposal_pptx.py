import os
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE

def build_authorized_presentation():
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

    def add_header(slide, title, category="ĐỀ XUẤT ĐẦU TƯ BỘ KIT CHÍNH HÃNG UY TÍN • CÓ HÓA ĐƠN VAT"):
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

    badge = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.0), Inches(1.0), Inches(5.8), Inches(0.45))
    badge.fill.solid()
    badge.fill.fore_color.rgb = C_NAVY_CARD
    badge.line.color.rgb = C_GREEN
    p_b = badge.text_frame.paragraphs[0]
    p_b.text = "100% PHÂN PHỐI CHÍNH HÃNG • ĐẦY ĐỦ HÓA ĐƠN VAT & CO/CQ"
    p_b.alignment = PP_ALIGN.CENTER
    p_b.font.size = Pt(11)
    p_b.font.bold = True
    p_b.font.color.rgb = C_GREEN

    t_box = s1.shapes.add_textbox(Inches(1.0), Inches(1.7), Inches(11.3), Inches(2.6))
    tf = t_box.text_frame
    tf.word_wrap = True
    p1 = tf.paragraphs[0]
    p1.text = "KẾ HOẠCH MUA SẮM BỘ KIT CAMERA CƠ ĐỘNG"
    p1.font.size = Pt(32)
    p1.font.bold = True
    p1.font.color.rgb = C_WHITE

    p2 = tf.add_paragraph()
    p2.text = "MUA TẠI ĐẠI LÝ LỚN UY TÍN (CELLPHONES, VIỆT HÀN, EMIN VIỆT NAM)"
    p2.font.size = Pt(28)
    p2.font.bold = True
    p2.font.color.rgb = C_CYAN

    p3 = tf.add_paragraph()
    p3.text = "Cam kết hàng mới 100% • Bảo hành chính hãng 12-24 tháng 1 đổi 1 • Xuất hóa đơn VAT cho công ty"
    p3.font.size = Pt(15)
    p3.font.color.rgb = RGBColor(203, 213, 225)
    p3.space_before = Pt(10)

    summary_cards = [
        ("Nguồn Hàng Uy Tín", "Mua tại chuỗi bán lẻ & công ty thiết bị đo lường lớn: CellphoneS, Việt Hàn Security, EMIN Việt Nam."),
        ("Đầy Đủ Hóa Đơn VAT", "100% thiết bị có VAT đỏ, hợp đồng mua bán, biên bản bàn giao đầy đủ cho kế toán công ty."),
        ("Ngân Sách Tối Ưu", "Chỉ từ ~3.2 triệu (Gói cơ bản) đến ~8.3 triệu (Gói đủ Cam Nhiệt EMIN). Rẻ hơn 65% so với cam dự án cũ.")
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
    # SLIDE 2: DANH SÁCH ĐẠI LÝ LỚN ĐƯỢC CHỌN
    # ==========================================
    s2 = prs.slides.add_slide(blank_layout)
    set_bg(s2, C_SLATE_BG)
    add_header(s2, "Danh Sách Các Đơn Vị Phân Phối Uy Tín Hàng Đầu Được Chọn Lọc")

    vendors = [
        ("1. VIỆT HÀN SECURITY (viethansecurity.com)",
         "• Vai trò: Nhà phân phối camera Dahua, Hikvision, Imou, Ezviz số 1 Việt Nam cho các công trình dự án.\n"
         "• Địa chỉ: Chi nhánh lớn tại Hà Nội (Hoàng Mai, Đống Đa) & TP.HCM.\n"
         "• Pháp lý: Xuất hóa đơn VAT điện tử ngay trong ngày, hợp đồng kinh tế cho doanh nghiệp.\n"
         "• Hàng hóa: Hàng New 100% nguyên seal tem Dầu Khí / Lê Hoàng, bảo hành chính hãng 24 tháng.",
         C_BLUE, "https://viethansecurity.com/"),
        ("2. CELLPHONES & PHÚC ANH (cellphones.com.vn)",
         "• Vai trò: Chuỗi hệ thống bán lẻ công nghệ và máy tính uy tín bậc nhất toàn quốc.\n"
         "• Điểm mạnh: Có sẵn hàng trực tiếp tại showroom, test máy lấy ngay trong 30 phút, bảo hành 1 đổi 1 trong 30 ngày.\n"
         "• Pháp lý: Hóa đơn điện tử VAT chuẩn tên công ty gửi thẳng qua email.\n"
         "• Thẻ nhớ SanDisk Extreme chính hãng bảo hành 2 năm.",
         C_GREEN, "https://cellphones.com.vn/"),
        ("3. EMIN VIỆT NAM (emin.vn)",
         "• Vai trò: Nhà phân phối thiết bị đo lường kiểm chuẩn công nghiệp số 1 tại Việt Nam (đối tác trường ĐH & Viện nghiên cứu).\n"
         "• Sản phẩm: Đại lý ủy quyền camera nhiệt chuyên dụng UNI-T và HIKMICRO.\n"
         "• Pháp lý: Đầy đủ chứng chỉ kiểm chuẩn CO/CQ nhập khẩu, hóa đơn VAT đỏ dự án.\n"
         "• Bảo hành chính hãng 12-24 tháng kèm hỗ trợ kỹ thuật đo nhiệt chuyên sâu.",
         C_ORANGE, "https://emin.vn/")
    ]
    for i, (v_name, v_desc, clr, v_link) in enumerate(vendors):
        c = s2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8 + i * 4.0), Inches(1.5), Inches(3.7), Inches(4.5))
        c.fill.solid()
        c.fill.fore_color.rgb = C_WHITE
        c.line.color.rgb = clr
        c.line.width = Pt(1.5)
        tf = c.text_frame
        tf.margin_left = tf.margin_top = Inches(0.25)
        p = tf.paragraphs[0]
        p.text = v_name
        p.font.size = Pt(12.5)
        p.font.bold = True
        p.font.color.rgb = clr
        p_d = tf.add_paragraph()
        p_d.text = v_desc
        p_d.font.size = Pt(10.5)
        p_d.font.color.rgb = C_TEXT_DARK
        p_d.space_before = Pt(12)

        # Button Link
        btn = s2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8 + i * 4.0), Inches(6.15), Inches(3.7), Inches(0.55))
        btn.fill.solid()
        btn.fill.fore_color.rgb = RGBColor(238, 242, 255)
        btn.line.color.rgb = C_LINK
        p_btn = btn.text_frame.paragraphs[0]
        p_btn.alignment = PP_ALIGN.CENTER
        r = p_btn.add_run()
        r.text = f"🔗 Truy cập {v_name.split()[1]}"
        r.font.bold = True
        r.font.size = Pt(11)
        r.font.color.rgb = C_LINK
        r.hyperlink.address = v_link

    # ==========================================
    # SLIDE 3: CAMERA TOÀN CẢNH & PTZ CHÍNH HÃNG
    # ==========================================
    s3 = prs.slides.add_slide(blank_layout)
    set_bg(s3, C_SLATE_BG)
    add_header(s3, "Camera Quang Học 3K/5MP: Mua Tại CellphoneS / Việt Hàn Security")

    # Left: Imou Bullet 3
    card_l3 = s3.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(1.5), Inches(5.7), Inches(4.5))
    card_l3.fill.solid()
    card_l3.fill.fore_color.rgb = C_WHITE
    card_l3.line.color.rgb = C_GREEN
    tf_l3 = card_l3.text_frame
    tf_l3.margin_left = tf_l3.margin_top = Inches(0.25)
    p_t = tf_l3.paragraphs[0]
    p_t.text = "1. CAM TOÀN CẢNH: IMOU BULLET 3 (5MP 3K CHÍNH HÃNG)"
    p_t.font.bold = True
    p_t.font.size = Pt(12.5)
    p_t.font.color.rgb = C_GREEN
    p_body = tf_l3.add_paragraph()
    p_body.text = (
        "• Nơi mua: CellphoneS / Việt Hàn Security (Hàng chính hãng Dầu Khí).\n"
        "• Độ nét: 5 Megapixel (3K: 2880 × 1620) vượt trội so với cam 4MP thông thường.\n"
        "• Ban đêm CÓ MÀU Full-color, vỏ hợp kim chống nước IP67.\n"
        "• Mở sẵn luồng RTSP nội bộ không mã hóa: Python OpenCV kết nối trực tiếp trong 1 nốt nhạc.\n"
        "• Giá niêm yết CellphoneS / Việt Hàn: ~790.000 đ – 890.000 đ (Đã gồm 10% VAT)."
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
    r_bl.text = "🔗 Xem Imou Bullet 3 tại CellphoneS (Chính Hãng)"
    r_bl.font.bold = True
    r_bl.font.size = Pt(11)
    r_bl.font.color.rgb = C_LINK
    r_bl.hyperlink.address = "https://cellphones.com.vn/camera-ip-ngoai-troi-imou-bullet-3-3k-5mp.html"

    # Right: Imou Cruiser 2
    card_r3 = s3.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(6.8), Inches(1.5), Inches(5.7), Inches(4.5))
    card_r3.fill.solid()
    card_r3.fill.fore_color.rgb = C_WHITE
    card_r3.line.color.rgb = C_BLUE
    tf_r3 = card_r3.text_frame
    tf_r3.margin_left = tf_r3.margin_top = Inches(0.25)
    p_tr = tf_r3.paragraphs[0]
    p_tr.text = "2. CAM BẮT THẺ TAI & MÓNG: IMOU CRUISER 2 (5MP 3K XOAY 360°)"
    p_tr.font.bold = True
    p_tr.font.size = Pt(12.5)
    p_tr.font.color.rgb = C_BLUE
    p_body_r = tf_r3.add_paragraph()
    p_body_r.text = (
        "• Nơi mua: CellphoneS / Việt Hàn Security (Bảo hành 24 tháng).\n"
        "• Cảm biến 5MP 3K cực nét: Zoom số 8x thấy rõ từng con số dập trên thẻ tai bò.\n"
        "• Xoay ngang 355°, xoay dọc 90°: Tự động bám theo bò (Smart Tracking) khi bò bước đi qua lối vắt sữa.\n"
        "• Giúp lấy chuỗi chuyển động bước chân (Pose 16 khớp) mượt mà không bị lệch khung hình.\n"
        "• Giá niêm yết CellphoneS / Việt Hàn: ~1.150.000 đ – 1.250.000 đ (Đã gồm 10% VAT)."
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
    r_br.text = "🔗 Xem Imou Cruiser 2 tại Việt Hàn Security"
    r_br.font.bold = True
    r_br.font.size = Pt(11)
    r_br.font.color.rgb = C_LINK
    r_br.hyperlink.address = "https://viethansecurity.com/search?query=imou+cruiser+2+5mp"

    # ==========================================
    # SLIDE 4: CAMERA NHIỆT MUA TẠI EMIN VIỆT NAM
    # ==========================================
    s4 = prs.slides.add_slide(blank_layout)
    set_bg(s4, C_SLATE_BG)
    add_header(s4, "Camera Nhiệt: Mua Tại EMIN Việt Nam (Nhà Phân Phối Thiết Bị Đo Chuẩn CO/CQ)")

    thm_diag = Path("docs/images/thermal_concept_diagram.png")
    if thm_diag.exists():
        s4.shapes.add_picture(str(thm_diag), Inches(0.8), Inches(1.5), Inches(5.8), Inches(4.3))

    btn4 = s4.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(5.95), Inches(5.8), Inches(0.6))
    btn4.fill.solid()
    btn4.fill.fore_color.rgb = RGBColor(238, 242, 255)
    btn4.line.color.rgb = C_LINK
    p_b4 = btn4.text_frame.paragraphs[0]
    p_b4.alignment = PP_ALIGN.CENTER
    r4 = p_b4.add_run()
    r4.text = "🔗 Xem Danh Mục Camera Nhiệt Tại EMIN Việt Nam (emin.vn)"
    r4.font.size = Pt(11)
    r4.font.bold = True
    r4.font.color.rgb = C_LINK
    r4.hyperlink.address = "https://emin.vn/camera-nhiet-may-chup-anh-nhiet-2180/ma.html"

    card_thm = s4.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(6.8), Inches(1.5), Inches(5.7), Inches(5.05))
    card_thm.fill.solid()
    card_thm.fill.fore_color.rgb = C_WHITE
    card_thm.line.color.rgb = C_RED
    tf_thm = card_thm.text_frame
    tf_thm.margin_left = tf_thm.margin_top = Inches(0.25)
    p_tthm = tf_thm.paragraphs[0]
    p_tthm.text = "MODEL ĐỀ XUẤT: UNI-T UTi260B HOẶC UTi720M (EMIN PHÂN PHỐI)"
    p_tthm.font.bold = True
    p_tthm.font.size = Pt(12)
    p_tthm.font.color.rgb = C_RED

    p_bthm = tf_thm.add_paragraph()
    p_bthm.text = (
        "• Tại sao mua tại EMIN Việt Nam?\n"
        "  - EMIN là đại lý ủy quyền chính thức của UNI-T và HIKMICRO tại Việt Nam.\n"
        "  - Có giấy chứng nhận hiệu chuẩn đo lường và CO/CQ nhập khẩu chính ngạch.\n"
        "  - Hóa đơn VAT đỏ đầy đủ, bảo hành chính hãng 12 tháng 1 đổi 1.\n\n"
        "• Ứng dụng thực tế cho đàn bò TH True Milk:\n"
        "  - Độ phân giải nhiệt chuẩn: 256 × 192 (49.152 điểm nhiệt thực tế).\n"
        "  - Soi bầu vú: Thấy ngay khoang vú viêm tăng nhiệt +1.5°C đến +2.5°C (Viêm Vú Tiềm Ẩn).\n"
        "  - Soi móng chân: Bắt điểm nóng đỏ rực ở vùng kẽ móng bị loét, hà móng.\n"
        "  - Xuất dữ liệu ảnh nhiệt kèm ma trận nhiệt độ số (Radiometric data) để nạp thẳng vào code Python.\n\n"
        "• Giá dự án tại EMIN: ~4.900.000 đ – 5.500.000 đ (Đã gồm VAT)."
    )
    p_bthm.font.size = Pt(10.5)
    p_bthm.font.color.rgb = C_TEXT_DARK
    p_bthm.space_before = Pt(6)

    # ==========================================
    # SLIDE 5: BẢNG DỰ TOÁN TỔNG HỢP CHÍNH HÃNG
    # ==========================================
    s5 = prs.slides.add_slide(blank_layout)
    set_bg(s5, C_SLATE_BG)
    add_header(s5, "Bảng Kế Hoạch Mua Sắm & Dự Toán Ngân Sách (Đại Lý Lớn Có VAT)")

    rows = 7
    cols = 6
    tbl_shape = s5.shapes.add_table(rows, cols, Inches(0.8), Inches(1.4), Inches(11.7), Inches(4.7))
    tbl = tbl_shape.table
    tbl.columns[0].width = Inches(0.5)
    tbl.columns[1].width = Inches(4.2)
    tbl.columns[2].width = Inches(2.2)
    tbl.columns[3].width = Inches(0.7)
    tbl.columns[4].width = Inches(1.8)
    tbl.columns[5].width = Inches(2.3)

    headers = ["STT", "Thiết Bị & Model Đề Xuất", "Nhà Phân Phối Uy Tín", "SL", "Đơn Giá (VAT)", "Thành Tiền (Gói Đủ)"]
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

    data_vendors = [
        ("1", "Camera Imou Bullet 3 (5MP 3K Full Color)", "CellphoneS / Việt Hàn", "1", "850.000 đ", "850.000 đ"),
        ("2", "Camera Imou Cruiser 2 (5MP 3K Xoay 360°)", "CellphoneS / Việt Hàn", "1", "1.200.000 đ", "1.200.000 đ"),
        ("3", "Camera Nhiệt Chuyên Dụng UNI-T (256x192)", "EMIN Việt Nam (emin.vn)", "1", "5.100.000 đ", "5.100.000 đ"),
        ("4", "Thẻ nhớ SanDisk Extreme 128GB Chính Hãng", "CellphoneS (BH 2 năm)", "2", "350.000 đ", "700.000 đ"),
        ("5", "Chân Tripod máy ảnh tải nặng 2.1m hợp kim", "Sông Hồng Camera / Digiworld", "2", "250.000 đ", "500.000 đ"),
        ("6", "Ổ cắm Lioa kéo dài 10m + Balo đựng bộ Kit", "Siêu thị điện máy", "1", "250.000 đ", "250.000 đ")
    ]
    for i, row in enumerate(data_vendors):
        for j, val in enumerate(row):
            cell = tbl.cell(i+1, j)
            cell.fill.solid()
            cell.fill.fore_color.rgb = C_WHITE if i % 2 == 0 else RGBColor(241, 245, 249)
            p = cell.text_frame.paragraphs[0]
            p.text = val
            p.font.size = Pt(9.5)
            p.font.color.rgb = C_TEXT_DARK
            if j in [0, 3]:
                p.alignment = PP_ALIGN.CENTER

    # Total Box
    tot_box = s5.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(6.2), Inches(11.7), Inches(0.85))
    tot_box.fill.solid()
    tot_box.fill.fore_color.rgb = RGBColor(236, 253, 245)
    tot_box.line.color.rgb = C_GREEN
    tf_tot = tot_box.text_frame
    p_tot = tf_tot.paragraphs[0]
    p_tot.text = "👉 TỔNG NGÂN SÁCH CHÍNH HÃNG GÓI ĐỦ CAMERA NHIỆT EMIN: 8.600.000 VNĐ (ĐÃ GỒM VAT & BẢO HÀNH CHÍNH HÃNG)"
    p_tot.font.bold = True
    p_tot.font.size = Pt(11.5)
    p_tot.font.color.rgb = RGBColor(6, 95, 70)
    p_tot.alignment = PP_ALIGN.CENTER
    p_sub_tot = tf_tot.add_paragraph()
    p_sub_tot.text = "(Tùy chọn gói Cơ bản mua tại CellphoneS chưa kèm Camera nhiệt chỉ: 3.500.000 VNĐ. Tiết kiệm 65 - 80% so với phương án cũ!)"
    p_sub_tot.font.size = Pt(10)
    p_sub_tot.font.color.rgb = C_TEXT_DARK
    p_sub_tot.alignment = PP_ALIGN.CENTER

    # ==========================================
    # SLIDE 6: KẾT NỐI & VẬN HÀNH BỘ KIT TẠI CHUỒNG TH
    # ==========================================
    s6 = prs.slides.add_slide(blank_layout)
    set_bg(s6, C_SLATE_BG)
    add_header(s6, "Sơ Đồ Kết Nối & Quy Trình Mang Đi Thu Thập Dữ Liệu Thực Địa")

    diag_path = Path("docs/images/connection_diagram.png")
    if diag_path.exists():
        s6.shapes.add_picture(str(diag_path), Inches(0.8), Inches(1.5), Inches(11.7), Inches(4.3))

    bot_bar = s6.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(5.95), Inches(11.7), Inches(0.95))
    bot_bar.fill.solid()
    bot_bar.fill.fore_color.rgb = RGBColor(238, 242, 255)
    bot_bar.line.color.rgb = C_BLUE
    tf_bb = bot_bar.text_frame
    tf_bb.margin_left = Inches(0.2)
    p_bb = tf_bb.paragraphs[0]
    p_bb.text = "💡 QUY TRÌNH THAO TÁC CỰC KỲ ĐƠN GIẢN CỦA KỸ SƯ KHI TỚI CHUỒNG BÒ TH:"
    p_bb.font.bold = True
    p_bb.font.size = Pt(11)
    p_bb.font.color.rgb = C_BLUE
    p_bb_sub = tf_bb.add_paragraph()
    p_bb_sub.text = "1. Dựng 2 chân Tripod, gắn camera Imou -> 2. Cắm điện Lioa 220V -> 3. Cắm thẻ nhớ tự ghi hoặc mở laptop bắt luồng RTSP -> 4. Cầm Camera Nhiệt UNI-T soi dọc lối vắt sữa chụp ảnh Viêm Vú & Móng. Toàn bộ thiết bị xếp gọn 1 balo xách tay!"
    p_bb_sub.font.size = Pt(10.5)
    p_bb_sub.font.color.rgb = C_TEXT_DARK

    # ==========================================
    # SLIDE 7: LỢI ÍCH TRÌNH SẾP DUYỆT
    # ==========================================
    s7 = prs.slides.add_slide(blank_layout)
    set_bg(s7, C_NAVY_DARK)

    t_box = s7.shapes.add_textbox(Inches(1.0), Inches(0.8), Inches(11.3), Inches(1.2))
    tf = t_box.text_frame
    p1 = tf.paragraphs[0]
    p1.text = "TẠI SAO PHƯƠNG ÁN NÀY LÀ TỐI ƯU NHẤT CHO DOANH NGHIỆP?"
    p1.font.size = Pt(28)
    p1.font.bold = True
    p1.font.color.rgb = C_GREEN

    conclusions = [
        ("PHÁP LÝ & HÓA ĐƠN RÕ RÀNG",
         "• 100% mua từ CellphoneS, Việt Hàn Security và EMIN Việt Nam.\n"
         "• Đầy đủ hóa đơn VAT điện tử, hợp đồng, chứng chỉ CO/CQ chuẩn quy định kế toán.\n"
         "• Bảo hành chính hãng 12-24 tháng 1 đổi 1 an tâm tuyệt đối."),
        ("NGÂN SÁCH SIÊU TIẾT KIỆM (8.6M)",
         "• Sở hữu đầy đủ 3 loại cảm biến: 5MP 3K Quang học + Xoay 360 bám bò + Cảm biến Nhiệt công nghiệp.\n"
         "• Tiết kiệm hơn 16 triệu đồng so với phương án Hikvision dự án cũ.\n"
         "• Sếp duyệt chi ngay lập tức vì hiệu quả kinh tế quá rõ ràng."),
        ("SẴN SÀNG TRIỂN KHAI TRONG TUẦN",
         "• Không cần chờ nhập khẩu: Hàng có sẵn tại các showroom CellphoneS và EMIN tại Hà Nội & TP.HCM.\n"
         "• Mua và nhận hàng trong ngày để cuối tuần xuất phát đi trang trại TH True Milk thu thập dữ liệu ngay.")
    ]
    for i, (hd, desc) in enumerate(conclusions):
        card = s7.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.0 + i * 3.9), Inches(2.2), Inches(3.6), Inches(4.5))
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

    out_file = Path("docs/De_Xuat_Bo_Kit_Camera_Chinh_Hang_Uy_Tin.pptx")
    prs.save(str(out_file))
    print(f"Authorized presentation saved to: {out_file.resolve()}")

if __name__ == "__main__":
    build_authorized_presentation()
