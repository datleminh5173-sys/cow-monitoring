import os
import shutil
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import parse_xml, OxmlElement
from docx.oxml.ns import nsdecls, qn

IMG_DIR = r"d:/DU_AN_DAT/cow-monitoring/docs/images"
DIAGRAM_PATH = r"d:/DU_AN_DAT/cow-monitoring/docs/so_do_ket_noi_thiet_bi.png"

LOCAL_PICS = {
    "camera": os.path.join(IMG_DIR, "camera_hikvision.png"),
    "switch": os.path.join(IMG_DIR, "switch_poe_tplink.png"),
    "router": os.path.join(IMG_DIR, "router_teltonika_rut200.png"),
    "pc":     os.path.join(IMG_DIR, "pc_workstation.png"),
    "ssd":    os.path.join(IMG_DIR, "ssd_hiksemi_wave.png"),
}

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(f'<w:tcMar {nsdecls("w")}><w:top w:w="{top}" w:type="dxa"/><w:bottom w:w="{bottom}" w:type="dxa"/><w:left w:w="{left}" w:type="dxa"/><w:right w:w="{right}" w:type="dxa"/></w:tcMar>')
    tcPr.append(tcMar)

def set_table_borders(table, color="D3D3D3", sz="4"):
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="none"/>'
        f'<w:right w:val="none"/>'
        f'<w:insideH w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="none"/>'
        f'</w:tblBorders>'
    )
    tblPr.append(borders)

def add_hyperlink(paragraph, url, text, color="0284C7", underline=True, font_size_pt=8.5):
    part = paragraph.part
    r_id = part.relate_to(url, docx.opc.constants.RELATIONSHIP_TYPE.HYPERLINK, is_external=True)
    hyperlink = parse_xml(f'<w:hyperlink {nsdecls("w")} r:id="{r_id}" {nsdecls("r")}/>')
    half_pts = int(font_size_pt * 2)
    new_run = parse_xml(
        f'<w:r {nsdecls("w")}>'
        f'<w:rPr>'
        f'<w:rFonts {nsdecls("w")} w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>'
        f'<w:color {nsdecls("w")} w:val="{color}"/>'
        f'<w:sz {nsdecls("w")} w:val="{half_pts}"/>'
        f'{"<w:u " + nsdecls("w") + " w:val=\"single\"/>" if underline else ""}'
        f'</w:rPr>'
        f'<w:t>{text}</w:t>'
        f'</w:r>'
    )
    hyperlink.append(new_run)
    paragraph._p.append(hyperlink)
    return hyperlink

def generate_word_report():
    doc = docx.Document()
    
    # Thiết lập toàn văn phông chữ Times New Roman
    style = doc.styles['Normal']
    font = style.font
    font.name = 'Times New Roman'
    font.size = Pt(12)
    font.color.rgb = RGBColor(15, 23, 42) # Slate 900
    rFonts = style.element.rPr.get_or_add_rFonts()
    rFonts.set(qn('w:ascii'), 'Times New Roman')
    rFonts.set(qn('w:hAnsi'), 'Times New Roman')
    rFonts.set(qn('w:cs'), 'Times New Roman')
    rFonts.set(qn('w:eastAsia'), 'Times New Roman')

    for section in doc.sections:
        section.top_margin = Inches(0.8)
        section.bottom_margin = Inches(0.8)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(0.8)

    # Tiêu đề
    p_top = doc.add_paragraph()
    p_top.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_top.paragraph_format.space_before = Pt(0)
    p_top.paragraph_format.space_after = Pt(2)
    r_subtop = p_top.add_run("DỰ ÁN NGHIÊN CỨU & ỨNG DỤNG TRÍ TUỆ NHÂN TẠO TRONG NÔNG NGHIỆP")
    r_subtop.font.name = "Times New Roman"
    r_subtop.font.size = Pt(11)
    r_subtop.font.bold = True
    r_subtop.font.color.rgb = RGBColor(100, 116, 139)

    title_p = doc.add_paragraph()
    title_p.paragraph_format.space_before = Pt(4)
    title_p.paragraph_format.space_after = Pt(6)
    title_run = title_p.add_run("BÁO CÁO KẾ HOẠCH SETUP HỆ THỐNG CAMERA\nTHU THẬP DỮ LIỆU ĐÀN BÒ (AI COW MONITORING)")
    title_run.font.name = "Times New Roman"
    title_run.font.size = Pt(17)
    title_run.font.bold = True
    title_run.font.color.rgb = RGBColor(15, 23, 42)
    title_p.alignment = WD_ALIGN_PARAGRAPH.CENTER

    sub_p = doc.add_paragraph()
    sub_p.paragraph_format.space_after = Pt(14)
    sub_run = sub_p.add_run("Mô hình mạng LAN PoE độc lập • Ghi thẳng vào 2x SSD 1TB NVMe • Chi phí mạng 0đ")
    sub_run.font.name = "Times New Roman"
    sub_run.font.size = Pt(12)
    sub_run.font.italic = True
    sub_run.font.color.rgb = RGBColor(2, 132, 199)
    sub_p.alignment = WD_ALIGN_PARAGRAPH.CENTER

    # Bảng Thông Tin Tóm Tắt Dự Án
    meta_table = doc.add_table(rows=2, cols=2)
    meta_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(meta_table, color="CBD5E1", sz="6")
    meta_data = [
        [("Mục tiêu thu thập:", True), ("Ghi hình 4 góc chuồng 24/7 liên tục 7 ngày (dataset train AI)", False),
         ("Cơ chế vận hành:", True), ("Mạng LAN PoE nội bộ, không dùng Internet khi ghi", False)],
        [("Router & Máy tính:", True), ("Router Teltonika RUT200 & PC đã có sẵn (0 đ)", False),
         ("Kênh mua sắm đề xuất:", True), ("Siêu Thị Viễn Thông & TTG Shop (Đầy đủ link & VAT)", False)]
    ]
    for r_idx, row in enumerate(meta_table.rows):
        for c_idx in range(2):
            cell = row.cells[c_idx]
            tcPr = cell._tc.get_or_add_tcPr()
            shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="F8FAFC"/>')
            tcPr.append(shd)
            set_cell_margins(cell, top=100, bottom=100, left=140, right=140)
            p = cell.paragraphs[0]
            p.paragraph_format.line_spacing = 1.2
            p.paragraph_format.space_after = Pt(2)
            c1_t, c1_b = meta_data[r_idx][c_idx*2]
            c2_t, c2_b = meta_data[r_idx][c_idx*2 + 1]
            r1 = p.add_run(c1_t + " ")
            r1.font.bold = True
            r1.font.name = "Times New Roman"
            r1.font.size = Pt(11)
            r2 = p.add_run(c2_t)
            r2.font.name = "Times New Roman"
            r2.font.size = Pt(11)

    doc.add_paragraph().paragraph_format.space_after = Pt(4)

    def add_heading_1(text):
        h = doc.add_paragraph()
        h.paragraph_format.space_before = Pt(16)
        h.paragraph_format.space_after = Pt(6)
        h.paragraph_format.keep_with_next = True
        r = h.add_run(text)
        r.font.name = "Times New Roman"
        r.font.size = Pt(14)
        r.font.bold = True
        r.font.color.rgb = RGBColor(15, 23, 42)
        return h

    # I. SƠ ĐỒ KẾT NỐI HỆ THỐNG
    add_heading_1("I. SƠ ĐỒ NGUYÊN LÝ KẾT NỐI VÀ CƠ CHẾ VẬN HÀNH")
    p_diag = doc.add_paragraph()
    p_diag.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p_diag.paragraph_format.space_after = Pt(8)
    p_diag.paragraph_format.line_spacing = 1.25
    p_diag.add_run("Hệ thống kết nối theo mô hình mạng hình sao qua Switch PoE trung tâm, tối giản hóa tối đa, toàn bộ dây camera chạy thẳng về Switch không vướng hộp trung gian:")

    if os.path.exists(DIAGRAM_PATH):
        diag_p = doc.add_paragraph()
        diag_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        diag_p.paragraph_format.space_after = Pt(4)
        diag_run = diag_p.add_run()
        diag_run.add_picture(DIAGRAM_PATH, width=Inches(6.6))

        cap = doc.add_paragraph()
        cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        cap.paragraph_format.space_after = Pt(12)
        c_run = cap.add_run("Hình 1: Sơ đồ nguyên lý mạng LAN PoE nội bộ và lưu trữ 2x SSD 1TB chuồng bò")
        c_run.font.name = "Times New Roman"
        c_run.font.italic = True
        c_run.font.size = Pt(10.5)
        c_run.font.color.rgb = RGBColor(100, 116, 139)

    # II. BẢNG DỰ TOÁN KINH PHÍ CHI TIẾT
    add_heading_1("II. BẢNG DỰ TOÁN CHI PHÍ THỰC TẾ (LINK TRỰC TIẾP TỪNG SẢN PHẨM)")
    
    table = doc.add_table(rows=1, cols=6)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table, color="94A3B8", sz="6")
    
    headers = ["Hình ảnh", "Thiết bị & Vật tư", "Thông số quan trọng", "Số lượng", "Đơn giá", "Thành tiền (VAT) & Link"]
    hdr_cells = table.rows[0].cells
    for i, h in enumerate(headers):
        hdr_cells[i].text = h
        tcPr = hdr_cells[i]._tc.get_or_add_tcPr()
        shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="0F172A"/>')
        tcPr.append(shd)
        set_cell_margins(hdr_cells[i], top=120, bottom=120, left=100, right=100)
        p = hdr_cells[i].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        for r in p.runs:
            r.font.bold = True
            r.font.name = "Times New Roman"
            r.font.size = Pt(10)
            r.font.color.rgb = RGBColor(255, 255, 255)

    items = [
        (LOCAL_PICS["camera"], "Camera IP Hikvision\nDS-2CD1043G2-LIUF", 
         "• Độ phân giải 4MP, Ống kính 2.8mm (góc 104°)\n• Đèn đêm Smart Hybrid Light có màu, IP67 ngoài trời\n• Hỗ trợ PoE 802.3af, Mở luồng RTSP chuẩn mở", 
         "04 con", "1.280.000 đ", "5.120.000 đ", "Siêu Thị Viễn Thông", 
         "https://www.sieuthivienthong.com/camera-ip-hong-ngoai-4.0-megapixel-hikvision-ds-2cd1043g2-liuf-83113.html"),
        
        (LOCAL_PICS["switch"], "Switch PoE TP-Link\nTL-SF1008LP", 
         "• 8 Cổng 10/100Mbps (4 cổng cấp nguồn PoE 41W)\n• Chế độ Extend truyền xa tới 250m\n• Cắm là chạy độc lập, tự cấp nguồn camera", 
         "01 cái", "710.000 đ", "710.000 đ", "Siêu Thị Viễn Thông", 
         "https://www.sieuthivienthong.com/8-port-fe-with-4-port-poe-switch-tp-link-tl-sf1008lp-49239.html"),
        
        (None, "Dây cáp mạng Cat6 SFTP\nGolden Link ngoài trời", 
         "• Cáp Cat6 SFTP bọc kim chống nhiễu chuyên dụng ngoài trời\n• Kéo 4 góc chuồng + nối PC, bấm sẵn đầu đúc RJ45\n• Mua cùng đơn hàng Siêu Thị Viễn Thông", 
         "01 cuộn / 100m", "1.150.000 đ", "1.150.000 đ", "Siêu Thị Viễn Thông", 
         "https://www.sieuthivienthong.com/cap-mang-golden-link-platinum-cat-6-sftp-100-met-50173.html"),

        (LOCAL_PICS["ssd"], "Ổ cứng SSD 1TB Hiksemi\nWave M.2 NVMe PCIe", 
         "• Chuẩn M.2 2280 NVMe PCIe Gen3 x4\n• Tốc độ đọc/ghi cực nhanh: 2450 MB/s\n• Dung lượng 2x 1TB = 2TB lưu trữ liên tục 24/7\n• Bảo hành chính hãng 36 tháng tại TTG Shop", 
         "02 thanh", "3.890.000 đ", "7.780.000 đ", "TTG Shop", 
         "https://ttgshop.vn/o-cung-ssd-hiksemi-wave-1tb-m-2-2280-pcie-3-0x4-doc-2450mb-s-ghi-2450mb-s"),
        
        (LOCAL_PICS["pc"], "Máy tính trạm thu thập\n(Main PC hiện có)", 
         "• PC case có sẵn card đồ họa & khe cắm NVMe\n• Chạy script Python tự động lấy luồng RTSP\n• CPU cực nhẹ (~2% do FFmpeg stream copy)", 
         "01 bộ", "Đã có sẵn", "0 đ", "Đã có sẵn (0đ)", None),
        
        (LOCAL_PICS["router"], "Router 4G Teltonika\nRUT200 Công Nghiệp", 
         "• Vỏ nhôm IP30, phát WiFi nội bộ kiểm tra camera\n• Cắm SIM 4G xem từ xa / VPN khi cần", 
         "01 cái", "Đã có sẵn", "0 đ", "Đã có sẵn (0đ)", None),
    ]

    for pic_path, name, specs, qty, price, total_str, shop_name, link_url in items:
        row_cells = table.add_row().cells
        p_img = row_cells[0].paragraphs[0]
        p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
        if pic_path and os.path.exists(pic_path):
            run_img = p_img.add_run()
            run_img.add_picture(pic_path, width=Inches(0.95))
        else:
            p_img.add_run("Cat6 Cable\nOutdoor").font.size = Pt(8.5)
        
        row_cells[1].text = name
        row_cells[2].text = specs
        row_cells[3].text = qty
        row_cells[3].paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
        row_cells[4].text = price
        row_cells[4].paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.RIGHT

        p_tot = row_cells[5].paragraphs[0]
        p_tot.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        r_tot = p_tot.add_run(total_str + "\n")
        r_tot.font.bold = True
        r_tot.font.name = "Times New Roman"
        r_tot.font.size = Pt(10)
        r_tot.font.color.rgb = RGBColor(15, 23, 42)

        if link_url:
            add_hyperlink(p_tot, link_url, f"[{shop_name}]", color="0284C7", underline=True, font_size_pt=8.5)
        else:
            r_s = p_tot.add_run(f"({shop_name})")
            r_s.font.italic = True
            r_s.font.name = "Times New Roman"
            r_s.font.size = Pt(8.5)
            r_s.font.color.rgb = RGBColor(100, 116, 139)

        for idx, c in enumerate(row_cells):
            set_cell_margins(c, top=80, bottom=80, left=80, right=80)
            if idx in [1, 2]:
                p = c.paragraphs[0]
                p.paragraph_format.line_spacing = 1.15
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(9.5)

    doc.add_paragraph().paragraph_format.space_after = Pt(4)

    # Dự toán tổng kết
    cost_p = doc.add_paragraph()
    cost_p.paragraph_format.space_after = Pt(10)
    cost_p.paragraph_format.line_spacing = 1.25
    r_c1 = cost_p.add_run("👉 TỔNG KINH PHÍ MUA SẮM THỰC TẾ: ")
    r_c1.font.bold = True
    r_c2 = cost_p.add_run("14.760.000 VNĐ ")
    r_c2.font.bold = True
    r_c2.font.color.rgb = RGBColor(220, 38, 38)
    cost_p.add_run("(Mười bốn triệu bảy trăm sáu mươi nghìn đồng - Đã bao gồm đầy đủ 100% vật tư: 4 Camera Hikvision 4MP + 1 Switch PoE TP-Link + Cáp mạng Cat6 SFTP 100m mua cùng shop camera + 2 Ổ SSD 1TB Hiksemi Wave NVMe giá đúng thực tế 3.890.000đ/thanh x 2 = 7.780.000đ; Router Teltonika RUT200 và Máy tính PC trạm đã có sẵn 0đ).")

    # III. TẠI SAO CHỌN CÁI NÀY MÀ KHÔNG CHỌN CÁI KIA?
    add_heading_1("III. TẠI SAO DÙNG CÁI NÀY MÀ KHÔNG DÙNG CÁI KIA? (ĐÁNH ĐỔI THỰC TẾ)")

    reasons = [
        ("1. Tại sao dùng Hikvision 4MP Bullet PoE mà KHÔNG dùng Camera WiFi gia đình (Ezviz, Imou, Xiaomi)?",
         "• Vì sao chọn Hikvision PoE: Đạt chuẩn công nghiệp IP67 chống nước mưa, bụi bẩn và hơi amoniac ăn mòn của chuồng bò. Luồng RTSP chuẩn mở 100% giúp Python bắt trực tiếp từng khung hình không giới hạn. Dây cáp mạng cắm thẳng cho độ trễ 0ms, không bao giờ lo rớt mạng.\n"
         "• Vì sao KHÔNG dùng Cam WiFi gia đình: Bị khóa chặt trong Cloud và App của hãng (bắt người dùng xem qua điện thoại, không cho lấy luồng video thô để train AI). Sóng WiFi trong chuồng bò qua nhiều lớp mái tôn và môi trường ẩm bị suy hao nghiêm trọng, rớt mạng liên tục làm video ghi ngắt quãng. Vỏ nhựa gia đình rất nhanh ố mờ và chập cháy khi ở chuồng trại."),
        
        ("2. Tại sao dùng Switch PoE TP-Link mà KHÔNG dùng Switch thường + Kéo dây nguồn 12V rời?",
         "• Vì sao chọn Switch PoE: Chỉ cần chạy 1 sợi dây mạng Cat6 duy nhất ra mỗi camera, sợi dây này vừa cấp nguồn điện 48V vừa truyền hình ảnh. Tuyệt đối an toàn vì không kéo điện lưới 220V ra góc chuồng, công nhân xịt rửa chuồng thoải mái không lo giật điện. Tiết kiệm 50% chi phí dây và công kéo.\n"
         "• Vì sao KHÔNG dùng adapter 12V rời: Phải kéo thêm 4 đường dây điện 220V kèm 4 ổ cắm ra 4 góc chuồng. Trong môi trường ẩm ướt chuồng trại và chuột bọ cắn phá, đây là nguy cơ chập cháy cực lớn."),
        
        ("3. Tại sao ghi vào PC + 2x SSD 1TB NVMe mà KHÔNG mua Đầu Ghi NVR hay mua Gói Cloud?",
         "• Vì sao chọn PC + 2x SSD 1TB: Tốc độ đọc ghi NVMe vượt trội (2450 MB/s), tiếp nhận 4 luồng 4MP đồng thời mượt mà không bao giờ drop frame. Video lưu trực tiếp thành từng file MP4 chuẩn trên SSD, kỹ sư mở máy là cắt frame và gắn nhãn (label) train mô hình YOLO được ngay. Đầu tư 2 thanh SSD 1TB chính hãng TTG Shop (3.890.000đ x 2 = 7.780.000đ) bảo đảm lưu trữ liên tục 24/7 và độ bền tối đa.\n"
         "• Vì sao KHÔNG dùng đầu ghi NVR: Đầu ghi mã hóa ổ cứng theo định dạng riêng của hãng, mỗi lần muốn lấy dữ liệu train AI phải cắm USB xuất từng ngày cực kỳ thủ công và mất thời gian.\n"
         "• Vì sao KHÔNG dùng Cloud: 4 camera 4MP sinh ra ~85GB video/ngày, gói lưu trữ cloud 7 ngày cực kỳ đắt đỏ và yêu cầu đường truyền cáp quang tốc độ cao liên tục (chuồng trại không đáp ứng được)."),

        ("4. Tại sao ghi hình qua Mạng LAN nội bộ mà KHÔNG dùng 4G?",
         "• Vì sao chọn LAN nội bộ: Tín hiệu video đi thẳng từ Camera qua Switch vào PC, không đi ra ngoài Internet. Tốc độ gigabit ổn định 100%, 0% chi phí 4G.\n"
         "• Router Teltonika RUT200 (Có sẵn): Đã có sẵn thiết bị, dùng để phát WiFi tại chuồng cho điện thoại kỹ thuật viên kiểm tra góc máy khi lắp đặt, hoặc cắm SIM 4G khi cần mở VPN xem từ xa.")
    ]

    for r_title, r_desc in reasons:
        p_r = doc.add_paragraph()
        p_r.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p_r.paragraph_format.space_after = Pt(4)
        p_r.paragraph_format.line_spacing = 1.2
        r_t = p_r.add_run(r_title + "\n")
        r_t.font.bold = True
        r_t.font.name = "Times New Roman"
        r_t.font.size = Pt(11.5)
        r_t.font.color.rgb = RGBColor(30, 41, 59)
        
        r_d = p_r.add_run(r_desc)
        r_d.font.name = "Times New Roman"
        r_d.font.size = Pt(11)

    # IV. KẾ HOẠCH TRIỂN KHAI VÀ BÀN GIAO TRONG 1 NGÀY
    add_heading_1("IV. KẾ HOẠCH THI CÔNG & BÀN GIAO DATA TRONG 1 NGÀY")
    
    steps = [
        ("Buổi Sáng (08:00 - 11:30)", "Gá 4 camera lên 4 góc chuồng, kéo dây Cat6 về phòng máy", 
         "Khoan giá đỡ kim loại chắc chắn tại 4 góc máng ăn, khu nằm, cổng chuồng. Luồn dây Cat6 trong ống ruột gà chống chuột, bấm hạt mạng RJ45 chống nhiễu."),
        ("Đầu Giờ Chiều (13:30 - 15:30)", "Cấu hình IP tĩnh & Kết nối luồng RTSP", 
         "Cắm cáp vào Switch PoE TP-Link. Đặt dải IP tĩnh 192.168.1.61 - 192.168.1.64. Router RUT200 phát WiFi nội bộ để kỹ sư cầm điện thoại cân chỉnh góc nhìn 104° bao quát toàn chuồng."),
        ("Cuối Buổi Chiều (15:30 - 17:30)", "Kích hoạt Script Python ghi hình 24/7 vào 2x SSD 1TB", 
         "Chạy file bat tự động gọi FFmpeg stream copy vào SSD. Kiểm tra độ ổn định, kiểm tra CPU tải nhẹ ~2%, không rớt khung hình."),
        ("Sau 7 Ngày", "Nghiệm thu trọn vẹn Dataset huấn luyện AI", 
         "Toàn bộ video 7 ngày (~600GB) đã nằm sẵn trên 2 ổ SSD dưới dạng MP4 cắt theo mốc 15 phút. Tiến hành trích xuất khung hình và gán nhãn ngay.")
    ]

    for st_time, st_title, st_desc in steps:
        p_s = doc.add_paragraph()
        p_s.paragraph_format.space_after = Pt(4)
        p_s.paragraph_format.line_spacing = 1.15
        
        r_time = p_s.add_run(f"• {st_time}: ")
        r_time.font.bold = True
        r_time.font.name = "Times New Roman"
        r_time.font.size = Pt(11.5)
        r_time.font.color.rgb = RGBColor(2, 132, 199)
        
        r_st = p_s.add_run(f"{st_title}\n")
        r_st.font.bold = True
        r_st.font.name = "Times New Roman"
        r_st.font.size = Pt(11)
        
        desc_r = p_s.add_run(f"  {st_desc}")
        desc_r.font.name = "Times New Roman"
        desc_r.font.size = Pt(11)

    candidate_paths = [
        r"d:/DU_AN_DAT/cow-monitoring/docs/Bao_Cao_Ke_Hoach_Setup_Camera_Thu_Thap_Data_Bo_v4.docx",
        r"d:/DU_AN_DAT/cow-monitoring/docs/Bao_Cao_Ke_Hoach_Setup_Camera_Thu_Thap_Data_Bo_v3.docx",
        r"d:/DU_AN_DAT/cow-monitoring/docs/Bao_Cao_Ke_Hoach_Setup_Camera_Thu_Thap_Data_Bo_v2.docx",
        r"d:/DU_AN_DAT/cow-monitoring/docs/Bao_Cao_Ke_Hoach_Setup_Camera_Thu_Thap_Data_Bo.docx"
    ]
    saved_paths = []
    for p in candidate_paths:
        try:
            doc.save(p)
            saved_paths.append(p)
            print("Word Report saved successfully at:", p)
        except PermissionError:
            print("File is open/locked, skipping:", p)

    return saved_paths[0] if saved_paths else None

if __name__ == "__main__":
    generate_word_report()
