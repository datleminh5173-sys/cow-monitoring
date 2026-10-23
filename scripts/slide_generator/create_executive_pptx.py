import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN

# Design Tokens: Dark-Matte Industrial Obsidian Aesthetic (Strictly sharp edges, no bubbly rounded corners)
C_BG = RGBColor(9, 11, 14)           # Obsidian matte background #090b0e
C_CARD_BG = RGBColor(16, 20, 26)      # Dark slate panel #10141a
C_CARD_BORDER = RGBColor(38, 48, 62)  # Sharp technical 1px border #26303e
C_TEXT_WHITE = RGBColor(245, 247, 250)
C_TEXT_MUTED = RGBColor(148, 163, 184)
C_ACCENT_BLUE = RGBColor(59, 130, 246)
C_ACCENT_CYAN = RGBColor(6, 182, 212)
C_ALERT_ORANGE = RGBColor(249, 115, 22)
C_SUCCESS_GREEN = RGBColor(34, 197, 94)

LOGO_PATH = r"D:\DU_AN_DAT\cow-monitoring\docs\logo-sumo.png"
ASSETS_DIR = r"D:\DU_AN_DAT\cow-monitoring\docs\assets"
EXTRACTED_DIR = r"D:\DU_AN_DAT\cow-monitoring\extracted_media"
APP_MEDIA_DIR = r"D:\DU_AN_DAT\cow-monitoring\presentation-app\public\media"
BARN_VIDEOS_DIR = r"D:\DU_AN_DAT\cow-monitoring\docs\video không tag\12_zenodo_barn_overhead"
POSTERS_DIR = r"D:\DU_AN_DAT\cow-monitoring\docs\assets\posters"

def create_master_slide_deck():
    prs = Presentation()
    prs.slide_width = Inches(16)
    prs.slide_height = Inches(9)
    blank_layout = prs.slide_layouts[6]

    def set_background(slide):
        background = slide.background
        fill = background.fill
        fill.solid()
        fill.fore_color.rgb = C_BG

    def add_header(slide, title, category="TH TRUE MILK × SUMO AI MONITORING", subtitle=""):
        # Header Category Badge
        badge_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.35), Inches(11), Inches(0.35))
        tf_b = badge_box.text_frame
        p_b = tf_b.paragraphs[0]
        p_b.text = f"[ {category.upper()} ]"
        p_b.font.size = Pt(11)
        p_b.font.bold = True
        p_b.font.color.rgb = C_ACCENT_CYAN

        # Title
        title_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.7), Inches(12.5), Inches(0.8))
        tf_t = title_box.text_frame
        tf_t.word_wrap = True
        p_t = tf_t.paragraphs[0]
        p_t.text = title
        p_t.font.size = Pt(25)
        p_t.font.bold = True
        p_t.font.color.rgb = C_TEXT_WHITE

        # Subtitle
        if subtitle:
            p_sub = tf_t.add_paragraph()
            p_sub.text = subtitle
            p_sub.font.size = Pt(13)
            p_sub.font.color.rgb = C_TEXT_MUTED
            p_sub.space_before = Pt(3)

        # Subtle technical divider line
        line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), Inches(1.65), Inches(14.4), Inches(0.02))
        line.fill.solid()
        line.fill.fore_color.rgb = RGBColor(30, 41, 59)
        line.line.fill.background()

        # Logo Sumo in top-right
        if os.path.exists(LOGO_PATH):
            slide.shapes.add_picture(LOGO_PATH, Inches(13.8), Inches(0.35), width=Inches(1.4))

    def add_card(slide, left, top, width, height, title="", items=None, accent_color=None, font_size=12.5):
        # Sharp rectangular panel
        rect = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(height))
        rect.fill.solid()
        rect.fill.fore_color.rgb = C_CARD_BG
        rect.line.color.rgb = accent_color if accent_color else C_CARD_BORDER
        rect.line.width = Pt(1)

        tx_box = slide.shapes.add_textbox(Inches(left + 0.2), Inches(top + 0.2), Inches(width - 0.4), Inches(height - 0.4))
        tf = tx_box.text_frame
        tf.word_wrap = True

        if title:
            p_t = tf.paragraphs[0]
            p_t.text = title
            p_t.font.size = Pt(15)
            p_t.font.bold = True
            p_t.font.color.rgb = accent_color if accent_color else C_TEXT_WHITE
            p_t.space_after = Pt(8)

        if items:
            for idx, item in enumerate(items):
                p = tf.add_paragraph() if (title or idx > 0) else tf.paragraphs[0]
                p.text = item
                p.font.size = Pt(font_size)
                p.font.color.rgb = C_TEXT_MUTED
                p.space_after = Pt(6)
        return tx_box

    def add_stat_card(slide, left, top, width, height, val, label, sub=""):
        rect = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(height))
        rect.fill.solid()
        rect.fill.fore_color.rgb = C_CARD_BG
        rect.line.color.rgb = C_CARD_BORDER
        rect.line.width = Pt(1)

        tx_box = slide.shapes.add_textbox(Inches(left + 0.15), Inches(top + 0.15), Inches(width - 0.3), Inches(height - 0.3))
        tf = tx_box.text_frame
        p_val = tf.paragraphs[0]
        p_val.text = val
        p_val.font.size = Pt(26)
        p_val.font.bold = True
        p_val.font.color.rgb = C_TEXT_WHITE

        p_lbl = tf.add_paragraph()
        p_lbl.text = label
        p_lbl.font.size = Pt(11)
        p_lbl.font.bold = True
        p_lbl.font.color.rgb = C_ACCENT_CYAN
        p_lbl.space_before = Pt(3)

        if sub:
            p_sub = tf.add_paragraph()
            p_sub.text = sub
            p_sub.font.size = Pt(10)
            p_sub.font.color.rgb = C_TEXT_MUTED

    # =========================================================================
    # SLIDE 1: EXECUTIVE COVER
    # =========================================================================
    s1 = prs.slides.add_slide(blank_layout)
    set_background(s1)
    bg_img = os.path.join(ASSETS_DIR, "cow_farm_background_1791598420978.jpg")
    if os.path.exists(bg_img):
        s1.shapes.add_picture(bg_img, Inches(0), Inches(0), width=Inches(16), height=Inches(9))

    # Dark atmospheric mask
    mask = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(16), Inches(9))
    mask.fill.solid()
    mask.fill.fore_color.rgb = RGBColor(6, 8, 12)
    mask.line.fill.background()

    if os.path.exists(LOGO_PATH):
        s1.shapes.add_picture(LOGO_PATH, Inches(0.8), Inches(0.8), width=Inches(2.6))

    tb1_b = s1.shapes.add_textbox(Inches(0.8), Inches(2.6), Inches(12), Inches(0.5))
    p1_b = tb1_b.text_frame.paragraphs[0]
    p1_b.text = "CHIẾN LƯỢC CHUYỂN ĐỔI SỐ NÔNG NGHIỆP CÔNG NGHỆ CAO"
    p1_b.font.size = Pt(14)
    p1_b.font.bold = True
    p1_b.font.color.rgb = C_ACCENT_CYAN

    tb1 = s1.shapes.add_textbox(Inches(0.8), Inches(3.1), Inches(14.4), Inches(2.5))
    p1 = tb1.text_frame.paragraphs[0]
    p1.text = "HỆ THỐNG GIÁM SÁT ĐÀN BÒ & MÁNG ĂN\nBẰNG TRÍ TUỆ NHÂN TẠO THỜI GIAN THỰC"
    p1.font.size = Pt(38)
    p1.font.bold = True
    p1.font.color.rgb = C_TEXT_WHITE

    p1_sub = tb1.text_frame.add_paragraph()
    p1_sub.text = "Báo cáo năng lực dự án đã triển khai, 8 mô-đun nhận diện cốt lõi & lộ trình nâng cấp toàn diện cho Tập đoàn TH True Milk"
    p1_sub.font.size = Pt(17)
    p1_sub.font.color.rgb = C_TEXT_MUTED
    p1_sub.space_before = Pt(12)

    stats1 = [
        ("70,000+", "QUY MÔ ĐÀN BÒ", "Cụm Đại trang trại Nghĩa Đàn"),
        ("1,000+", "CHUỒNG TRẠI", "Giám sát tập trung đa điểm"),
        ("85.44 kg/m³", "ĐO THỨC ĂN TMR", "Thuật toán 3D AI-GOKE V6"),
        ("< 2 Giờ", "CẢNH BÁO SỚM", "Phát hiện khập khiễng & sốt")
    ]
    for i, (v, l, s) in enumerate(stats1):
        add_stat_card(s1, 0.8 + i * 3.65, 6.7, 3.45, 1.6, v, l, s)

    # =========================================================================
    # SLIDE 2: BỐI CẢNH & THÁCH THỨC VẬN HÀNH TH TRUE MILK
    # =========================================================================
    s2 = prs.slides.add_slide(blank_layout)
    set_background(s2)
    add_header(s2, "1. Bối Cảnh & Thách Thức Vận Hành Tại Đại Trang Trại Nghĩa Đàn",
               subtitle="Quy mô siêu đại trang trại đòi hỏi lời giải công nghệ đột phá thay thế cho quan sát thủ công")

    add_card(s2, 0.8, 1.9, 4.6, 6.4, "QUY MÔ SIÊU ĐẠI TRANG TRẠI", [
        "• Quần thể > 70.000 bò sữa cao sản phân bổ trên diện tích hàng ngàn hecta.",
        "• Hơn 1.000 ô chuồng trại vận hành liên tục 24/7.",
        "• Mỗi công nhân hiện phải phụ trách hàng trăm cá thể, việc quan sát bằng mắt thường không thể bao quát toàn diện.",
        "• Nhu cầu cấp thiết: Chuyển dịch từ quản lý thụ động sang giám sát tự động hóa bằng AI Computer Vision."
    ], C_ACCENT_BLUE)

    add_card(s2, 5.7, 1.9, 4.6, 6.4, "GÁNH NẶNG CHI PHÍ THỨC ĂN (TMR)", [
        "• Thức ăn phối trộn (TMR) chiếm tới 65% - 70% tổng chi phí vận hành trang trại.",
        "• Tình trạng phân bố cỏ không đều: Chỗ thiếu cỏ khiến bò đói, chỗ thừa cỏ bị ôi thiu gây lãng phí hàng trăm triệu đồng/ngày.",
        "• Thiếu dữ liệu định lượng chính xác: Trọng lượng cỏ thực tế tại từng mét máng không được cập nhật theo thời gian thực.",
        "• Khó tối ưu lịch trình xe rải cỏ và robot cào cỏ tự động."
    ], C_ALERT_ORANGE)

    add_card(s2, 10.6, 1.9, 4.6, 6.4, "RỦI RO BỆNH TẬT & QUÈ CHÂN", [
        "• Bệnh viêm móng / què chân (Lameness) gây sụt giảm 15% - 25% sản lượng sữa mỗi cá thể.",
        "• Phát hiện trễ khi bò đã nằm liệt dẫn đến chi phí điều trị đắt đỏ và nguy cơ loại thải sớm.",
        "• Stress nhiệt vào mùa nóng miền Trung làm giảm tỷ lệ thụ thai và năng suất sữa.",
        "• Yêu cầu: Cảnh báo sớm ngay từ giai đoạn 1-2 của dáng đi trước khi biểu hiện rõ rệt."
    ], C_ALERT_ORANGE)

    # =========================================================================
    # SLIDE 3: HỒ SƠ NĂNG LỰC ĐƠN VỊ PHÁT TRIỂN (SUMO SOLUTIONS)
    # =========================================================================
    s3 = prs.slides.add_slide(blank_layout)
    set_background(s3)
    add_header(s3, "2. Đơn Vị Phát Triển: CÔNG TY TNHH SUMO SOLUTIONS VIỆT NAM",
               category="TH TRUE MILK × SUMO SOLUTIONS VIETNAM (SUMO LaB)",
               subtitle="Đơn vị tiên phong làm chủ công nghệ AI Computer Vision & Robotics Nông nghiệp Công nghệ cao tại Việt Nam")

    # Left Column: Năng lực cốt lõi & Tiền thân R&D
    add_card(s3, 0.8, 1.85, 8.8, 4.75, "NĂNG LỰC CỐT LÕI & NỀN TẢNG R&D (SUMO LaB)", [
        "• Tiền thân & Kinh nghiệm: Doanh nghiệp công nghệ thành lập bởi đội ngũ kỹ sư và nhà khoa học có hơn 12 năm kinh nghiệm thực hiện các dự án nghiên cứu & ứng dụng AI - Robotics tại Việt Nam và quốc tế.",
        "• 100% Làm chủ công nghệ lõi: Tự chủ hoàn toàn pipeline từ thiết kế giải thuật học sâu (Deep Learning: YOLOv8, Pose Skeleton, 3D Mesh) đến vi xử lý tính toán biên (Nvidia Jetson Orin).",
        "• Hệ sinh thái công nghệ kép: Kết hợp đồng bộ giữa Thiết bị bay/Robotics không người lái (UAV) và Thị giác máy tính (AI) phục vụ giám sát đại trang trại quy mô công nghiệp.",
        "• Trang thiết bị & Đo đạc chuẩn mực: Sở hữu hệ thống cảm biến quang học 8K, camera nhiệt hồng ngoại radiometric FLIR và định vị vệ tinh RTK/PPK đạt độ chính xác milimet.",
        "• Pháp nhân & Trụ sở: CÔNG TY TNHH SUMO SOLUTIONS VIỆT NAM (Trụ sở chính: TP. Hồ Chí Minh & Chi nhánh Hà Nội) | Website chính thức: sumosolutions.vn"
    ], C_ACCENT_BLUE, font_size=12)

    # Right Column: Ảnh thực địa đội ngũ kỹ sư Sumo
    sumo_team_img = os.path.join(ASSETS_DIR, "sumo_company", "sumo_team_field.jpg")
    if os.path.exists(sumo_team_img):
        # Image box container with sharp border
        img_rect = s3.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(9.8), Inches(1.85), Inches(5.4), Inches(3.35))
        img_rect.fill.solid()
        img_rect.fill.fore_color.rgb = C_CARD_BG
        img_rect.line.color.rgb = C_CARD_BORDER
        img_rect.line.width = Pt(1)
        s3.shapes.add_picture(sumo_team_img, Inches(9.8), Inches(1.85), width=Inches(5.4), height=Inches(3.35))

    # Caption / Field credentials card under the picture
    add_card(s3, 9.8, 5.30, 5.4, 1.30, "ĐỘI NGŨ KỸ SƯ THỰC ĐỊA & HẠ TẦNG TRIỂN KHAI", [
        "• Kỹ sư hiện trường có chứng chỉ vận hành UAV & đo đạc trắc địa công nghiệp.",
        "• Dày dặn kinh nghiệm bay quét 3D địa hình và tối ưu góc camera chuồng trại thực tế.",
        "• Làm chủ triển khai Edge AI bền bỉ trong môi trường nhiệt độ, bụi bẩn khắc nghiệt."
    ], C_ACCENT_CYAN, font_size=11)

    # Bottom Row: 4 Thẻ Thống Kê & Chỉ Số Năng Lực
    add_stat_card(s3, 0.8, 6.8, 3.45, 1.6, "> 12 NĂM", "KINH NGHIỆM R&D", "Đội ngũ chuyên gia AI & Robotics hàng đầu")
    add_stat_card(s3, 4.45, 6.8, 3.45, 1.6, "100% LÀM CHỦ", "THUẬT TOÁN & PHẦN CỨNG", "Không phụ thuộc bên thứ ba, bảo mật dữ liệu tuyệt đối")
    add_stat_card(s3, 8.1, 6.8, 3.45, 1.6, "MILIMET", "ĐỘ CHÍNH XÁC ĐO ĐẠC", "Hệ thống RTK/PPK & cảm biến công nghiệp cao cấp")
    add_stat_card(s3, 11.75, 6.8, 3.45, 1.6, "EDGE AI 24/7", "TRIỂN KHAI BIÊN ON-PREMISE", "Xử lý tức thời tại chuồng trại, vận hành không cần Internet")

    # =========================================================================
    # SLIDE 4: PHẦN 1 - DỮ LIỆU ĐÃ LÀM ĐƯỢC
    # =========================================================================
    s4 = prs.slides.add_slide(blank_layout)
    set_background(s4)
    add_header(s4, "3. [Đã Làm Được] Dữ Liệu Huấn Luyện Độc Quyền & Tiêu Chuẩn Khắt Khe",
               subtitle="Bộ dữ liệu thực tế khổng lồ được chuẩn hóa và kiểm tra loại bỏ hoàn toàn hiện tượng rò rỉ dữ liệu")

    add_card(s4, 0.8, 1.9, 7.0, 6.4, "BỘ DỮ LIỆU ACTIVE CHUẨN XÁC", [
        "• 22.258 Hình ảnh độ phân giải cao được thẩm định gắt gao.",
        "• 213.842 Bounding box nhãn cá thể 'cow' chuẩn hóa tọa độ.",
        "• 947 Video gốc bao phủ mọi điều kiện thực địa (nắng gắt, ban đêm, phun sương, góc quay dốc).",
        "• Stage 3 Pose: 3 schema giải phẫu chuyên biệt:",
        "    - cow16: 4.266 ảnh gán nhãn 16 khớp chuẩn.",
        "    - cow17: 200 ảnh cấu hình mở rộng cổ và khớp háng.",
        "    - cow20: 199 ảnh chi tiết các đốt móng chân.",
        "• Nguyên tắc chống rò rỉ: Tách biệt hoàn toàn video giữa tập Train, Val và Test theo từng cụm chuồng trại."
    ], C_ACCENT_BLUE)

    add_stat_card(s4, 8.2, 1.9, 3.4, 1.9, "22,258", "ẢNH ACTIVE TRAIN", "Gán nhãn chuyên sâu")
    add_stat_card(s4, 11.8, 1.9, 3.4, 1.9, "213,842", "BOUNDING BOXES", "Mật độ cao, đa góc nhìn")
    add_stat_card(s4, 8.2, 4.0, 3.4, 1.9, "947", "VIDEO NGUỒN", "Chuồng trại Nghĩa Đàn")
    add_stat_card(s4, 11.8, 4.0, 3.4, 1.9, "100%", "ZERO LEAKAGE", "Chia tách chặt chẽ theo cụm")

    add_card(s4, 8.2, 6.1, 7.0, 2.2, "KIỂM ĐỊNH MÔ HÌNH CHUẨN MỰC", [
        "• Đã thanh lọc toàn bộ dữ liệu legacy không đạt chuẩn chất lượng.",
        "• Quản lý chặt chẽ checkpoint mô hình và siêu tham số huấn luyện.",
        "• Pipeline tự động hóa hoàn toàn việc kiểm tra nhãn trước khi đưa vào huấn luyện."
    ], C_SUCCESS_GREEN)

    # =========================================================================
    # SLIDE 5: PHẦN 1 - NĂNG LỰC MÔ HÌNH ĐÃ HUẤN LUYỆN
    # =========================================================================
    s5 = prs.slides.add_slide(blank_layout)
    set_background(s5)
    add_header(s5, "4. [Đã Làm Được] Năng Lực Mô Hình & Kiến Trúc Pipeline AI Đa Tầng",
               subtitle="Đường ống xử lý khép kín đạt tốc độ >30 FPS trên phần cứng tính toán biên tại chuồng trại")

    stages_info = [
        ("STAGE 1: DETECTION", "Phát Hiện Cá Thể", "Mô hình YOLOv8/v11 tích hợp khối CBAM phát hiện bò chính xác trong chuồng đông đúc, thiếu sáng."),
        ("STAGE 2: TRACKING", "Bám Vết Liên Tục", "Thuật toán ByteTrack & BoT-SORT gán ID duy nhất, có cơ chế Anti-jump chống nhảy mã khi bò đi qua nhau."),
        ("STAGE 3: POSE SKELETON", "Ước Lượng Khung Xương", "Trích xuất 16/17/20 điểm then chốt của cơ thể bò: sống lưng, hông, 4 khớp chân, cổ, đầu."),
        ("STAGE 4: DIAGNOSTICS & TMR", "Chẩn Đoán Bệnh & Thức Ăn", "Phân tích dáng đi phát hiện què (Lameness), đo độ cong sống lưng và tính toán thể tích máng cỏ 3D.")
    ]
    for idx, (stg, sub, desc) in enumerate(stages_info):
        add_card(s5, 0.8 + idx * 3.65, 1.9, 3.45, 3.9, stg, [f"Chức năng: {sub}", "", desc], C_ACCENT_BLUE if idx < 3 else C_SUCCESS_GREEN)

    arch_img = os.path.join(APP_MEDIA_DIR, "so_do_ket_noi_thiet_bi.png")
    if os.path.exists(arch_img):
        s5.shapes.add_picture(arch_img, Inches(0.8), Inches(6.0), width=Inches(14.4), height=Inches(2.3))

    # =========================================================================
    # SLIDE 6: PHẦN 1 - KẾT QUẢ THỰC NGHIỆM THUẬT TOÁN 3D AI-GOKE
    # =========================================================================
    s6 = prs.slides.add_slide(blank_layout)
    set_background(s6)
    add_header(s6, "5. [Đã Làm Được] Kết Quả Thực Nghiệm Thuật Toán Quang Học 3D AI-GOKE",
               subtitle="Kiểm định thuật toán trên nền tảng Windows / Jetson V6 qua các kịch bản khoảng cách 1m, 1.5m, 2m")

    add_stat_card(s6, 0.8, 1.9, 3.4, 2.0, "85.44 kg/m³", "TỶ TRỌNG ĐO (1.5m - 2m)", "Sai số thực nghiệm < 3.2%")
    add_stat_card(s6, 4.4, 1.9, 3.4, 2.0, "32.45 kg", "KHỐI LƯỢNG THỰC TẾ", "Kịch bản khoảng cách 1.5m / 2m")
    add_stat_card(s6, 8.0, 1.9, 3.4, 2.0, "31.32 kg/m³", "TỶ TRỌNG ĐO (1.0m)", "Sai số thực nghiệm < 2.8%")
    add_stat_card(s6, 11.6, 1.9, 3.4, 2.0, "11.10 kg", "KHỐI LƯỢNG THỰC TẾ", "Kịch bản khoảng cách 1.0m")

    add_card(s6, 0.8, 4.2, 7.0, 4.1, "PHÂN TÍCH KẾT QUẢ THỰC ĐỊA", [
        "• Thử nghiệm đa kịch bản: Đo đạc cả trong nhà (Indoor) và ngoài trời (Outdoor) dưới ánh sáng mặt trời thay đổi.",
        "• Độ ổn định của thuật toán Jetson V6: Khả năng tái tạo biên dạng cỏ đạt độ tương quan R² = 0.96 với cân trọng lượng vật lý.",
        "• Hiệu chuẩn theo loại thức ăn: Hệ số tỷ trọng được lưu cấu hình theo từng mẻ trộn TMR (độ ẩm 45% - 55%).",
        "• Ý nghĩa trực tiếp với TH True Milk: Biết chính xác bò đã ăn bao nhiêu kg tại từng mét chuồng theo từng giờ."
    ], C_SUCCESS_GREEN)

    ai_goke_scen = os.path.join(EXTRACTED_DIR, "slide13_25.png")
    if os.path.exists(ai_goke_scen):
        s6.shapes.add_picture(ai_goke_scen, Inches(8.2), Inches(4.2), width=Inches(7.0), height=Inches(4.1))

    # =========================================================================
    # SLIDE 7: PHẦN 2 - TỔNG QUAN 8 CHỨC NĂNG NHẬN DIỆN
    # =========================================================================
    s7 = prs.slides.add_slide(blank_layout)
    set_background(s7)
    add_header(s7, "6. [Chức Năng Hiện Hữu] Danh Mục 8 Chức Năng Nhận Diện Thị Giác Cốt Lõi",
               subtitle="Hệ sinh thái 8 mô hình AI bao quát trọn vẹn từ quản lý cá thể, giám sát hành vi đến kiểm soát máng ăn")

    feat_grid = [
        ("1. NHẬN DIỆN BÒ (YOLO)", "Phát hiện vị trí mọi cá thể bò trong chuồng với độ tin cậy >95%."),
        ("2. ĐỌC THẺ TAI (OCR)", "Tự động zoom nhận diện và đọc mã số thẻ tai màu vàng trên tai bò."),
        ("3. KHUNG XƯƠNG (POSE)", "Trích xuất 16-20 điểm mốc giải phẫu học cơ thể bò ở tốc độ 25 FPS."),
        ("4. HÀNH VI SINH HỌC", "Phân loại 4 trạng thái cốt lõi: Đứng ăn, Uống nước, Nằm nhai lại, Đứng."),
        ("5. CHẨN ĐOÁN QUÈ CHÂN", "Đo độ gù sống lưng (Back Arch Index) cảnh báo viêm móng từ Bậc 2 sớm 7-10 ngày."),
        ("6. ĐỊNH VỊ MÁNG ĂN", "Nhận diện tọa độ hình học 2 mép máng và lòng máng ăn trong chuồng."),
        ("7. PHÂN ĐOẠN CỎ TMR", "Bóc tách lớp cỏ thực tế trong lòng máng để tính thể tích và hao hụt."),
        ("8. VÙNG CẠN CỎ & TIẾP CẬN", "Phát hiện ô máng hết cỏ hoặc cỏ bị đẩy ra xa tầm với để điều phối robot.")
    ]
    for idx, (ftitle, fdesc) in enumerate(feat_grid):
        row = idx // 4
        col = idx % 4
        add_card(s7, 0.8 + col * 3.65, 1.9 + row * 3.3, 3.45, 3.1, ftitle, [fdesc], C_ACCENT_BLUE if idx < 4 else C_SUCCESS_GREEN)

    # =========================================================================
    # SLIDE 8: CHỨC NĂNG 1 & 2 - PHÁT HIỆN BÒ & ĐỌC THẺ TAI (REAL VIDEO + POSTER)
    # =========================================================================
    s8 = prs.slides.add_slide(blank_layout)
    set_background(s8)
    add_header(s8, "7. [Chức Năng 1 & 2] Phát Hiện Cá Thể Bò & Đọc Mã Số Thẻ Tai Tự Động",
               subtitle="Định vị chính xác từng cá thể trong đàn và liên kết số hiệu cá thể vào hệ thống dữ liệu số")

    add_card(s8, 0.8, 1.9, 9.2, 6.4, "CHỨC NĂNG 1 & 2: DETECTION & OCR TỰ ĐỘNG", [
        "1. NHẬN DIỆN BÒ THỜI GIAN THỰC (COW DETECTION ENGINE):",
        "• Model: YOLO26m Master Detection Engine tích hợp khối chú ý CBAM.",
        "• Độ chính xác mAP@50 đạt 94.8% với độ trễ cực thấp: 8.4 ms trên GPU biên.",
        "• Lọc sạch trùng lặp, bám dính chắc chắn kể cả khi bò cúi đầu ăn hoặc nằm sát chấn song sắt.",
        "• Đếm chính xác số lượng cá thể hiện diện theo từng ô chuồng trại.",
        "",
        "2. ĐỌC THẺ TAI TỰ ĐỘNG (DIGITAL EAR-TAG CRNN-OCR):",
        "• Kiến trúc mạng nơ-ron: CRNN-BLSTM-CTC chuyên dụng cho nông nghiệp.",
        "• Độ chính xác nhận diện mã số: 96.8% (Đã kiểm nghiệm với mã thẻ TH-68047).",
        "• Tự động neo vùng quét Anchor Box quanh đầu và tai bò, triệt tiêu rung lắc.",
        "• Kết nối Digital Twin: Tự động tải hồ sơ tiêm chủng, lịch sử sữa và nhóm chuồng."
    ], C_ACCENT_BLUE)

    vid_detect = os.path.join(BARN_VIDEOS_DIR, "01_detect", "detect.mp4")
    poster_detect = os.path.join(POSTERS_DIR, "detect.jpg")
    if os.path.exists(vid_detect):
        try:
            s8.shapes.add_movie(vid_detect, Inches(10.4), Inches(1.85), Inches(4.8), Inches(6.4),
                                poster_frame_image=poster_detect if os.path.exists(poster_detect) else None,
                                mime_type="video/mp4")
        except Exception:
            if os.path.exists(poster_detect):
                s8.shapes.add_picture(poster_detect, Inches(10.4), Inches(1.85), width=Inches(4.8), height=Inches(6.4))
    elif os.path.exists(poster_detect):
        s8.shapes.add_picture(poster_detect, Inches(10.4), Inches(1.85), width=Inches(4.8), height=Inches(6.4))

    # =========================================================================
    # SLIDE 9: CHỨC NĂNG 3 & 4 - KHUNG XƯƠNG POSE & HÀNH VI (REAL VIDEO + POSTER)
    # =========================================================================
    s9 = prs.slides.add_slide(blank_layout)
    set_background(s9)
    add_header(s9, "8. [Chức Năng 3 & 4] Khung Xương Tư Thế (Pose) & Phân Tích Hành Vi Sinh Học",
               subtitle="Số hóa chuyển động cơ thể bò thành 16-20 điểm mốc và phân loại tự động 4 hành vi cốt lõi")

    add_card(s9, 0.8, 1.9, 9.2, 6.4, "CHỨC NĂNG 3 & 4: POSE 16 KEYPOINTS & BEHAVIOR", [
        "3. ƯỚC LƯỢNG KHUNG XƯƠNG GIẢI PHẪU HỌC (ANATOMICAL POSE):",
        "• Model: YOLO26m-Pose Master V8.8.3 với mAP@50-Pose đạt đỉnh 97.2%.",
        "• Bắt trọn 16 điểm khớp sinh học: Đường trục sống lưng, xương chậu, 4 khớp chân, cổ, đầu.",
        "• Phân tích động học cột sống và tư thế nằm/đứng với độ phân giải cao 1944×2592.",
        "• Độ ổn định khung hình cao, không bị đứt gãy khớp khi bò che khuất nhau.",
        "",
        "4. PHÂN TÍCH HÀNH VI SINH HOẠT 24/7 (TIME BUDGET & COMFORT INDEX):",
        "• Phân loại tự động 4 trạng thái: Đứng ăn cỏ, Uống nước, Nằm nhai lại, Di chuyển.",
        "• Tính toán chỉ số thoải mái đàn bò (Cow Comfort Index) đạt chuẩn >95%.",
        "• Giám sát thời gian nằm nhai lại chuẩn: Báo động ngay nếu bò nhai lại < 8 tiếng/ngày.",
        "• Phát hiện sớm bò sốt, mệt mỏi, bỏ ăn trước khi có biểu hiện suy kiệt ra bên ngoài."
    ], C_ACCENT_BLUE)

    vid_pose = os.path.join(BARN_VIDEOS_DIR, "02_pose", "pose.mp4")
    poster_pose = os.path.join(POSTERS_DIR, "pose.jpg")
    if os.path.exists(vid_pose):
        try:
            s9.shapes.add_movie(vid_pose, Inches(10.4), Inches(1.85), Inches(4.8), Inches(6.4),
                                poster_frame_image=poster_pose if os.path.exists(poster_pose) else None,
                                mime_type="video/mp4")
        except Exception:
            if os.path.exists(poster_pose):
                s9.shapes.add_picture(poster_pose, Inches(10.4), Inches(1.85), width=Inches(4.8), height=Inches(6.4))
    elif os.path.exists(poster_pose):
        s9.shapes.add_picture(poster_pose, Inches(10.4), Inches(1.85), width=Inches(4.8), height=Inches(6.4))

    # =========================================================================
    # SLIDE 10: CHỨC NĂNG 5 - CHẨN ĐOÁN QUÈ CHÂN LAMENESS (REAL VIDEO + POSTER)
    # =========================================================================
    s10 = prs.slides.add_slide(blank_layout)
    set_background(s10)
    add_header(s10, "9. [Chức Năng 5] Chẩn Đoán Què Chân & Độ Cong Lưng Sớm (Lameness)",
               subtitle="Phát hiện tổn thương móng và bệnh lý vận động sớm trước 7-14 ngày theo thang chuẩn Sprecher Hoa Kỳ")

    add_card(s10, 0.8, 1.9, 9.2, 6.4, "CHỨC NĂNG 5: CHẨN ĐOÁN LÂM SÀNG TẬT QUÈ (SPRECHER SCALE)", [
        "• Cơ chế chẩn đoán độ vòm sống lưng (Back Arch Angle) & lệch sải bước:",
        "  - Điểm 0 (Sprecher 1): Bình thường, lưng thẳng hoàn toàn (Góc lưng 176.3°).",
        "  - Điểm 1 (Sprecher 2): Khập khiễng nhẹ, gù lưng nhẹ khi bước (Góc lưng 173.0°). CẢNH BÁO SỚM!",
        "  - Điểm 2 (Sprecher 3): Què rõ rệt, lưng gù cong cả khi đứng và nằm (Góc lưng 145.0°). BÁO ĐỘNG ĐỎ!",
        "• Đo độ bất đối xứng sải bước chân (Stride Asymmetry): Độ lệch chuẩn < 3.8% (Cân bằng).",
        "• Thời gian cảnh báo sớm: Phát hiện trước 7 - 14 ngày so với khi bò bị què nặng ra mắt thường.",
        "• Giá trị kinh tế trực tiếp cho Tập đoàn TH True Milk:",
        "  - Bảo toàn 1.5 - 2 lít sữa/con/ngày (bò què sụt giảm tới 20% sản lượng sữa).",
        "  - Giảm 65% chi phí tiêm thuốc thú y và gọt móng do can thiệp ngay ở Bậc 1-2."
    ], C_ALERT_ORANGE)

    vid_kham = os.path.join(BARN_VIDEOS_DIR, "06_kham_benh", "kham_benh.mp4")
    poster_kham = os.path.join(POSTERS_DIR, "kham_benh.jpg")
    if os.path.exists(vid_kham):
        try:
            s10.shapes.add_movie(vid_kham, Inches(10.4), Inches(1.85), Inches(4.8), Inches(6.4),
                                 poster_frame_image=poster_kham if os.path.exists(poster_kham) else None,
                                 mime_type="video/mp4")
        except Exception:
            if os.path.exists(poster_kham):
                s10.shapes.add_picture(poster_kham, Inches(10.4), Inches(1.85), width=Inches(4.8), height=Inches(6.4))
    elif os.path.exists(poster_kham):
        s10.shapes.add_picture(poster_kham, Inches(10.4), Inches(1.85), width=Inches(4.8), height=Inches(6.4))

    # =========================================================================
    # SLIDE 11: CHỨC NĂNG 6, 7 & 8 - HỆ THỐNG ĐA NHIỆM 4-TRONG-1 & PHÂN ĐOẠN
    # =========================================================================
    s11 = prs.slides.add_slide(blank_layout)
    set_background(s11)
    add_header(s11, "10. [Chức Năng 6, 7 & 8] Hệ Thống Đa Nhiệm 4-Trong-1 & Giám Sát Máng Cỏ",
               subtitle="Đồng thời Bounding Box + Khung xương 16 khớp + ID Tracking + Chẩn đoán sức khỏe ở 45 FPS")

    add_card(s11, 0.8, 1.9, 9.2, 6.4, "CHỨC NĂNG 6, 7 & 8: ALL-IN-ONE PIPELINE & MÁNG ĂN", [
        "• HỆ THỐNG ĐA NHIỆM TÍCH HỢP 4-TRONG-1 (ĐÃ KIỂM CHỨNG TRÊN EDGE JETSON):",
        "  - Xử lý đồng bộ 4 luồng AI: Bounding Box + Khung xương + ID Tracking + Bệnh lý.",
        "  - Tốc độ vượt trội: 45.0 FPS thực tế, không trễ, không xung đột tài nguyên.",
        "  - Phân loại trực tiếp sức khỏe từng cá thể: Khỏe mạnh (98pts) / Khập khiễng nhẹ (84pts).",
        "",
        "• PHÂN VÙNG THỂ TRẠNG & ĐA GIÁC TIẾP XÚC NỀN (INSTANCE SEGMENTATION):",
        "  - Tách lớp biên dạng cơ thể từng cá thể bò (mAP@50-Seg: 93.1%).",
        "  - Xác định đa giác tiếp đất móng chân (Hoof Footprint Hull) đánh giá diện tích tiếp xúc.",
        "",
        "• SỐ HÓA MÁNG CỎ TMR & ĐIỀU PHỐI CẢO CỎ TỰ ĐỘNG:",
        "  - Đo độ dày lớp cỏ, tích phân thể tích quang học 3D nhân tỷ trọng 85.44 kg/m³.",
        "  - Tự động phát hiện vùng cạn cỏ hoặc cỏ xa tầm với để điều xe cào cỏ đến tiếp cận."
    ], C_SUCCESS_GREEN)

    vid_4in1 = os.path.join(BARN_VIDEOS_DIR, "03_4_in_1", "4_in_1.mp4")
    poster_4in1 = os.path.join(POSTERS_DIR, "4_in_1.jpg")
    if os.path.exists(vid_4in1):
        try:
            s11.shapes.add_movie(vid_4in1, Inches(10.4), Inches(1.85), Inches(4.8), Inches(6.4),
                                 poster_frame_image=poster_4in1 if os.path.exists(poster_4in1) else None,
                                 mime_type="video/mp4")
        except Exception:
            if os.path.exists(poster_4in1):
                s11.shapes.add_picture(poster_4in1, Inches(10.4), Inches(1.85), width=Inches(4.8), height=Inches(6.4))
    elif os.path.exists(poster_4in1):
        s11.shapes.add_picture(poster_4in1, Inches(10.4), Inches(1.85), width=Inches(4.8), height=Inches(6.4))

    # =========================================================================
    # SLIDE 12: HỆ THỐNG TỰ ĐỘNG HÓA: AI SPRINKLER & ROBOT CÀO CỎ
    # =========================================================================
    s12 = prs.slides.add_slide(blank_layout)
    set_background(s12)
    add_header(s12, "11. Hệ Thống Tự Động Hóa: AI Sprinkler & Điều Phối Robot Cào Cỏ",
               subtitle="Kết hợp cảm biến IoT và camera AI để làm mát trúng đích và cơ giới hóa khâu phân phát thức ăn")

    add_card(s12, 0.8, 1.9, 8.8, 6.4, "HỆ THỐNG PHUN SƯƠNG THÔNG MINH & ROBOT CÀO CỎ", [
        "1. HỆ THỐNG PHUN SƯƠNG THÔNG MINH AI SPRINKLER (VIDEO DEMO THỰC ĐỊA):",
        "• Thách thức mùa hè Nghệ An: Nhiệt độ > 38°C kèm gió Lào gây stress nhiệt nghiêm trọng.",
        "• Cơ chế làm mát trúng đích bằng AI:",
        "    - Cảm biến IoT đo nhiệt ẩm liên tục, tính toán chỉ số THI (Temperature-Humidity Index).",
        "    - Camera AI nhận diện vị trí và số lượng bò thực tế dưới từng giàn phun sương.",
        "    - Chỉ kích hoạt van điện từ tại các khu vực đang CÓ BÒ ĐỨNG, ngắt van ở khu vực trống.",
        "• Tránh làm ướt thức ăn tại lòng máng gây nấm mốc và tránh lầy lội nền chuồng.",
        "• Tiết kiệm 40% lượng nước sạch và giảm 2 - 3°C nhiệt độ thân bò sau 5 phút.",
        "",
        "2. ĐIỀU HÀNH HẠM ĐỘI ROBOT CÀO CỎ TỰ HÀNH THEO NHU CẦU THỰC TẾ:",
        "• Camera AI phát hiện các khoảng trống (gaps) nơi bò đã ăn hết cỏ sát mép máng.",
        "• Tự động gửi lệnh qua sóng RF/WiFi kích hoạt Robot xuất phát cào dồn cỏ.",
        "• Kích thích bò ăn nhiều hơn 5-8%, tăng lượng vật chất khô và đẩy mạnh sản lượng sữa.",
        "• Giảm 75% thời gian công nhân phải đi tuần tra máng cỏ thủ công."
    ], C_ACCENT_BLUE)

    vid_sprinkler = os.path.join(APP_MEDIA_DIR, "media1.mp4")
    poster_sprinkler = os.path.join(ASSETS_DIR, "test_frames", "media1.jpg")
    if os.path.exists(vid_sprinkler):
        try:
            s12.shapes.add_movie(vid_sprinkler, Inches(10.0), Inches(1.9), Inches(5.2), Inches(6.4),
                                 poster_frame_image=poster_sprinkler if os.path.exists(poster_sprinkler) else None,
                                 mime_type="video/mp4")
        except Exception:
            if os.path.exists(poster_sprinkler):
                s12.shapes.add_picture(poster_sprinkler, Inches(10.0), Inches(1.9), width=Inches(5.2), height=Inches(6.4))
    elif os.path.exists(poster_sprinkler):
        s12.shapes.add_picture(poster_sprinkler, Inches(10.0), Inches(1.9), width=Inches(5.2), height=Inches(6.4))

    # =========================================================================
    # SLIDE 13: BỘ ĐIỀU KHIỂN TRUNG TÂM (DASHBOARD 1000+ CHUỒNG)
    # =========================================================================
    s13 = prs.slides.add_slide(blank_layout)
    set_background(s13)
    add_header(s13, "12. Bộ Điều Khiển Trung Tâm (Dashboard Giám Sát 1.000+ Chuồng Real-Time)",
               subtitle="Giao diện Dashboard đen mờ công nghiệp phản ánh dữ liệu viễn thám toàn diện của cụm đại trang trại")

    dash_mockup = os.path.join(ASSETS_DIR, "cow_barn_dashboard_1791598402540.jpg")
    if os.path.exists(dash_mockup):
        s13.shapes.add_picture(dash_mockup, Inches(0.8), Inches(1.9), width=Inches(9.2), height=Inches(5.0))

    add_card(s13, 10.3, 1.9, 4.9, 5.0, "TÍNH NĂNG ĐIỀU HÀNH CẤP CAO", [
        "• QUẢN LÝ TẬP TRUNG:",
        "  Hiển thị trực quan trạng thái của hơn 1.000 chuồng trên bản đồ GIS Nghĩa Đàn.",
        "• MA TRẬN CAMERA TRỰC TIẾP:",
        "  Xem luồng video AI kèm hộp nhận diện và khung xương tức thời.",
        "• TRUNG TÂM XỬ LÝ CẢNH BÁO:",
        "  Tự động lọc và xếp thứ tự ưu tiên các ca bò sốt, què chân hoặc máng cạn cỏ.",
        "• BÁO CÁO PHÂN TÍCH TỰ ĐỘNG:",
        "  Xuất biểu đồ năng suất ăn, vận động và dự báo sản lượng sữa hàng ngày cho Ban Giám Đốc."
    ], C_ACCENT_BLUE)

    dash_stats2 = [
        ("1,280", "CHUỒNG ONLINE", "Hệ thống kết nối 99.98%"),
        ("72,450", "BÒ THEO DÕI", "Dữ liệu cập nhật từng giây"),
        ("18", "CẢNH BÁO ƯU TIÊN", "Đang được xử lý tại chỗ"),
        ("32 FPS", "TỐC ĐỘ EDGE AI", "Độ trễ truyền dẫn < 200ms")
    ]
    for i, (v, l, s) in enumerate(dash_stats2):
        add_stat_card(s13, 0.8 + i * 3.65, 7.05, 3.45, 1.45, v, l, s)

    # =========================================================================
    # SLIDE 14: PHẦN 3 - LỘ TRÌNH PHÁT TRIỂN TIẾP THEO (TỔNG QUAN)
    # =========================================================================
    s14 = prs.slides.add_slide(blank_layout)
    set_background(s14)
    add_header(s14, "13. [Lộ Trình Tiếp Theo] Chiến Lược Nâng Cấp Nền Tảng Mega-Smart Farm",
               subtitle="Kế hoạch mở rộng 5 chức năng đột phá nâng tầm cụm trang trại TH True Milk đạt chuẩn quốc tế")

    add_card(s14, 0.8, 1.9, 7.0, 6.4, "TẦM NHÌN GIAI ĐOẠN 2 & 3", [
        "Sau khi đã làm chủ hoàn toàn các bài toán Nhận diện cơ bản, Bám vết và Đo máng cỏ 3D, hệ thống sẽ được bổ sung 5 chức năng mở rộng nhằm giải quyết trọn vẹn chu trình chăn nuôi bò sữa khép kín:",
        "",
        "1. NHẬN DIỆN BÒ ĐỘNG DỤC (ESTRUS DETECTION):",
        "   Bắt đúng thời điểm phối giống vàng, tăng tỷ lệ đậu thai thêm 10-15%.",
        "",
        "2. CAMERA NHIỆT PHÁT HIỆN VIÊM VÚ (THERMAL MASTITIS):",
        "   Phát hiện viêm nhiễm tiềm ẩn trước khi sữa bị vón cục.",
        "",
        "3. MÔ HÌNH DỰ BÁO SẢN LƯỢNG SỮA CÁ THỂ BẰNG AI:",
        "   Dự báo trước sản lượng sữa ca vắt kế tiếp từ dữ liệu ăn và nhai lại.",
        "",
        "4. CHẤM ĐIỂM TIÊU HÓA PHÂN BÒ TỰ ĐỘNG (MANURE SCORING):",
        "   Phản hồi tức thời để điều chỉnh công thức trộn thức ăn TMR.",
        "",
        "5. TÍCH HỢP HAI CHIỀU VỚI AFIFARM & SAP ERP TH TRUE MILK:",
        "   Tự động kích hoạt cổng lùa bò thông minh (Smart Sorting Gate)."
    ], C_ACCENT_CYAN)

    add_card(s14, 8.2, 1.9, 7.0, 6.4, "LỢI ÍCH TƯƠNG LAI CHO TH TRUE MILK", [
        "• NÂNG CAO TỶ LỆ SINH SẢN:",
        "  Rút ngắn thời gian nghỉ sữa giữa 2 lứa (Calving interval) từ 415 ngày xuống 385 ngày, tăng vòng đời khai thác sữa.",
        "",
        "• BẢO VỆ CHẤT LƯỢNG SỮA TH TRUE MILK:",
        "  Kiểm soát triệt để số lượng tế bào soma (SCC) trong sữa nhờ cách ly sớm các ca viêm vú.",
        "",
        "• QUẢN TRỊ DỮ LIỆU TẬP TRUNG TẬN TAY LÃNH ĐẠO:",
        "  Ban Giám Đốc TH True Milk nắm bắt toàn bộ chỉ số từ cấp tập đoàn đến từng cá thể bò chỉ qua một ứng dụng duy nhất.",
        "",
        "• TIÊN PHONG NÔNG NGHIỆP 4.0 KHU VỰC:",
        "  Khẳng định vị thế thương hiệu TH True Milk là ngọn cờ đầu về chuyển đổi số nông nghiệp tại Việt Nam và Đông Nam Á."
    ], C_SUCCESS_GREEN)

    # =========================================================================
    # SLIDE 15: TÍNH NĂNG MỚI 1 & 2 - ĐỘNG DỤC & CAMERA NHIỆT VIÊM VÚ
    # =========================================================================
    s15 = prs.slides.add_slide(blank_layout)
    set_background(s15)
    add_header(s15, "14. [Chức Năng Tiếp Theo 1 & 2] Nhận Diện Động Dục & Camera Nhiệt Viêm Vú",
               subtitle="Hai bài toán kinh tế then chốt giúp tối ưu hóa chu kỳ sinh sản và bảo vệ chất lượng dòng sữa tươi sạch")

    add_card(s15, 0.8, 1.9, 7.0, 6.4, "TÍNH NĂNG MỚI 1: NHẬN DIỆN BÒ ĐỘNG DỤC (ESTRUS)", [
        "• Thách thức thực tế: Bỏ lỡ một chu kỳ rụng trứng làm lãng phí 21 ngày nuôi không sinh sản, thiệt hại hàng chục tỷ đồng/năm trên đàn 70.000 con.",
        "• Cơ chế nhận diện bằng AI Thị giác:",
        "    - Nhận diện hành vi nhảy chồm lên con khác (Mounting Behavior).",
        "    - Nhận diện hành vi đứng yên cho con khác nhảy (Standing Heat - Dấu hiệu vàng).",
        "    - Đo tần suất cử động đuôi, cọ xát đầu và mức độ tăng động bất thường vào ban đêm.",
        "• Cảnh báo thời điểm phối giống vàng: Bắn thông báo chính xác khung giờ vàng (trong vòng 12-18h sau khi bắt đầu động dục) tới kỹ thuật viên thụ tinh.",
        "• Hiệu quả: Tăng tỷ lệ thụ thai thêm 10% - 15%, rút ngắn chu kỳ lứa đẻ."
    ], C_ACCENT_BLUE)

    add_card(s15, 8.2, 1.9, 7.0, 6.4, "TÍNH NĂNG MỚI 2: CAMERA NHIỆT PHÁT HIỆN VIÊM VÚ", [
        "• Thách thức thực tế: Bệnh viêm vú (Mastitis) làm tăng hàm lượng tế bào soma, gây hỏng mẻ sữa và tốn chi phí thuốc kháng sinh.",
        "• Cơ chế chẩn đoán nhiệt hồng ngoại (Thermal Vision):",
        "    - Lắp đặt cụm camera nhiệt độ phân giải cao tại lối vào nhà vắt sữa xoay.",
        "    - AI tự động chụp và đo thân nhiệt 4 bầu vú của từng cá thể bò.",
        "    - Phát hiện vùng sưng nóng viêm nhiễm (chênh lệch nhiệt độ > 1.5°C so với thân nhiệt nền) ngay từ giai đoạn tiền lâm sàng (Subclinical).",
        "• Kết nối van lùa tự động: Tự động cách ly bò bệnh vào line điều trị riêng, không để sữa viêm chảy lẫn vào bồn tổng.",
        "• Hiệu quả: Giảm 50% nguy cơ bùng phát ổ dịch viêm vú trong toàn đàn."
    ], C_ALERT_ORANGE)

    # =========================================================================
    # SLIDE 16: TÍNH NĂNG MỚI 3, 4 & 5 - DỰ BÁO SỮA, PHÂN BÒ & TÍCH HỢP SAP
    # =========================================================================
    s16 = prs.slides.add_slide(blank_layout)
    set_background(s16)
    add_header(s16, "15. [Chức Năng Tiếp Theo 3, 4 & 5] Dự Báo Sữa AI, Chấm Điểm Phân & Kết Nối ERP",
               subtitle="Khép kín chu trình dữ liệu từ máng cỏ, tiêu hóa, năng suất sữa đến hệ thống quản trị doanh nghiệp")

    add_card(s16, 0.8, 1.9, 4.6, 6.4, "3. DỰ BÁO SẢN LƯỢNG SỮA AI", [
        "• Mô hình học máy đa biến:",
        "  Kết hợp thời gian nhai lại + lượng cỏ TMR ăn vào + chỉ số dáng đi + nhiệt ẩm chuồng.",
        "• Dự báo trước sản lượng sữa ca vắt kế tiếp cho từng cá thể với độ chính xác >95%.",
        "• Phát hiện sớm bò có nguy cơ tụt sữa trước 48 giờ để bác sĩ can thiệp dinh dưỡng kịp thời."
    ], C_ACCENT_CYAN)

    add_card(s16, 5.7, 1.9, 4.6, 6.4, "4. CHẤM ĐIỂM TIÊU HÓA PHÂN BÒ", [
        "• Chấm điểm phân tự động (Manure Score):",
        "  Camera AI tại lối đi phân loại cấu trúc phân theo thang 5 bậc (quá lỏng đến quá khô).",
        "• Đánh giá hiệu quả hấp thụ dinh dưỡng:",
        "  Biết ngay mẻ trộn cỏ TMR có bị thừa tinh bột hay thiếu chất xơ thô hay không.",
        "• Phản hồi tức thời để kỹ sư dinh dưỡng cân đối lại công thức ngày hôm sau."
    ], C_ACCENT_BLUE)

    add_card(s16, 10.6, 1.9, 4.6, 6.4, "5. TÍCH HỢP 2 CHIỀU AFIFARM / SAP", [
        "• Cổng API kết nối trực tiếp:",
        "  Đẩy cảnh báo bệnh, động dục, ăn ít thẳng vào hồ sơ bò trên AfiFarm / SAP TH True Milk.",
        "• Điều khiển cổng lùa tự động (Sorting Gate):",
        "  Tự động lùa bò cần khám bệnh vào khu thú y riêng sau ca vắt sữa mà không cần người rượt đuổi.",
        "• Khép kín chu trình quản trị dữ liệu số."
    ], C_SUCCESS_GREEN)

    # =========================================================================
    # SLIDE 17: HIỆU QUẢ KINH TẾ (ROI) & LỘ TRÌNH 3 GIAI ĐOẠN
    # =========================================================================
    s17 = prs.slides.add_slide(blank_layout)
    set_background(s17)
    add_header(s17, "16. Hiệu Quả Kinh Tế (ROI) & Kế Hoạch Triển Khai 3 Giai Đoạn",
               subtitle="Tính toán lợi ích tài chính định lượng và cam kết lộ trình thực thi vững chắc đồng hành cùng TH True Milk")

    add_card(s17, 0.8, 1.9, 7.0, 6.4, "HIỆU QUẢ TÀI CHÍNH ĐỊNH LƯỢNG CHO TH TRUE MILK", [
        "1. TIẾT KIỆM CHI PHÍ THỨC ĂN (TMR):",
        "   Giảm 3% - 5% hao hụt và ôi thiu thức ăn nhờ phân bổ chính xác. Với quy mô 70.000 con, ước tính tiết kiệm > 18 tỷ VNĐ/năm.",
        "2. BẢO VỆ NĂNG SUẤT SỮA:",
        "   Phát hiện sớm què chân và stress nhiệt giúp bảo toàn trung bình 1.5 - 2 lít sữa/con/ngày trong giai đoạn cao điểm.",
        "3. NÂNG CAO TỶ LỆ ĐẬU THAI:",
        "   Nhận diện động dục chính xác giúp rút ngắn 30 ngày nghỉ sữa, tăng giá trị khai thác sữa đàn thêm hàng chục tỷ đồng.",
        "4. THỜI GIAN HOÀN VỐN ĐẦU TƯ (PAYBACK PERIOD):",
        "   Dự kiến hoàn vốn trong vòng 8 - 11 tháng sau khi vận hành chính thức."
    ], C_SUCCESS_GREEN)

    roadmap_items = [
        ("GIAI ĐOẠN 1: PILOT THỬ NGHIỆM (THÁNG 1 - 2)", "Triển khai tại Cụm 50 chuồng tiêu biểu ở Nghĩa Đàn. Vận hành 8 chức năng nhận diện cốt lõi & đo máng cỏ 3D."),
        ("GIAI ĐOẠN 2: MỞ RỘNG CỤM & TÍNH NĂNG MỚI (THÁNG 3 - 6)", "Mở rộng lên 300 chuồng. Tích hợp AI Sprinkler, Robot cào cỏ, nhận diện Động dục & Camera nhiệt viêm vú."),
        ("GIAI ĐOẠN 3: PHỦ SÓNG TOÀN DIỆN (THÁNG 7 - 12)", "Phủ sóng toàn bộ 1.000+ chuồng trại. Tích hợp sâu hai chiều vào hệ thống ERP AfiFarm/SAP của TH True Milk.")
    ]
    for idx, (rtitle, rdesc) in enumerate(roadmap_items):
        add_card(s17, 8.2, 1.9 + idx * 2.15, 7.0, 1.95, rtitle, [rdesc], C_ACCENT_BLUE if idx < 2 else C_SUCCESS_GREEN)

    # =========================================================================
    # SLIDE 18: KẾT LUẬN & ĐỀ XUẤT KHỞI ĐỘNG DỰ ÁN THÍ ĐIỂM
    # =========================================================================
    s18 = prs.slides.add_slide(blank_layout)
    set_background(s18)

    if os.path.exists(LOGO_PATH):
        s18.shapes.add_picture(LOGO_PATH, Inches(0.8), Inches(1.3), width=Inches(3.2))

    tb18 = s18.shapes.add_textbox(Inches(0.8), Inches(3.0), Inches(14.4), Inches(2.6))
    p18 = tb18.text_frame.paragraphs[0]
    p18.text = "KIẾN TẠO TƯƠNG LAI NÔNG NGHIỆP THÔNG MINH\nCÙNG TẬP ĐOÀN TH TRUE MILK"
    p18.font.size = Pt(36)
    p18.font.bold = True
    p18.font.color.rgb = C_TEXT_WHITE

    p18_sub = tb18.text_frame.add_paragraph()
    p18_sub.text = "Sumo AI cam kết sẵn sàng nguồn lực kỹ thuật và nhân sự để khởi động ngay Gói Pilot 50 chuồng trong Quý này."
    p18_sub.font.size = Pt(19)
    p18_sub.font.color.rgb = C_ACCENT_CYAN
    p18_sub.space_before = Pt(14)

    add_card(s18, 0.8, 5.8, 14.4, 2.4, "THÔNG TIN LIÊN HỆ & BỘ PHẬN DỰ ÁN", [
        "• Đơn vị phát triển: Sumo AI & Robotics Team",
        "• Dự án: Cow Monitoring & Intelligent Feed Management Platform",
        "• Tài liệu & Hệ thống trực tuyến: Đã tích hợp sẵn Web Dashboard Scrollytelling tương tác real-time và kho video demo.",
        "• Trân trọng cảm ơn Ban Lãnh Đạo Tập đoàn TH True Milk đã lắng nghe!"
    ], C_CARD_BORDER)

    out_file = r"D:\DU_AN_DAT\cow-monitoring\TH_TrueMilk_Cow_Monitoring.pptx"
    prs.save(out_file)
    print(f"Master presentation successfully saved to: {out_file}")

if __name__ == "__main__":
    create_master_slide_deck()
