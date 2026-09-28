import os
import pptx
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

IMG_DIR = r"d:/DU_AN_DAT/cow-monitoring/docs/images"
DIAGRAM_PATH = r"d:/DU_AN_DAT/cow-monitoring/docs/so_do_ket_noi_thiet_bi.png"

def create_presentation():
    prs = Presentation()
    # 16:9 Widescreen standard
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6] # Blank slide

    # Palette màu chuyên nghiệp, kỹ thuật, tương phản cao
    BG_DARK = RGBColor(15, 23, 42)      # Slate 900
    BG_LIGHT = RGBColor(248, 250, 252)  # Slate 50
    CARD_BG = RGBColor(255, 255, 255)   # White
    PRIMARY_BLUE = RGBColor(2, 132, 199)# Sky 600
    NAVY_BLUE = RGBColor(30, 58, 138)   # Blue 900
    SUCCESS_GREEN = RGBColor(16, 185, 129) # Emerald 500
    DANGER_RED = RGBColor(239, 68, 68)  # Red 500
    TEXT_DARK = RGBColor(15, 23, 42)    # Slate 900
    TEXT_MUTED = RGBColor(100, 116, 139)# Slate 500
    BORDER_COLOR = RGBColor(203, 213, 225) # Slate 300

    def add_header(slide, title_text, category="DỰ ÁN AI COW MONITORING"):
        # Category tag
        cat_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.4), Inches(11.7), Inches(0.4))
        tf_c = cat_box.text_frame
        tf_c.word_wrap = True
        tf_c.margin_left = tf_c.margin_top = tf_c.margin_right = tf_c.margin_bottom = 0
        p_c = tf_c.paragraphs[0]
        p_c.text = category.upper()
        p_c.font.size = Pt(10.5)
        p_c.font.bold = True
        p_c.font.color.rgb = PRIMARY_BLUE
        p_c.font.name = "Arial"

        # Main Title
        title_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.75), Inches(11.7), Inches(0.6))
        tf_t = title_box.text_frame
        tf_t.word_wrap = True
        tf_t.margin_left = tf_t.margin_top = tf_t.margin_right = tf_t.margin_bottom = 0
        p_t = tf_t.paragraphs[0]
        p_t.text = title_text
        p_t.font.size = Pt(20)
        p_t.font.bold = True
        p_t.font.color.rgb = TEXT_DARK
        p_t.font.name = "Arial"

    # ==========================================================
    # SLIDE 1: BÌA KẾ HOẠCH (Minimalist, Sang, Đơn Giản)
    # ==========================================================
    slide1 = prs.slides.add_slide(blank_layout)
    # Background đen navy sang trọng
    bg_shape = slide1.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, prs.slide_height)
    bg_shape.fill.solid()
    bg_shape.fill.fore_color.rgb = BG_DARK
    bg_shape.line.fill.background()

    # Tag nhỏ
    tag_box = slide1.shapes.add_textbox(Inches(1.0), Inches(1.8), Inches(11.3), Inches(0.5))
    tf1_tag = tag_box.text_frame
    p_tag = tf1_tag.paragraphs[0]
    p_tag.text = "KẾ HOẠCH TRIỂN KHAI PHẦN CỨNG • AI COW MONITORING"
    p_tag.font.size = Pt(13)
    p_tag.font.bold = True
    p_tag.font.color.rgb = PRIMARY_BLUE
    p_tag.font.name = "Arial"

    # Tiêu đề lớn
    title_box1 = slide1.shapes.add_textbox(Inches(1.0), Inches(2.3), Inches(11.3), Inches(2.2))
    tf1_title = title_box1.text_frame
    tf1_title.word_wrap = True
    p_t1 = tf1_title.paragraphs[0]
    p_t1.text = "SETUP HỆ THỐNG 4 CAMERA 4MP\nTHU THẬP DỮ LIỆU ĐÀN BÒ 24/7"
    p_t1.font.size = Pt(36)
    p_t1.font.bold = True
    p_t1.font.color.rgb = RGBColor(255, 255, 255)
    p_t1.font.name = "Arial"

    # Mô tả ngắn gọn
    desc_box1 = slide1.shapes.add_textbox(Inches(1.0), Inches(4.7), Inches(11.3), Inches(1.2))
    tf1_desc = desc_box1.text_frame
    tf1_desc.word_wrap = True
    p_d1 = tf1_desc.paragraphs[0]
    p_d1.text = "Mô hình mạng LAN PoE độc lập • Ghi thẳng vào 2x SSD 1TB NVMe • Không tốn 1 đồng 4G\nĐơn giản - Bền bỉ công nghiệp - Trực tiếp phục vụ huấn luyện mô hình AI"
    p_d1.font.size = Pt(15)
    p_d1.font.color.rgb = RGBColor(203, 213, 225) # Slate 300
    p_d1.font.name = "Arial"

    # 3 Badges nổi bật ở đáy
    badges = [
        ("4 CAMERA HIKVISION", "4MP PoE Góc 104°"),
        ("LƯU TRỮ TẬP TRUNG", "2x SSD 1TB Hiksemi"),
        ("ROUTER 4G CÓ SẴN", "Teltonika RUT200 (0đ)")
    ]
    for i, (b_title, b_sub) in enumerate(badges):
        b_x = Inches(1.0 + i * 3.8)
        b_box = slide1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, b_x, Inches(6.0), Inches(3.5), Inches(0.85))
        b_box.fill.solid()
        b_box.fill.fore_color.rgb = RGBColor(30, 41, 59) # Slate 800
        b_box.line.color.rgb = RGBColor(51, 65, 85)
        
        tf_b = b_box.text_frame
        tf_b.word_wrap = True
        tf_b.margin_left = tf_b.margin_right = Inches(0.15)
        tf_b.margin_top = Inches(0.12)
        p1 = tf_b.paragraphs[0]
        p1.text = b_title
        p1.font.size = Pt(11)
        p1.font.bold = True
        p1.font.color.rgb = PRIMARY_BLUE
        p1.font.name = "Arial"
        
        p2 = tf_b.add_paragraph()
        p2.text = b_sub
        p2.font.size = Pt(10)
        p2.font.color.rgb = RGBColor(241, 245, 249)
        p2.font.name = "Arial"

    # ==========================================================
    # SLIDE 2: SƠ ĐỒ KẾT NỐI NGUYÊN LÝ (Rõ Ràng, Dễ Hiểu)
    # ==========================================================
    slide2 = prs.slides.add_slide(blank_layout)
    add_header(slide2, "Sơ Đồ Nguyên Lý Kết Nối Hệ Thống Mạng LAN PoE", "Kiến trúc hệ thống")

    # Chèn ảnh sơ đồ kết nối bên trái (chiếm 65% slide)
    if os.path.exists(DIAGRAM_PATH):
        slide2.shapes.add_picture(DIAGRAM_PATH, Inches(0.8), Inches(1.5), width=Inches(8.2))

    # Cột giải thích 3 điểm mấu chốt bên phải
    right_x = Inches(9.2)
    right_w = Inches(3.4)

    card_info = [
        ("1. CÔNG NGHỆ POE", "Mỗi camera chỉ chạy DUY NHẤT 1 sợi dây Cat6 về Switch. Switch tự bơm điện 48V nuôi cam. Tuyệt đối không kéo điện 220V ra chuồng bò (an toàn khi xịt rửa).", PRIMARY_BLUE),
        ("2. LƯU TRỰC TIẾP VÀO SSD", "PC kết nối vào cổng LAN của Switch, chạy script Python bắt luồng RTSP ghi thẳng vào 2 ổ SSD 1TB NVMe. Tốc độ cực cao, không bao giờ rớt khung hình.", NAVY_BLUE),
        ("3. KHÔNG CẦN INTERNET", "Dữ liệu chạy 100% trong mạng LAN nội bộ. Chi phí 4G = 0 đồng. Router 4G Teltonika có sẵn chỉ dùng khi cần mở WiFi điều khiển hoặc remote từ xa.", SUCCESS_GREEN)
    ]

    for idx, (c_title, c_desc, c_color) in enumerate(card_info):
        c_y = Inches(1.5 + idx * 1.8)
        card = slide2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, right_x, c_y, right_w, Inches(1.65))
        card.fill.solid()
        card.fill.fore_color.rgb = BG_LIGHT
        card.line.color.rgb = BORDER_COLOR
        card.line.width = Pt(1)

        tf = card.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_right = Inches(0.2)
        tf.margin_top = Inches(0.15)
        
        p_h = tf.paragraphs[0]
        p_h.text = c_title
        p_h.font.size = Pt(11.5)
        p_h.font.bold = True
        p_h.font.color.rgb = c_color
        p_h.font.name = "Arial"

        p_b = tf.add_paragraph()
        p_b.text = c_desc
        p_b.font.size = Pt(10)
        p_b.font.color.rgb = TEXT_DARK
        p_b.font.name = "Arial"

    # ==========================================================
    # SLIDE 3: BẢNG GIÁ & DỰ TOÁN THỰC TẾ (Rõ Ràng, Từng Món)
    # ==========================================================
    slide3 = prs.slides.add_slide(blank_layout)
    add_header(slide3, "Bảng Báo Giá Thiết Bị & Dự Toán Chi Phí Thực Tế", "Dự toán chi phí")

    # Bảng giá
    rows = 7
    cols = 5
    left = Inches(0.8)
    top = Inches(1.5)
    width = Inches(11.7)
    height = Inches(4.3)

    table_shape = slide3.shapes.add_table(rows, cols, left, top, width, height)
    tbl = table_shape.table
    tbl.columns[0].width = Inches(0.6)  # STT
    tbl.columns[1].width = Inches(3.6)  # Tên thiết bị
    tbl.columns[2].width = Inches(3.3)  # Đặc điểm kỹ thuật
    tbl.columns[3].width = Inches(1.8)  # Đơn giá
    tbl.columns[4].width = Inches(2.4)  # Thành tiền & Nơi mua

    headers = ["STT", "Thiết bị & Model", "Thông số quan trọng", "Số lượng / Đơn giá", "Thành tiền (VAT) & Shop"]
    for i, h in enumerate(headers):
        cell = tbl.cell(0, i)
        cell.fill.solid()
        cell.fill.fore_color.rgb = BG_DARK
        cell.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = cell.text_frame.paragraphs[0]
        p.text = h
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = RGBColor(255, 255, 255)
        p.font.name = "Arial"

    data = [
        ("1", "Camera IP Hikvision DS-2CD1043G2-LIUF", "4MP, ống kính 2.8mm (góc 104°), IP67, Smart Hybrid Light, PoE", "4 con x 1.280.000 đ", "5.120.000 đ", "Xem Camera Siêu Thị Viễn Thông", "https://www.sieuthivienthong.com/camera-ip-hong-ngoai-4.0-megapixel-hikvision-ds-2cd1043g2-liuf-83113.html"),
        ("2", "Switch PoE TP-Link TL-SF1008LP", "8 Cổng (4 cổng PoE tổng 41W, kéo xa tới 250m)", "1 cái x 710.000 đ", "710.000 đ", "Xem Switch Siêu Thị Viễn Thông", "https://www.sieuthivienthong.com/8-port-fe-with-4-port-poe-switch-tp-link-tl-sf1008lp-49239.html"),
        ("3", "Dây cáp mạng Cat6 ngoài trời SFTP", "Cáp Golden Link Cat6 SFTP bọc kim chống nhiễu (cuộn 100m)", "1 cuộn 100m", "1.150.000 đ", "Xem Cáp Siêu Thị Viễn Thông", "https://www.sieuthivienthong.com/cap-mang-golden-link-platinum-cat-6-sftp-100-met-50173.html"),
        ("4", "2x SSD 1TB Hiksemi Wave NVMe M.2", "Chuẩn M.2 PCIe Gen3x4, tốc độ đọc/ghi 2450MB/s, BH 36 tháng", "2 thanh x 3.890.000 đ", "7.780.000 đ", "Xem SSD tại TTG Shop", "https://ttgshop.vn/o-cung-ssd-hiksemi-wave-1tb-m-2-2280-pcie-3-0x4-doc-2450mb-s-ghi-2450mb-s"),
        ("5", "Máy tính trạm thu thập (Main PC)", "PC case có sẵn card đồ họa, cắm 2 ổ SSD chạy script ghi hình", "1 bộ (Có sẵn)", "0 đ", "Đã có sẵn (0đ)", None),
        ("6", "Router 4G Công nghiệp Teltonika RUT200", "Vỏ nhôm IP30, phát WiFi tại chuồng, cấp IP tĩnh DHCP", "1 cái (Có sẵn)", "0 đ", "Đã có sẵn (0đ)", None)
    ]

    for r_idx, row_data in enumerate(data):
        stt, name, specs, qty, price_total, shop_text, link_url = row_data
        display_vals = [stt, name, specs, qty, price_total]
        
        for c_idx, val in enumerate(display_vals):
            cell = tbl.cell(r_idx + 1, c_idx)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            cell.fill.solid()
            if r_idx % 2 == 1:
                cell.fill.fore_color.rgb = RGBColor(241, 245, 249) # Slate 100
            else:
                cell.fill.fore_color.rgb = RGBColor(255, 255, 255)
            
            p = cell.text_frame.paragraphs[0]
            p.text = val
            p.font.size = Pt(10)
            p.font.name = "Arial"
            if c_idx == 0:
                p.alignment = PP_ALIGN.CENTER
            elif c_idx == 4:
                p.font.bold = True
                p.font.color.rgb = NAVY_BLUE
                p.text = val + "\n"
                if link_url:
                    r_link = p.add_run()
                    r_link.text = f"[{shop_text}]"
                    r_link.hyperlink.address = link_url
                    r_link.font.underline = True
                    r_link.font.size = Pt(8.5)
                    r_link.font.bold = False
                    r_link.font.color.rgb = PRIMARY_BLUE
                else:
                    r_note = p.add_run()
                    r_note.text = f"({shop_text})"
                    r_note.font.size = Pt(8.5)
                    r_note.font.italic = True
                    r_note.font.color.rgb = TEXT_MUTED

    # Banner Tổng Tiền ở đáy
    total_banner = slide3.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(6.0), Inches(11.7), Inches(0.9))
    total_banner.fill.solid()
    total_banner.fill.fore_color.rgb = RGBColor(238, 242, 255) # Indigo 50
    total_banner.line.color.rgb = PRIMARY_BLUE
    total_banner.line.width = Pt(1.5)

    tf_tot = total_banner.text_frame
    tf_tot.word_wrap = True
    tf_tot.margin_left = Inches(0.3)
    tf_tot.margin_top = Inches(0.15)
    p_tot1 = tf_tot.paragraphs[0]
    p_tot1.text = "TỔNG KINH PHÍ MUA SẮM THỰC TẾ CẦN CHI:  14.760.000 VNĐ (ĐÃ GỒM VAT)"
    p_tot1.font.size = Pt(14)
    p_tot1.font.bold = True
    p_tot1.font.color.rgb = DANGER_RED
    p_tot1.font.name = "Arial"

    p_tot2 = tf_tot.add_paragraph()
    p_tot2.text = "✓ 2x SSD 1TB NVMe: 7.780.000đ (3.890.000đ x 2)  •  ✓ 4 Cam + Switch PoE + Dây Cat6 SFTP: 6.980.000đ  •  ✓ Router RUT200 & PC có sẵn (0đ)"
    p_tot2.font.size = Pt(10.5)
    p_tot2.font.color.rgb = TEXT_DARK
    p_tot2.font.name = "Arial"

    # ==========================================================
    # SLIDE 4: TẠI SAO CHỌN CÁI NÀY MÀ KHÔNG CHỌN CÁI KIA? (Phần 1: Camera & Cấp Nguồn)
    # ==========================================================
    slide4 = prs.slides.add_slide(blank_layout)
    add_header(slide4, "Tại Sao Chọn Cái Này Mà KHÔNG Chọn Cái Kia? (Phần 1)", "So sánh & Đánh đổi thực tế")

    # Khung 1: Camera Hikvision PoE vs Camera WiFi gia đình (Ezviz/Imou/Xiaomi)
    box1_l = Inches(0.8)
    box1_t = Inches(1.5)
    box1_w = Inches(5.6)
    box1_h = Inches(5.4)

    card1 = slide4.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, box1_l, box1_t, box1_w, box1_h)
    card1.fill.solid()
    card1.fill.fore_color.rgb = CARD_BG
    card1.line.color.rgb = BORDER_COLOR
    card1.line.width = Pt(1.2)

    tf_c1 = card1.text_frame
    tf_c1.word_wrap = True
    tf_c1.margin_left = tf_c1.margin_right = Inches(0.25)
    tf_c1.margin_top = Inches(0.2)

    p_c1_title = tf_c1.paragraphs[0]
    p_c1_title.text = "1. CAMERA IP HIKVISION 4MP POE"
    p_c1_title.font.size = Pt(13)
    p_c1_title.font.bold = True
    p_c1_title.font.color.rgb = NAVY_BLUE

    p_c1_sub = tf_c1.add_paragraph()
    p_c1_sub.text = "Vs. Camera WiFi gia đình (Ezviz, Xiaomi, Imou, Tuya)"
    p_c1_sub.font.size = Pt(10)
    p_c1_sub.font.italic = True
    p_c1_sub.font.color.rgb = TEXT_MUTED

    p_c1_ok = tf_c1.add_paragraph()
    p_c1_ok.text = "\n✔ TẠI SAO CHỌN HIKVISION 4MP POE?"
    p_c1_ok.font.size = Pt(11)
    p_c1_ok.font.bold = True
    p_c1_ok.font.color.rgb = SUCCESS_GREEN

    points_c1_ok = [
        "Chuẩn IP67 chống nước mưa, bụi bẩn, hơi amoniac chuồng trại.",
        "Mở luồng RTSP chuẩn mở: Bắt stream trực tiếp vào Python mượt mà.",
        "Cáp mạng cắm trực tiếp, độ trễ 0ms, không bao giờ mất kết nối.",
        "Ống kính 2.8mm cho góc nhìn siêu rộng 104°, bao quát cả góc chuồng."
    ]
    for pt in points_c1_ok:
        p = tf_c1.add_paragraph()
        p.text = "• " + pt
        p.font.size = Pt(9.5)
        p.font.color.rgb = TEXT_DARK

    p_c1_no = tf_c1.add_paragraph()
    p_c1_no.text = "\n✖ TẠI SAO KHÔNG DÙNG CAM WIFI GIA ĐÌNH?"
    p_c1_no.font.size = Pt(11)
    p_c1_no.font.bold = True
    p_c1_no.font.color.rgb = DANGER_RED

    points_c1_no = [
        "Bị khóa Cloud hãng: Bắt xem qua App điện thoại, không cho lấy luồng video thô để train AI.",
        "Sóng WiFi qua mái tôn và ẩm chuồng trại cực yếu, rớt mạng liên tục làm đứt đoạn video.",
        "Vỏ nhựa gia đình nhanh hỏng, mờ ống kính chỉ sau vài tháng ở chuồng bò."
    ]
    for pt in points_c1_no:
        p = tf_c1.add_paragraph()
        p.text = "• " + pt
        p.font.size = Pt(9.5)
        p.font.color.rgb = TEXT_MUTED

    # Khung 2: Switch PoE vs Switch Thường + Adapter 12V rời
    box2_l = Inches(6.9)
    card2 = slide4.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, box2_l, box1_t, box1_w, box1_h)
    card2.fill.solid()
    card2.fill.fore_color.rgb = CARD_BG
    card2.line.color.rgb = BORDER_COLOR
    card2.line.width = Pt(1.2)

    tf_c2 = card2.text_frame
    tf_c2.word_wrap = True
    tf_c2.margin_left = tf_c2.margin_right = Inches(0.25)
    tf_c2.margin_top = Inches(0.2)

    p_c2_title = tf_c2.paragraphs[0]
    p_c2_title.text = "2. CÔNG NGHỆ CẤP NGUỒN CÁP MẠNG POE"
    p_c2_title.font.size = Pt(13)
    p_c2_title.font.bold = True
    p_c2_title.font.color.rgb = NAVY_BLUE

    p_c2_sub = tf_c2.add_paragraph()
    p_c2_sub.text = "Vs. Switch mạng thường + Kéo dây nguồn 12V rời"
    p_c2_sub.font.size = Pt(10)
    p_c2_sub.font.italic = True
    p_c2_sub.font.color.rgb = TEXT_MUTED

    p_c2_ok = tf_c2.add_paragraph()
    p_c2_ok.text = "\n✔ TẠI SAO CHỌN SWITCH POE?"
    p_c2_ok.font.size = Pt(11)
    p_c2_ok.font.bold = True
    p_c2_ok.font.color.rgb = SUCCESS_GREEN

    points_c2_ok = [
        "1 sợi dây Cat6 gánh cả điện 48V + Tín hiệu video: Tiết kiệm 50% tiền dây và công thi công.",
        "Tuyệt đối an toàn: Không kéo điện 220V ra chuồng bò, công nhân xịt rửa chuồng không lo điện giật.",
        "Chế độ Extend kéo xa tới 250m: Chuồng trại rộng bao nhiêu cũng kéo tới nơi không suy hao.",
        "Cắm là chạy: Tự cấp nguồn, không cần cài đặt mạng phức tạp."
    ]
    for pt in points_c2_ok:
        p = tf_c2.add_paragraph()
        p.text = "• " + pt
        p.font.size = Pt(9.5)
        p.font.color.rgb = TEXT_DARK

    p_c2_no = tf_c2.add_paragraph()
    p_c2_no.text = "\n✖ TẠI SAO KHÔNG DÙNG NGUỒN 12V RỜI?"
    p_c2_no.font.size = Pt(11)
    p_c2_no.font.bold = True
    p_c2_no.font.color.rgb = DANGER_RED

    points_c2_no = [
        "Phải kéo thêm 4 đường dây điện 220V ra 4 góc chuồng, cực kỳ nguy hiểm trong môi trường ẩm ướt.",
        "Adapter 12V đặt ngoài chuồng dễ bị chuột bọ cắn, ẩm ướt chập cháy, hư hỏng camera."
    ]
    for pt in points_c2_no:
        p = tf_c2.add_paragraph()
        p.text = "• " + pt
        p.font.size = Pt(9.5)
        p.font.color.rgb = TEXT_MUTED

    # ==========================================================
    # SLIDE 5: TẠI SAO CHỌN CÁI NÀY MÀ KHÔNG CHỌN CÁI KIA? (Phần 2: Lưu Trữ & Mạng 4G)
    # ==========================================================
    slide5 = prs.slides.add_slide(blank_layout)
    add_header(slide5, "Tại Sao Chọn Cái Này Mà KHÔNG Chọn Cái Kia? (Phần 2)", "So sánh & Đánh đổi thực tế")

    # Khung 3: Ghi vào PC + 2x SSD 1TB vs Đầu ghi NVR / Cloud
    card3 = slide5.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, box1_l, box1_t, box1_w, box1_h)
    card3.fill.solid()
    card3.fill.fore_color.rgb = CARD_BG
    card3.line.color.rgb = BORDER_COLOR
    card3.line.width = Pt(1.2)

    tf_c3 = card3.text_frame
    tf_c3.word_wrap = True
    tf_c3.margin_left = tf_c3.margin_right = Inches(0.25)
    tf_c3.margin_top = Inches(0.2)

    p_c3_title = tf_c3.paragraphs[0]
    p_c3_title.text = "3. LƯU VÀO PC + 2X SSD 1TB NVMe"
    p_c3_title.font.size = Pt(13)
    p_c3_title.font.bold = True
    p_c3_title.font.color.rgb = NAVY_BLUE

    p_c3_sub = tf_c3.add_paragraph()
    p_c3_sub.text = "Vs. Mua Đầu Ghi NVR hoặc Mua Gói Lưu Trữ Cloud"
    p_c3_sub.font.size = Pt(10)
    p_c3_sub.font.italic = True
    p_c3_sub.font.color.rgb = TEXT_MUTED

    p_c3_ok = tf_c3.add_paragraph()
    p_c3_ok.text = "\n✔ TẠI SAO CHỌN PC + 2X SSD 1TB?"
    p_c3_ok.font.size = Pt(11)
    p_c3_ok.font.bold = True
    p_c3_ok.font.color.rgb = SUCCESS_GREEN

    points_c3_ok = [
        "Tốc độ NVMe cực nhanh (Đọc/Ghi 2450 MB/s): 4 camera ghi liên tục không bao giờ bị nghẽn hay drop frame.",
        "Phục vụ trực tiếp cho AI: Video lưu thành từng file MP4 chuẩn trên SSD, mở ra cắt frame và gán nhãn (labeling) train YOLO ngay trên máy, không mất công trích xuất.",
        "Hiệu năng & Độ bền: Tận dụng máy PC có sẵn, đầu tư 2 thanh SSD 1TB Hiksemi Wave (3.890.000đ/thanh -> 7.780.000đ cho 2TB) đạt tốc độ 2450MB/s, bảo hành 36 tháng."
    ]
    for pt in points_c3_ok:
        p = tf_c3.add_paragraph()
        p.text = "• " + pt
        p.font.size = Pt(9.5)
        p.font.color.rgb = TEXT_DARK

    p_c3_no = tf_c3.add_paragraph()
    p_c3_no.text = "\n✖ TẠI SAO KHÔNG DÙNG ĐẦU GHI NVR / CLOUD?"
    p_c3_no.font.size = Pt(11)
    p_c3_no.font.bold = True
    p_c3_no.font.color.rgb = DANGER_RED

    points_c3_no = [
        "Đầu ghi NVR định dạng ổ cứng mã hóa riêng: Muốn lấy video train AI phải cắm USB xuất từng ngày cực kỳ tốn thời gian.",
        "Cloud: 4 camera 4MP sinh ra ~85GB/ngày, gói cloud lưu 7 ngày cực kỳ đắt đỏ và cần mạng cáp quang tốc độ cao liên tục (chuồng bò không có)."
    ]
    for pt in points_c3_no:
        p = tf_c3.add_paragraph()
        p.text = "• " + pt
        p.font.size = Pt(9.5)
        p.font.color.rgb = TEXT_MUTED

    # Khung 4: Mạng LAN nội bộ vs Stream 4G
    card4 = slide5.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, box2_l, box1_t, box1_w, box1_h)
    card4.fill.solid()
    card4.fill.fore_color.rgb = CARD_BG
    card4.line.color.rgb = BORDER_COLOR
    card4.line.width = Pt(1.2)

    tf_c4 = card4.text_frame
    tf_c4.word_wrap = True
    tf_c4.margin_left = tf_c4.margin_right = Inches(0.25)
    tf_c4.margin_top = Inches(0.2)

    p_c4_title = tf_c4.paragraphs[0]
    p_c4_title.text = "4. MẠNG LAN NỘI BỘ (0Đ CHI PHÍ MẠNG)"
    p_c4_title.font.size = Pt(13)
    p_c4_title.font.bold = True
    p_c4_title.font.color.rgb = NAVY_BLUE

    p_c4_sub = tf_c4.add_paragraph()
    p_c4_sub.text = "Vai trò thực tế của Router 4G Teltonika RUT200 (Có sẵn)"
    p_c4_sub.font.size = Pt(10)
    p_c4_sub.font.italic = True
    p_c4_sub.font.color.rgb = TEXT_MUTED

    p_c4_ok = tf_c4.add_paragraph()
    p_c4_ok.text = "\n✔ CƠ CHẾ GHI HÌNH LAN NỘI BỘ:"
    p_c4_ok.font.size = Pt(11)
    p_c4_ok.font.bold = True
    p_c4_ok.font.color.rgb = SUCCESS_GREEN

    points_c4_ok = [
        "Video chạy thẳng từ Camera -> Switch PoE -> Ổ SSD của PC. Không chạy ra ngoài Internet.",
        "Tốc độ truyền Gigabit, ổn định tuyệt đối 24/7 kể cả khi trời mưa bão mất sóng di động.",
        "Tiết kiệm 100% tiền mua gói Data 4G tốc độ cao hàng tháng."
    ]
    for pt in points_c4_ok:
        p = tf_c4.add_paragraph()
        p.text = "• " + pt
        p.font.size = Pt(9.5)
        p.font.color.rgb = TEXT_DARK

    p_c4_rt = tf_c4.add_paragraph()
    p_c4_rt.text = "\n✔ VAI TRÒ CỦA ROUTER TELTONIKA (CÓ SẴN):"
    p_c4_rt.font.size = Pt(11)
    p_c4_rt.font.bold = True
    p_c4_rt.font.color.rgb = PRIMARY_BLUE

    points_c4_rt = [
        "Phát WiFi nội bộ tại chuồng: Kỹ thuật viên cầm điện thoại kết nối vào xem trực tiếp góc camera khi lắp đặt.",
        "Gắn SIM 4G khi cần xem từ xa: Khi cần kiểm tra trang trại từ xa qua mạng di động, Router hỗ trợ kết nối VPN an toàn."
    ]
    for pt in points_c4_rt:
        p = tf_c4.add_paragraph()
        p.text = "• " + pt
        p.font.size = Pt(9.5)
        p.font.color.rgb = TEXT_DARK

    # ==========================================================
    # SLIDE 6: KẾ HOẠCH TRIỂN KHAI 4 BƯỚC THỰC CHIẾN
    # ==========================================================
    slide6 = prs.slides.add_slide(blank_layout)
    add_header(slide6, "Kế Hoạch Triển Khai Thực Tế 4 Bước (Nhanh Gọn Trong 1 Ngày)", "Lộ trình thực hiện")

    step_info = [
        ("BƯỚC 1: MUA SẮM", "1 Ngày", "• Đặt mua 4 Camera Hikvision 4MP + 1 Switch PoE + Cuộn cáp Cat6 ngoài trời tại Siêu Thị Viễn Thông.\n• Đặt mua 2 ổ SSD 1TB Hiksemi Wave tại TTG Shop.", PRIMARY_BLUE),
        ("BƯỚC 2: BẮT CAM & ĐI DÂY", "1 Buổi sáng", "• Bắt vít cố định 4 cam ở 4 góc chuồng (cao 2.8m - 3.2m, chúc góc 35°).\n• Kéo mỗi góc 1 sợi dây Cat6 về tủ đặt Switch PoE trung tâm.\n• Cắm nguồn 220V cho Switch (KHÔNG kéo điện ra chuồng).", NAVY_BLUE),
        ("BƯỚC 3: CẮM PC & ĐẶT IP", "30 Phút", "• Gắn 2 ổ SSD Hiksemi Wave 1TB vào khe M.2 trên mainboard PC.\n• Cắm dây LAN từ Switch (cổng 5) vào PC.\n• Đặt IP tĩnh cho PC (192.168.1.100) và 4 Camera (192.168.1.61 -> 64).", SUCCESS_GREEN),
        ("BƯỚC 4: BẬT SCRIPT GHI HÌNH", "1 Cú Click", "• Nhấp đúp chuột vào file: 'chay_ghi_hinh_6_cam.bat'.\n• Hệ thống tự động bắt luồng RTSP 4 cam ghi liên tục 24/7 vào SSD.\n• Tự chia file mỗi 30 phút, tải CPU chỉ ~2%, ghi trọn 7 ngày.", DANGER_RED)
    ]

    for idx, (s_title, s_time, s_desc, s_color) in enumerate(step_info):
        s_x = Inches(0.8 + idx * 2.95)
        s_box = slide6.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, s_x, Inches(1.6), Inches(2.8), Inches(4.5))
        s_box.fill.solid()
        s_box.fill.fore_color.rgb = CARD_BG
        s_box.line.color.rgb = BORDER_COLOR
        s_box.line.width = Pt(1.2)

        # Header con trên mỗi thẻ
        h_tag = slide6.shapes.add_shape(MSO_SHAPE.RECTANGLE, s_x, Inches(1.6), Inches(2.8), Inches(0.6))
        h_tag.fill.solid()
        h_tag.fill.fore_color.rgb = s_color
        h_tag.line.fill.background()
        
        tf_h = h_tag.text_frame
        p_h = tf_h.paragraphs[0]
        p_h.text = s_title
        p_h.font.size = Pt(11)
        p_h.font.bold = True
        p_h.font.color.rgb = RGBColor(255, 255, 255)
        p_h.alignment = PP_ALIGN.CENTER
        p_h.font.name = "Arial"

        # Nội dung
        tf_s = s_box.text_frame
        tf_s.word_wrap = True
        tf_s.margin_left = tf_s.margin_right = Inches(0.18)
        tf_s.margin_top = Inches(0.75)

        p_t = tf_s.paragraphs[0]
        p_t.text = "Thời gian: " + s_time
        p_t.font.size = Pt(10.5)
        p_t.font.bold = True
        p_t.font.color.rgb = s_color
        p_t.font.name = "Arial"

        p_b = tf_s.add_paragraph()
        p_b.text = "\n" + s_desc
        p_b.font.size = Pt(9.5)
        p_b.font.color.rgb = TEXT_DARK
        p_b.font.name = "Arial"

    # Kết luận ở đáy slide 6
    end_box = slide6.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(6.3), Inches(11.7), Inches(0.75))
    end_box.fill.solid()
    end_box.fill.fore_color.rgb = BG_DARK
    end_box.line.fill.background()
    
    tf_e = end_box.text_frame
    tf_e.word_wrap = True
    p_e = tf_e.paragraphs[0]
    p_e.text = "KẾT LUẬN: Giải pháp đạt chuẩn kỹ thuật cao, tiết kiệm tối đa, thi công trong 1 ngày, đáp ứng 100% dữ liệu huấn luyện AI."
    p_e.font.size = Pt(11)
    p_e.font.bold = True
    p_e.font.color.rgb = RGBColor(255, 255, 255)
    p_e.alignment = PP_ALIGN.CENTER
    p_e.font.name = "Arial"

    # Try saving to v3 first to guarantee no lock conflict
    candidate_paths = [
        r"d:/DU_AN_DAT/cow-monitoring/docs/Ke_Hoach_Setup_Camera_Thu_Thap_Data_Bo_v3.pptx",
        r"d:/DU_AN_DAT/cow-monitoring/docs/Ke_Hoach_Setup_Camera_Thu_Thap_Data_Bo_v2.pptx",
        r"d:/DU_AN_DAT/cow-monitoring/docs/Ke_Hoach_Setup_Camera_Thu_Thap_Data_Bo.pptx"
    ]
    saved_paths = []
    for p in candidate_paths:
        try:
            prs.save(p)
            saved_paths.append(p)
            print("PowerPoint saved successfully at:", p)
        except PermissionError:
            print("File is open/locked, skipping:", p)
    return saved_paths[0] if saved_paths else None

if __name__ == "__main__":
    create_presentation()
