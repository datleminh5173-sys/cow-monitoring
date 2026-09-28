import os
import base64
import io
import xml.sax.saxutils as saxutils
import xml.etree.ElementTree as ET
from PIL import Image

CLEAN_DIR = r"d:/DU_AN_DAT/cow-monitoring/docs/images_clean"
IMG_DIR = r"d:/DU_AN_DAT/cow-monitoring/docs/images"
DRAWIO_PATH = r"d:/DU_AN_DAT/cow-monitoring/docs/He_Thong_Camera_AI_GOKE_Setup.drawio"

def get_b64(path, max_size=(240, 200)):
    if not os.path.exists(path):
        return ""
    try:
        im = Image.open(path)
        im.thumbnail(max_size, Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, format="PNG", optimize=True)
        return base64.b64encode(buf.getvalue()).decode("utf-8")
    except Exception as e:
        print(f"Error loading {path}: {e}")
        return ""

def generate_master_drawio():
    print("Loading clean thumbnails...")
    b64_cam_hik   = get_b64(os.path.join(CLEAN_DIR, "cam_hikvision.png"), (220, 160))
    b64_switch    = get_b64(os.path.join(CLEAN_DIR, "switch_poe.png"), (280, 140))
    b64_ssd       = get_b64(os.path.join(CLEAN_DIR, "ssd_hiksemi.png"), (200, 180))
    b64_pc        = get_b64(os.path.join(CLEAN_DIR, "pc_workstation.png"), (180, 180))
    b64_router    = get_b64(os.path.join(CLEAN_DIR, "router_rut200.png"), (200, 180))
    b64_cat6      = get_b64(os.path.join(CLEAN_DIR, "cap_cat6.png"), (180, 140))
    b64_depth     = get_b64(os.path.join(CLEAN_DIR, "cam_depth_aigoke.png"), (220, 180))
    b64_thermal   = get_b64(os.path.join(IMG_DIR, "varifocal_bullet.png"), (220, 160))

    xml_lines = []
    xml_lines.append('<mxfile host="Electron" agent="CowMonitoringAI" version="21.6.8" type="device">')

    # =========================================================================
    # TAB 1 (MASTER PAGE): TỔNG THỂ ĐẦY ĐỦ TRÊN 1 KHỔ GIẤY
    # Phía trên bên trái: SƠ ĐỒ KẾT NỐI (ẢNH TO RÕ)
    # Phía dưới bên trái: BẢNG GIÁ THÔNG SỐ VÀ LINK
    # Phía bên phải: BẢNG HƯỚNG DẪN SETUP A-Z (BẤM 1 NÚT LÀ QUAY)
    # =========================================================================
    xml_lines.append('  <diagram id="master-overview-diagram" name="Hệ Thống Camera &amp; Setup A-Z (Đầy Đủ 1 Trang)">')
    xml_lines.append('    <mxGraphModel dx="3200" dy="2200" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="3200" pageHeight="2150" background="#F8FAFC">')
    xml_lines.append('      <root>')
    xml_lines.append('        <mxCell id="0" />')
    xml_lines.append('        <mxCell id="1" parent="0" />')

    c_id = 100
    def add_cell(val, style, x, y, w, h, is_edge=False, src=None, tgt=None):
        nonlocal c_id
        c_id += 1
        cid = f"cell_{c_id}"
        val_esc = saxutils.escape(val, {'"': '&quot;'})
        style_esc = saxutils.escape(style, {'"': '&quot;'})
        if is_edge:
            xml_lines.append(f'        <mxCell id="{cid}" parent="1" edge="1" source="{src}" target="{tgt}" style="{style_esc}" value="{val_esc}"><mxGeometry relative="1" as="geometry" /></mxCell>')
        else:
            xml_lines.append(f'        <mxCell id="{cid}" parent="1" vertex="1" style="{style_esc}" value="{val_esc}"><mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry" /></mxCell>')
        return cid

    # --- 1. BANNER CHÍNH ĐỈNH TRANG ---
    top_header = (
        "<div style='text-align:center;padding:5px;font-family:Segoe UI, Arial;'>"
        "<b style='font-size:24px;color:#FFFFFF;'>HỆ THỐNG GHI HÌNH CAMERA THU THẬP DỮ LIỆU ĐÀN BÒ &amp; GIÁM SÁT MÁNG ĂN AI</b><br/>"
        "<span style='font-size:14px;color:#38BDF8;'>Mô hình Mạng LAN PoE Độc Lập 100% • 5 Camera Hikvision 4MP + 1 Cam Nhiệt • Trạm PC 2x SSD 1TB NVMe • Bảng Dự Toán Link Shop • Hướng Dẫn Setup A-Z Bấm 1 Nút Là Quay</span>"
        "</div>"
    )
    add_cell(top_header, "rounded=1;whiteSpace=wrap;html=1;fillColor=#0F172A;strokeColor=none;arcSize=6;align=center;verticalAlign=middle;", 40, 20, 3120, 80)

    # =========================================================================
    # VÙNG 1: SƠ ĐỒ KẾT NỐI VẬT LÝ (TRÊN BÊN TRÁI: X: 40 -> 1860, Y: 115 -> 1075)
    # =========================================================================
    sec1_frame = add_cell("", "rounded=1;whiteSpace=wrap;html=1;fillColor=#F8FAFC;strokeColor=#0284C7;strokeWidth=2;arcSize=6;", 40, 115, 1820, 960)
    add_cell("<div style='text-align:center;'><b>SƠ ĐỒ NGUYÊN LÝ KẾT NỐI VẬT LÝ HỆ THỐNG CAMERA CHUỒNG BÒ &amp; MÁNG ĂN AI</b></div>", "rounded=1;whiteSpace=wrap;html=1;fillColor=#0284C7;strokeColor=none;fontColor=#FFFFFF;fontSize=14;fontStyle=1;arcSize=6;align=center;verticalAlign=middle;", 50, 125, 1800, 38)

    # 6 Camera cards bên trái
    cams = [
        ("CAM 01: GÓC ĐÔNG BẮC", "Hikvision 4MP PoE (IP67)", "192.168.1.61", "Máng ăn &amp; Hành lang 1", b64_cam_hik, "#0284C7", "#EFF6FF", 175),
        ("CAM 02: GÓC ĐÔNG NAM", "Hikvision 4MP PoE (IP67)", "192.168.1.62", "Khu nghỉ ngơi, bò nằm", b64_cam_hik, "#0284C7", "#EFF6FF", 320),
        ("CAM 03: GÓC TÂY NAM",  "Hikvision 4MP PoE (IP67)", "192.168.1.63", "Máng uống &amp; Cổng chuồng", b64_cam_hik, "#0284C7", "#EFF6FF", 465),
        ("CAM 04: GÓC TÂY BẮC",  "Hikvision 4MP PoE (IP67)", "192.168.1.64", "Khu vận động &amp; đệm cát", b64_cam_hik, "#0284C7", "#EFF6FF", 610),
        ("CAM 05: MÁNG ĂN (AI SEG)", "Hikvision 4MP (Top-Down 90°)", "192.168.1.65", "Đo % vơi cỏ &amp; Bunk Score", b64_depth, "#D97706", "#FFFBEB", 755),
        ("CAM 06: PHỔ KÉP NHIỆT", "Dahua DHI-TPC-BF2241-T", "192.168.1.66", "Đo thân nhiệt, phát hiện viêm/sốt", b64_thermal, "#DC2626", "#FEF2F2", 900),
    ]

    cam_node_ids = []
    for title, model, ip, desc, b64_pic, border_col, badge_bg, y_pos in cams:
        card_html = (
            "<div style='text-align:center;padding:4px;font-family:Segoe UI, Arial;'>"
            f"<img src='data:image/png;base64,{b64_pic}' style='max-height:75px;max-width:130px;object-fit:contain;margin-bottom:3px;'/><br/>"
            f"<b style='font-size:12px;color:#0F172A;'>{title}</b><br/>"
            f"<span style='font-size:10px;color:#475569;'>{model}</span><br/>"
            f"<div style='background:{badge_bg};color:{border_col};font-weight:bold;font-size:10px;border-radius:4px;padding:2px 6px;margin:2px 0;display:inline-block;border:1px solid {border_col};'>IP: {ip}</div><br/>"
            f"<span style='font-size:9.5px;color:#64748B;'><i>{desc}</i></span>"
            "</div>"
        )
        nid = add_cell(card_html, f"rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor={border_col};strokeWidth=2;arcSize=8;align=center;verticalAlign=middle;shadow=1;", 65, y_pos, 280, 135)
        cam_node_ids.append(nid)

    # Khối giữa: Switch PoE
    sw_html = (
        "<div style='text-align:center;padding:6px;font-family:Segoe UI, Arial;'>"
        "<div style='background:#0284C7;color:#FFFFFF;font-weight:bold;font-size:13px;padding:4px;border-radius:4px;margin-bottom:6px;'>SWITCH POE TRUNG TÂM (8 CỔNG POE + 2 UPLINK)</div>"
        f"<img src='data:image/png;base64,{b64_switch}' style='max-width:360px;max-height:105px;object-fit:contain;margin-bottom:4px;'/><br/>"
        "<b style='font-size:15px;color:#0F172A;'>Hikvision DS-3E1310HP-EI (Tổng 110W)</b><br/>"
        "<span style='font-size:11px;color:#0284C7;font-weight:bold;'>Chuẩn PoE 802.3af/at • Chống sét 6kV • Cấp nguồn xa 300 mét</span><br/>"
        "<div style='text-align:left;font-size:11px;color:#334155;margin-top:6px;line-height:1.4;background:#F8FAFC;padding:8px;border-radius:6px;border:1px dashed #CBD5E1;'>"
        "• <b>Cổng 1 - 6 (PoE 48V)</b>: Cấp điện 48V và nhận dữ liệu từ 6 Camera.<br/>"
        "• <b>Cổng 7 (Gigabit Uplink)</b>: Nối cáp LAN Gigabit về PC Workstation.<br/>"
        "• <b>Cổng 8 (LAN)</b>: Nối cáp LAN vào Router Teltonika RUT200 (DHCP &amp; WiFi).<br/>"
        "👉 <i>6 Camera ngoài chuồng bò KHÔNG CẦN CẮM ĐIỆN 220V!</i>"
        "</div>"
        "</div>"
    )
    sw_node = add_cell(sw_html, "rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#0284C7;strokeWidth=2.5;arcSize=8;align=center;verticalAlign=top;shadow=1;", 520, 390, 440, 380)

    # Khối phải trên: PC Workstation & 2x SSD NVMe
    pc_html = (
        "<div style='text-align:center;padding:6px;font-family:Segoe UI, Arial;'>"
        "<div style='background:#1E40AF;color:#FFFFFF;font-weight:bold;font-size:13px;padding:4px;border-radius:4px;margin-bottom:6px;'>MÁY TÍNH TRẠM AI &amp; 2X Ổ CỨNG SSD 1TB NVME</div>"
        "<table width='100%' style='border:none;'>"
        "<tr>"
        f"<td align='center' width='50%'><img src='data:image/png;base64,{b64_pc}' style='max-width:130px;max-height:95px;object-fit:contain;' /><br/><b style='font-size:12px;color:#0F172A;'>PC Workstation</b><br/><span style='font-size:10px;color:#64748B;'>IP: 192.168.1.100 (Có sẵn 0đ)</span></td>"
        f"<td align='center' width='50%'><img src='data:image/png;base64,{b64_ssd}' style='max-width:130px;max-height:95px;object-fit:contain;' /><br/><b style='font-size:12px;color:#0F172A;'>2x SSD 1TB NVMe</b><br/><span style='font-size:10px;color:#DC2626;font-weight:bold;'>7.780.000 đ (2 thanh)</span></td>"
        "</tr>"
        "</table>"
        "<div style='text-align:left;font-size:11px;color:#1E3A8A;margin-top:6px;line-height:1.4;background:#EFF6FF;padding:8px;border-radius:6px;'>"
        "• <b>Tốc độ 2450 MB/s</b>: Ghi cùng lúc 6 luồng 4MP mượt mà, không giật lag.<br/>"
        "• <b>Phân vùng lưu trữ</b>: Ổ <code>E:</code> (Cam 1,2,3) &amp; Ổ <code>F:</code> (Cam 4,5,6), chứa trọn 15 ngày.<br/>"
        "• <b>Bấm 1 Nút Là Ghi</b>: File <code>chay_ghi_hinh.bat</code> kích hoạt Python FFmpeg copy (CPU chỉ 1-2%)."
        "</div>"
        "</div>"
    )
    pc_node = add_cell(pc_html, "rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#1E40AF;strokeWidth=2.5;arcSize=8;align=center;verticalAlign=top;shadow=1;", 1160, 190, 520, 390)

    # Khối phải dưới: Router Teltonika RUT200
    rt_html = (
        "<div style='text-align:center;padding:6px;font-family:Segoe UI, Arial;'>"
        "<div style='background:#16A34A;color:#FFFFFF;font-weight:bold;font-size:13px;padding:4px;border-radius:4px;margin-bottom:6px;'>ROUTER 4G TELTONIKA RUT200 (CÓ SẴN - 0 ĐỒNG)</div>"
        f"<img src='data:image/png;base64,{b64_router}' style='max-width:150px;max-height:95px;object-fit:contain;margin-bottom:4px;'/><br/>"
        "<b style='font-size:14px;color:#0F172A;'>Teltonika RUT200 Công Nghiệp</b><br/>"
        "<div style='background:#DCFCE7;color:#15803D;font-weight:bold;font-size:10.5px;border-radius:4px;padding:2px 8px;margin:2px 0;display:inline-block;border:1px solid #16A34A;'>IP: 192.168.1.1 (Gateway)</div><br/>"
        "<div style='text-align:left;font-size:11px;color:#14532D;margin-top:6px;line-height:1.4;background:#F0FDF4;padding:8px;border-radius:6px;'>"
        "• <b>Đã có sẵn của dự án (0đ)</b>, không tốn tiền mua mới.<br/>"
        "• <b>Cấp IP DHCP nội bộ</b>: Giữ mạng LAN ổn định giữa Switch, PC và 6 Camera.<br/>"
        "• <b>Phát WiFi tại chuồng</b>: Kỹ sư dùng điện thoại/laptop đứng dưới chuồng xem trực tiếp để căn chỉnh góc quay máng cỏ.<br/>"
        "• <b>Hỗ trợ VPN từ xa</b>: Truy cập kiểm tra hệ thống từ xa mà không ảnh hưởng băng thông."
        "</div>"
        "</div>"
    )
    rt_node = add_cell(rt_html, "rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#16A34A;strokeWidth=2.2;arcSize=8;align=center;verticalAlign=top;shadow=1;", 1160, 620, 520, 360)

    # Connections
    for idx, cn in enumerate(cam_node_ids):
        e_lbl = f"Cat6 PoE #{idx+1} (48V + RTSP)"
        add_cell(e_lbl, "edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#EA580C;strokeWidth=2.8;fontColor=#C2410C;fontSize=10;fontStyle=1;", 0, 0, 0, 0, is_edge=True, src=cn, tgt=sw_node)

    add_cell("Cáp LAN Gigabit Cat6 (Truyền 6 luồng RTSP ghi vào 2x SSD)", "edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#0284C7;strokeWidth=4;fontColor=#0369A1;fontSize=11;fontStyle=1;", 0, 0, 0, 0, is_edge=True, src=sw_node, tgt=pc_node)
    add_cell("Cáp LAN Cấp IP DHCP &amp; WiFi Debug", "edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#16A34A;strokeWidth=2.8;dashed=1;fontColor=#15803D;fontSize=10;fontStyle=1;", 0, 0, 0, 0, is_edge=True, src=sw_node, tgt=rt_node)

    # Legend bar
    legend_html = (
        "<div style='text-align:center;font-family:Segoe UI, Arial;font-size:11.5px;color:#334155;'>"
        "<b>CHÚ THÍCH ĐƯỜNG DÂY:</b> &nbsp;&nbsp;&nbsp;&nbsp;"
        "<span style='color:#EA580C;'>━━━ Cáp mạng Cat6 SFTP Bọc Kim (Truyền nguồn PoE 48V + Video 4MP)</span> &nbsp;&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;&nbsp;"
        "<span style='color:#0284C7;'>━━━ Cáp mạng LAN Gigabit Cat6 (Truyền 6 luồng video về 2x SSD PC)</span> &nbsp;&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;&nbsp;"
        "<span style='color:#16A34A;'>╍ ╍ ╍ Cáp LAN Router RUT200 (Cấp IP &amp; WiFi Chuồng)</span>"
        "</div>"
    )
    add_cell(legend_html, "rounded=1;whiteSpace=wrap;html=1;fillColor=#F1F5F9;strokeColor=#CBD5E1;arcSize=6;", 50, 1025, 1800, 38)

    # =========================================================================
    # VÙNG 2: BẢNG DỰ TOÁN KINH PHÍ, THÔNG SỐ & LINK SẢN PHẨM (DƯỚI SƠ ĐỒ)
    # X: 40 -> 1860, Y: 1095 -> 2105 (H: 1010)
    # =========================================================================
    sec2_frame = add_cell("", "rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#1E293B;strokeWidth=2;arcSize=6;", 40, 1095, 1820, 1010)
    add_cell("<div style='text-align:center;'><b>BẢNG TÍNH DỰ TOÁN KINH PHÍ, THÔNG SỐ KỸ THUẬT &amp; LINK MỞ TRỰC TIẾP TRANG SẢN PHẨM</b></div>", "rounded=1;whiteSpace=wrap;html=1;fillColor=#0F172A;strokeColor=none;fontColor=#FFFFFF;fontSize=14;fontStyle=1;arcSize=6;align=center;verticalAlign=middle;", 50, 1105, 1800, 38)

    col_w = [50, 90, 320, 520, 80, 160, 500]
    col_x = [70]
    for w in col_w[:-1]:
        col_x.append(col_x[-1] + w)

    table_y = 1150
    headers = ["STT", "Hình ảnh", "Tên thiết bị &amp; Model", "Thông số kỹ thuật quan trọng", "Số lượng", "Đơn giá (VNĐ)", "Thành tiền (VAT) &amp; Link Mua Hàng"]
    for i, h in enumerate(headers):
        add_cell(f"<div style='text-align:center;'><b>{h}</b></div>", "rounded=0;whiteSpace=wrap;html=1;fillColor=#0F172A;strokeColor=#334155;fontColor=#FFFFFF;fontSize=11.5;fontStyle=1;align=center;verticalAlign=middle;", col_x[i], table_y, col_w[i], 40)

    bom_items = [
        ("1", b64_cam_hik, "Camera IP Hikvision 4MP\nDS-2CD1043G2-LIUF (4 Góc Chuồng)",
         "• Độ phân giải 4MP (2560x1440), ống kính 2.8mm góc nhìn 104° siêu rộng\n• Vỏ kim loại chuẩn IP67 chịu ẩm 100% &amp; chống ăn mòn khí amoniac chuồng trại\n• Đèn đêm Smart Hybrid Light, cấp nguồn PoE 802.3af, mở luồng RTSP chuẩn",
         "04 con", "1.280.000", "5.120.000 đ", "Siêu Thị Viễn Thông",
         "https://www.sieuthivienthong.com/camera-ip-hong-ngoai-4.0-megapixel-hikvision-ds-2cd1043g2-liuf-83113.html"),

        ("2", b64_depth, "Camera Giám Sát Máng Cỏ (CAM 5)\nHikvision 4MP PoE (Gá Top-Down 90°)",
         "• Gá vuông góc 90° từ trên xà chuồng (độ cao cố định 2.0m) rọi thẳng xuống máng\n• Chạy AI YOLOv8-seg nhận diện ranh giới cỏ thừa &amp; phân loại Bunk Score (0-4)\n• Luồng RTSP mượt mà, đồng bộ hệ thống, chi phí cực tiết kiệm",
         "01 con", "1.280.000", "1.280.000 đ", "Siêu Thị Viễn Thông",
         "https://www.sieuthivienthong.com/camera-ip-hong-ngoai-4.0-megapixel-hikvision-ds-2cd1043g2-liuf-83113.html"),

        ("3", b64_thermal, "Camera Phổ Kép Quang - Nhiệt (CAM 6)\nDahua DHI-TPC-BF2241-T (Theo ver5)",
         "• Cảm biến nhiệt 256x192 + Cảm biến quang học 4MP (2 luồng đồng thời)\n• Đo dải nhiệt (-20°C đến +550°C), cảnh báo sốt sớm, phát hiện viêm vú, viêm móng\n• Đặt tại lối đi buồng vắt sữa; bọc giấu rắc cắm hộp kín chống ẩm amoniac",
         "01 con", "7.053.600", "7.053.600 đ", "Panaco / STV",
         "https://panaco.vn/camera-than-nhiet-dahua-dhi-tpc-bf2241-t/"),

        ("4", b64_switch, "Switch PoE Hikvision DS-3E1310HP-EI\n(8 Cổng PoE Chuyên Dụng 110W)",
         "• 8 Cổng PoE 10/100M (Tổng công suất 110W, nuôi thoải mái 6 camera chuồng)\n• Hỗ trợ chế độ truyền PoE siêu xa tới 300 mét (chuồng dài kéo thoải mái)\n• Chống sét lan truyền 6kV, vỏ kim loại chuẩn công nghiệp tản nhiệt tự nhiên",
         "01 cái", "1.675.000", "1.675.000 đ", "Siêu Thị Viễn Thông",
         "https://www.sieuthivienthong.com/switch.html"),

        ("5", b64_cat6, "Dây Cáp Mạng Cat6 SFTP Golden Link\n(Cuộn 100m Bọc Kim Chống Nhiễu)",
         "• Cáp Cat6 SFTP chuyên dụng ngoài trời, lõi đồng nguyên chất chống nước\n• Có lớp lưới bạc bọc kim khử 100% xung nhiễu điện từ quạt mát chuồng bò\n• Bấm sẵn hạt mạng RJ45 bọc kim chống oxy hóa, kéo 6 đường cam",
         "01 cuộn\n(100m)", "1.150.000", "1.150.000 đ", "Siêu Thị Viễn Thông",
         "https://www.sieuthivienthong.com/cap-mang-golden-link-platinum-cat-6-sftp-100-met-50173.html"),

        ("6", b64_ssd, "2x Ổ Cứng SSD 1TB Hiksemi Wave\nNVMe M.2 2280 PCIe Gen3 x4",
         "• Tốc độ Đọc/Ghi cực nhanh: 2450 MB/s (Chính xác theo ảnh TTG Shop)\n• Chuẩn PCIe 3.0x4, độ bền cao, bảo hành chính hãng 36 tháng tại TTG Shop\n• 2 Thanh = 2TB lưu trữ đồng thời 6 luồng 24/7 trong suốt 15 ngày liên tục",
         "02 thanh", "3.890.000", "7.780.000 đ\n(3.890.000đ x 2)", "TTG Shop",
         "https://ttgshop.vn/o-cung-ssd-hiksemi-wave-1tb-m-2-2280-pcie-3-0x4-doc-2450mb-s-ghi-2450mb-s"),

        ("7", b64_pc, "Máy Tính Trạm Thu Thập Data (PC)\n(Có sẵn Card đồ họa &amp; 2 Khe M.2 NVMe)",
         "• Cắm 2 thanh SSD 1TB, cài đặt script Python tự động bắt luồng RTSP\n• CPU hoạt động cực nhẹ ~1-2% nhờ công nghệ FFmpeg Stream Copy\n• Thiết bị có sẵn của dự án, hoàn toàn không tốn tiền mua mới",
         "01 bộ", "Có sẵn", "0 đ", "Tài sản có sẵn", ""),

        ("8", b64_router, "Router 4G Teltonika RUT200 Công Nghiệp\n(Có sẵn - Gateway &amp; Phát WiFi Trại)",
         "• Phát WiFi nội bộ tại chuồng để dùng điện thoại test góc máng cỏ\n• Cấp dải IP tĩnh 192.168.1.x, hỗ trợ kết nối VPN bảo mật khi cần\n• Thiết bị có sẵn của dự án, hoàn toàn không tốn tiền mua mới",
         "01 cái", "Có sẵn", "0 đ", "Tài sản có sẵn", ""),
    ]

    curr_y = table_y + 40
    for r_idx, row in enumerate(bom_items):
        stt, b64_p, name, specs, qty, price, total, shop, link = row
        row_h = 86 if stt in ["1", "3", "6"] else 78
        bg_row = "#F8FAFC" if r_idx % 2 == 1 else "#FFFFFF"

        # Col 0: STT
        add_cell(f"<div style='text-align:center;'><b>{stt}</b></div>", f"rounded=0;whiteSpace=wrap;html=1;fillColor={bg_row};strokeColor=#CBD5E1;fontSize=11;align=center;verticalAlign=middle;", col_x[0], curr_y, col_w[0], row_h)

        # Col 1: Ảnh
        img_html = f"<div style='text-align:center;'><img src='data:image/png;base64,{b64_p}' style='max-width:75px;max-height:{row_h-14}px;object-fit:contain;'/></div>" if b64_p else "<div style='text-align:center;font-size:10px;color:#94A3B8;'>N/A</div>"
        add_cell(img_html, f"rounded=0;whiteSpace=wrap;html=1;fillColor={bg_row};strokeColor=#CBD5E1;align=center;verticalAlign=middle;", col_x[1], curr_y, col_w[1], row_h)

        # Col 2: Tên & Model
        add_cell(f"<div style='padding-left:6px;'><b><font style='font-size: 11px; color: #0F172A;'>{name.replace(chr(10), '<br/>')}</font></b></div>", f"rounded=0;whiteSpace=wrap;html=1;fillColor={bg_row};strokeColor=#CBD5E1;align=left;verticalAlign=middle;", col_x[2], curr_y, col_w[2], row_h)

        # Col 3: Thông số cốt lõi
        add_cell(f"<div style='padding-left:6px;'><font style='font-size: 10px; color: #334155; line-height: 1.3;'>{specs.replace(chr(10), '<br/>')}</font></div>", f"rounded=0;whiteSpace=wrap;html=1;fillColor={bg_row};strokeColor=#CBD5E1;align=left;verticalAlign=middle;", col_x[3], curr_y, col_w[3], row_h)

        # Col 4: Số lượng
        add_cell(f"<div style='text-align:center;'><b><font style='font-size: 11px; color: #0F172A;'>{qty.replace(chr(10), '<br/>')}</font></b></div>", f"rounded=0;whiteSpace=wrap;html=1;fillColor={bg_row};strokeColor=#CBD5E1;align=center;verticalAlign=middle;", col_x[4], curr_y, col_w[4], row_h)

        # Col 5: Đơn giá
        add_cell(f"<div style='text-align:right;padding-right:8px;'><font style='font-size: 11px; color: #475569;'>{price}</font></div>", f"rounded=0;whiteSpace=wrap;html=1;fillColor={bg_row};strokeColor=#CBD5E1;align=right;verticalAlign=middle;", col_x[5], curr_y, col_w[5], row_h)

        # Col 6: Thành tiền & Link
        col6_val = f"<div style='text-align:right;padding-right:10px;'><b><font style='font-size: 12px; color: #0284C7;'>{total.replace(chr(10), '<br/>')}</font></b><br/>"
        if link:
            col6_val += f"<a href='{link}' target='_blank' style='color: #2563EB; font-weight: bold; text-decoration: underline; font-size: 10.5px;'>[👉 Nhấn Mở Trang {shop}]</a></div>"
        else:
            col6_val += f"<font style='font-size: 10px; color: #64748B; font-style: italic;'>({shop})</font></div>"
        add_cell(col6_val, f"rounded=0;whiteSpace=wrap;html=1;fillColor={bg_row};strokeColor=#CBD5E1;align=right;verticalAlign=middle;", col_x[6], curr_y, col_w[6], row_h)

        curr_y += row_h

    # Total Box A
    tot_a_html = (
        "<div style='padding:6px 12px;font-family:Segoe UI, Arial;'>"
        "<b style='font-size: 13.5px; color: #DC2626;'>TỔNG DỰ TOÁN (TÙY CHỌN A - ĐẦY ĐỦ 5 CAM QUANG + 1 CAM NHIỆT): &nbsp;&nbsp; 24.058.600 VNĐ</b><br/>"
        "<span style='font-size: 10.5px; color: #334155;'>Đã gồm: 5 Cam Hikvision 4MP (6.400.000đ) + 1 Cam Nhiệt Dahua (7.053.600đ) + Switch PoE 8 Port (1.675.000đ) + Cáp Cat6 (1.150.000đ) + 2x SSD 1TB (7.780.000đ). Router &amp; PC = 0đ.</span>"
        "</div>"
    )
    add_cell(tot_a_html, "rounded=0;whiteSpace=wrap;html=1;fillColor=#FEF2F2;strokeColor=#EF4444;strokeWidth=1.5;align=left;verticalAlign=middle;", col_x[0], curr_y, 1720, 48)
    curr_y += 48

    # Total Box B
    tot_b_html = (
        "<div style='padding:6px 12px;font-family:Segoe UI, Arial;'>"
        "<b style='font-size: 13.5px; color: #16A34A;'>TỔNG DỰ TOÁN (TÙY CHỌN B - TIẾT KIỆM: CHỈ 5 CAM QUANG HỌC HIKVISION): &nbsp;&nbsp; 17.005.000 VNĐ</b><br/>"
        "<span style='font-size: 10.5px; color: #334155;'>Không lấy Cam Nhiệt Dahua (tiết kiệm 7.053.600đ). Vẫn đảm bảo 100% chức năng thu thập dữ liệu đàn bò và AI Segmentation máng cỏ 24/7!</span>"
        "</div>"
    )
    add_cell(tot_b_html, "rounded=0;whiteSpace=wrap;html=1;fillColor=#F0FDF4;strokeColor=#22C55E;strokeWidth=1.5;align=left;verticalAlign=middle;", col_x[0], curr_y, 1720, 48)

    # Box Camera chiều sâu tại VN (Option C)
    depth_intro = (
        "<div style='padding:8px 14px;font-family:Segoe UI, Arial;line-height:1.45;'>"
        "<b style='font-size: 13px; color: #7C3AED;'>TÙY CHỌN C: NẾU CẦN ĐO CHIỀU SÂU / KHỐI LƯỢNG KG CHÍNH XÁC NHƯ BÁO CÁO AI-GOKE:</b><br/>"
        "<span style='font-size: 10.5px; color: #1E293B;'>"
        "• <b>Intel RealSense D435 / D435i</b>: Giá khoảng <b>8.500.000đ - 11.500.000đ</b> (Bán tại Tiki Trading, Shopee VN, Hugotech, Dienmayviet). Cổng cắm USB 3.0 Type-C, dải đo 0.3m - 3.0m, xuất mây điểm 3D (Point Cloud) chuẩn milimet.<br/>"
        "• <b>Orbbec Astra Pro / Astra Embedded S</b>: Giá khoảng <b>4.500.000đ - 6.500.000đ</b> (Bán tại Shopee VN, phân phối linh kiện robot AI).<br/>"
        "• <b>Khuyến nghị thực tế cho chuồng trại</b>: Dùng Camera Hikvision 4MP lắp Top-down đo <b>% diện tích cỏ vơi &amp; Bunk Score (0-4)</b> là giải pháp bền nhất, chịu ẩm amoniac tốt nhất và tiết kiệm nhất!"
        "</span>"
        "</div>"
    )
    add_cell(depth_intro, "rounded=1;whiteSpace=wrap;html=1;fillColor=#FAF5FF;strokeColor=#A855F7;strokeWidth=1.5;arcSize=6;align=left;verticalAlign=middle;", col_x[0], curr_y + 10, 1720, 95)

    # =========================================================================
    # VÙNG 3: BẢNG HƯỚNG DẪN SETUP TỪ A ĐẾN Z (BÊN PHẢI)
    # X: 1890 -> 3160, Y: 115 -> 2105 (H: 990)
    # =========================================================================
    sec3_frame = add_cell("", "rounded=1;whiteSpace=wrap;html=1;fillColor=#F8FAFC;strokeColor=#4338CA;strokeWidth=2.2;arcSize=6;", 1890, 115, 1270, 1990)
    add_cell("<div style='text-align:center;'><b>HƯỚNG DẪN SETUP HỆ THỐNG TỪ A ĐẾN Z (BẤM 1 NÚT LÀ GHI HÌNH VÀO PC)</b></div>", "rounded=1;whiteSpace=wrap;html=1;fillColor=#4338CA;strokeColor=none;fontColor=#FFFFFF;fontSize=14;fontStyle=1;arcSize=6;align=center;verticalAlign=middle;", 1900, 125, 1250, 38)

    guide_steps = [
        ("BƯỚC 1: LẮP ĐẶT VẬT LÝ &amp; GÁ CAMERA MÁNG CỎ (TOP-DOWN)", "#1E40AF",
         "• <b>4 Camera chuồng (CAM 01 - 04)</b>: Bắt chân đế tại 4 cột góc chuồng bò, độ cao 3.5m - 4.0m, góc chúc xuống 30° bao quát toàn đàn.<br/>"
         "• <b>Camera Máng Ăn (CAM 05)</b>: Gá vuông góc <b>90° từ trên xà chuồng (Top-down view)</b> rọi thẳng xuống lòng máng ăn, độ cao cố định đúng <b>1.8m - 2.0m</b>.<br/>"
         "• <b>Camera Nhiệt (CAM 06)</b>: Lắp tại cửa lùa/hành lang buồng vắt sữa ở độ cao 2.2m. Bọc toàn bộ rắc cắm trong hộp kỹ thuật kín chống ẩm amoniac.<br/>"
         "• <b>Đi dây Cat6 SFTP</b>: Luồn dây trong ống ruột gà chống chuột bọ cắn phá, kéo 6 đường dây về vị trí đặt Switch PoE."),

        ("BƯỚC 2: ĐẤU NỐI DÂY VÀO SWITCH POE &amp; ROUTER TELTONIKA", "#0284C7",
         "• <b>Cấp nguồn Switch</b>: Cắm nguồn 220V cho Switch PoE Hikvision (đặt trong tủ kỹ thuật kín bụi chuồng trại).<br/>"
         "• <b>Cắm 6 Camera</b>: Cắm 6 sợi dây Cat6 vào các <b>Cổng 1 đến Cổng 6 (PoE)</b> trên Switch. Đèn PoE sáng xanh báo hiệu camera đã được cấp điện 48V thành công (Camera không cần nguồn riêng).<br/>"
         "• <b>Cắm PC</b>: Dùng 1 sợi dây mạng Cat6 cắm từ cổng mạng LAN máy tính PC vào <b>Cổng 7 (Uplink)</b> của Switch.<br/>"
         "• <b>Cắm Router</b>: Cắm dây LAN từ cổng LAN Router Teltonika RUT200 vào <b>Cổng 8</b> của Switch để cấp DHCP và phát WiFi debug."),

        ("BƯỚC 3: CẤU HÌNH DẢI IP TĨNH ĐỒNG BỘ BẰNG PHẦN MỀM SADP TOOL", "#D97706",
         "• <b>Tải phần mềm</b>: Cài đặt phần mềm <b>Hikvision SADP Tool</b> trên máy tính PC.<br/>"
         "• <b>Kích hoạt &amp; Đặt IP</b>: Mở SADP Tool, tick chọn từng camera, tắt DHCP và gán IP tĩnh chuẩn hóa:<br/>"
         "&nbsp;&nbsp;&nbsp;&nbsp;+ CAM 01: <code>192.168.1.61</code> &nbsp;|&nbsp; CAM 02: <code>192.168.1.62</code> &nbsp;|&nbsp; CAM 03: <code>192.168.1.63</code><br/>"
         "&nbsp;&nbsp;&nbsp;&nbsp;+ CAM 04: <code>192.168.1.64</code> &nbsp;|&nbsp; CAM 05 (Máng ăn): <code>192.168.1.65</code> &nbsp;|&nbsp; CAM 06 (Nhiệt): <code>192.168.1.66</code><br/>"
         "&nbsp;&nbsp;&nbsp;&nbsp;+ Subnet: <code>255.255.255.0</code> &nbsp;|&nbsp; Gateway: <code>192.168.1.1</code> &nbsp;|&nbsp; Cổng RTSP: <code>554</code><br/>"
         "• <b>Cài đặt IP PC</b>: Cài đặt card mạng máy tính tĩnh: <code>192.168.1.100</code>, đặt mật khẩu camera đồng bộ (ví dụ: <code>Admin12345</code>)."),

        ("BƯỚC 4: THIẾT LẬP 2 Ổ ĐĨA SSD 1TB NVME TRÊN WINDOWS ĐỂ CHỨA DỮ LIỆU", "#16A34A",
         "• <b>Gắn SSD</b>: Cắm 2 thanh SSD Hiksemi Wave 1TB vào 2 khe M.2 NVMe trên bo mạch chủ PC trạm.<br/>"
         "• <b>Định dạng NTFS</b>: Mở <code>Disk Management</code> trên Windows, khởi tạo GPT và Format định dạng NTFS.<br/>"
         "• <b>Gán ký tự ổ đĩa</b>:<br/>"
         "&nbsp;&nbsp;&nbsp;&nbsp;+ Ổ đĩa <code>E:</code> (Đặt tên <code>DATA_SSD1</code>): Chứa dữ liệu <b>CAM 01, CAM 02, CAM 03</b>.<br/>"
         "&nbsp;&nbsp;&nbsp;&nbsp;+ Ổ đĩa <code>F:</code> (Đặt tên <code>DATA_SSD2</code>): Chứa dữ liệu <b>CAM 04, CAM 05, CAM 06</b>.<br/>"
         "• <i>(Nếu chưa gắn kịp 2 ổ SSD, script sẽ tự động lưu dự phòng vào thư mục <code>data/sources/raw/videos</code> mà không báo lỗi).</i>"),

        ("BƯỚC 5: TẠO FILE TỰ ĐỘNG BẤM 1 NÚT LÀ GHI HÌNH VÀO PC (ONE-CLICK BAT)", "#DC2626",
         "• <b>Đã tạo sẵn file <code>chay_ghi_hinh.bat</code></b> tại thư mục gốc dự án: Chỉ cần <b>Click đúp chuột</b> là 6 camera tự động ghi vào 2 ổ SSD!<br/>"
         "• <b>Lệnh thực thi trong file BAT:</b><br/>"
         "&nbsp;&nbsp;&nbsp;&nbsp;<code>python d:\\DU_AN_DAT\\cow-monitoring\\scripts\\record_multi_rtsp.py</code><br/>"
         "• <b>Đặc điểm kỹ thuật tối ưu:</b><br/>"
         "&nbsp;&nbsp;&nbsp;&nbsp;+ Dùng công nghệ <code>-c copy</code>: Nhận luồng H.265 ghi thẳng vào SSD, <b>CPU máy tính chỉ tải 1% - 2%</b>!<br/>"
         "&nbsp;&nbsp;&nbsp;&nbsp;+ Tự động chia file: <b>15 phút / 1 file MP4</b> (tránh mất file khi mất điện đột ngột).<br/>"
         "&nbsp;&nbsp;&nbsp;&nbsp;+ Tự động kết nối lại (Auto-Reconnect): Mất mạng nội bộ tự nối lại sau 3 giây. Bấm <code>Ctrl + C</code> để dừng an toàn."),

        ("BƯỚC 6: PHÂN TÍCH CHUYÊN SÂU AI SEGMENTATION &amp; CAMERA ĐO CHIỀU SÂU TẠI VN", "#7C3AED",
         "• <b>Về AI Segmentation (YOLOv8-seg)</b>: Cam Hikvision 1tr2 <b>RẤT PHÙ HỢP</b>. Góc rộng 104° từ trên xà chuồng rọi xuống giúp YOLO phân đoạn ranh giới máng cỏ và thức ăn thừa cực kỳ chuẩn.<br/>"
         "• <b>Về AI Depth (Đo chiều sâu / Kg cỏ)</b>: Camera 2D chỉ cho ra độ sâu tương đối (Relative Depth), sai số 30-50% nếu tích phân thể tích ra Kg.<br/>"
         "• <b>Giải pháp chuẩn chuồng trại với Cam 1tr2</b>: Cố định độ cao 2.0m, hiệu chuẩn góc nhìn, đo <b>Tỷ lệ diện tích cỏ vơi (%) &amp; Phân loại Bunk Score (0 - 4)</b>: Độ chính xác &gt;95%, báo động ngay khi bò ăn hết cỏ!<br/>"
         "• <b>Nếu bắt buộc đo ra Kg chính xác như AI-GOKE</b>: Cần bổ sung Camera đo chiều sâu phần cứng <b>Intel RealSense D435 / D435i</b> (8.5 - 11.5 triệu, bán tại Tiki, Shopee VN, Hugotech).")
    ]

    gy = 180
    for idx, (title, color, content) in enumerate(guide_steps):
        box_h = 320 if "BƯỚC 6" in title else (280 if "BƯỚC 5" in title else 250)
        box_html = (
            "<div style='padding:8px 12px;font-family:Segoe UI, Arial;line-height:1.45;'>"
            f"<div style='background:{color};color:#FFFFFF;font-weight:bold;font-size:12px;padding:4px 8px;border-radius:4px;margin-bottom:6px;'>{title}</div>"
            f"<div style='font-size:11px;color:#1E293B;'>{content}</div>"
            "</div>"
        )
        add_cell(box_html, f"rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor={color};strokeWidth=1.8;arcSize=8;align=left;verticalAlign=top;shadow=1;", 1910, gy, 1230, box_h)
        gy += box_h + 15

    xml_lines.append('      </root>')
    xml_lines.append('    </mxGraphModel>')
    xml_lines.append('  </diagram>')

    # =========================================================================
    # TAB 2 (PHỤ): CHỈ SƠ ĐỒ KẾT NỐI (DÀNH CHO IN ẤN KHỔ RỘNG)
    # =========================================================================
    xml_lines.append('  <diagram id="tab-so-do" name="Tab Riêng: Sơ Đồ Kết Nối">')
    xml_lines.append('    <mxGraphModel dx="1600" dy="1100" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1800" pageHeight="1150" background="#F8FAFC">')
    xml_lines.append('      <root>')
    xml_lines.append('        <mxCell id="0" />')
    xml_lines.append('        <mxCell id="1" parent="0" />')
    
    t2_cid = 1000
    def add_t2(val, style, x, y, w, h, is_edge=False, src=None, tgt=None):
        nonlocal t2_cid
        t2_cid += 1
        cid = f"t2_{t2_cid}"
        val_esc = saxutils.escape(val, {'"': '&quot;'})
        style_esc = saxutils.escape(style, {'"': '&quot;'})
        if is_edge:
            xml_lines.append(f'        <mxCell id="{cid}" parent="1" edge="1" source="{src}" target="{tgt}" style="{style_esc}" value="{val_esc}"><mxGeometry relative="1" as="geometry" /></mxCell>')
        else:
            xml_lines.append(f'        <mxCell id="{cid}" parent="1" vertex="1" style="{style_esc}" value="{val_esc}"><mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry" /></mxCell>')
        return cid

    add_t2(top_header, "rounded=1;whiteSpace=wrap;html=1;fillColor=#0F172A;strokeColor=none;arcSize=6;align=center;verticalAlign=middle;", 40, 20, 1720, 75)
    t2_cam_ids = []
    for title, model, ip, desc, b64_pic, border_col, badge_bg, y_pos in cams:
        card_html = (
            "<div style='text-align:center;padding:4px;font-family:Segoe UI, Arial;'>"
            f"<img src='data:image/png;base64,{b64_pic}' style='max-height:80px;max-width:140px;object-fit:contain;margin-bottom:4px;'/><br/>"
            f"<b style='font-size:12.5px;color:#0F172A;'>{title}</b><br/>"
            f"<span style='font-size:10.5px;color:#475569;'>{model}</span><br/>"
            f"<div style='background:{badge_bg};color:{border_col};font-weight:bold;font-size:10.5px;border-radius:4px;padding:2px 6px;margin:3px 0;display:inline-block;border:1px solid {border_col};'>IP: {ip}</div><br/>"
            f"<span style='font-size:9.5px;color:#64748B;'><i>{desc}</i></span>"
            "</div>"
        )
        nid = add_t2(card_html, f"rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor={border_col};strokeWidth=2;arcSize=8;align=center;verticalAlign=middle;shadow=1;", 60, y_pos - 60, 280, 140)
        t2_cam_ids.append(nid)

    t2_sw = add_t2(sw_html, "rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#0284C7;strokeWidth=2.5;arcSize=8;align=center;verticalAlign=top;shadow=1;", 510, 300, 420, 370)
    t2_pc = add_t2(pc_html, "rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#1E40AF;strokeWidth=2.5;arcSize=8;align=center;verticalAlign=top;shadow=1;", 1100, 110, 480, 360)
    t2_rt = add_t2(rt_html, "rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#16A34A;strokeWidth=2.2;arcSize=8;align=center;verticalAlign=top;shadow=1;", 1100, 520, 480, 340)

    for idx, cn in enumerate(t2_cam_ids):
        add_t2(f"Cat6 PoE #{idx+1} (48V + RTSP)", "edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#EA580C;strokeWidth=2.8;fontColor=#C2410C;fontSize=10;fontStyle=1;", 0, 0, 0, 0, is_edge=True, src=cn, tgt=t2_sw)

    add_t2("Cáp LAN Gigabit Cat6 (Truyền 6 luồng RTSP ghi vào 2x SSD)", "edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#0284C7;strokeWidth=4;fontColor=#0369A1;fontSize=11;fontStyle=1;", 0, 0, 0, 0, is_edge=True, src=t2_sw, tgt=t2_pc)
    add_t2("Cáp LAN Cấp IP DHCP &amp; WiFi Debug", "edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#16A34A;strokeWidth=2.8;dashed=1;fontColor=#15803D;fontSize=10;fontStyle=1;", 0, 0, 0, 0, is_edge=True, src=t2_sw, tgt=t2_rt)
    add_t2(legend_html, "rounded=1;whiteSpace=wrap;html=1;fillColor=#F1F5F9;strokeColor=#CBD5E1;arcSize=6;", 40, 990, 1720, 45)

    xml_lines.append('      </root>')
    xml_lines.append('    </mxGraphModel>')
    xml_lines.append('  </diagram>')

    # =========================================================================
    # TAB 3 (PHỤ): CHỈ BẢNG DỰ TOÁN KINH PHÍ & LINK MUA HÀNG
    # =========================================================================
    xml_lines.append('  <diagram id="tab-bang-gia" name="Tab Riêng: Bảng Giá &amp; Link Shop">')
    xml_lines.append('    <mxGraphModel dx="1600" dy="1100" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1800" pageHeight="1150" background="#F8FAFC">')
    xml_lines.append('      <root>')
    xml_lines.append('        <mxCell id="0" />')
    xml_lines.append('        <mxCell id="1" parent="0" />')
    
    t3_cid = 2000
    def add_t3(val, style, x, y, w, h):
        nonlocal t3_cid
        t3_cid += 1
        cid = f"t3_{t3_cid}"
        val_esc = saxutils.escape(val, {'"': '&quot;'})
        style_esc = saxutils.escape(style, {'"': '&quot;'})
        xml_lines.append(f'        <mxCell id="{cid}" parent="1" vertex="1" style="{style_esc}" value="{val_esc}"><mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry" /></mxCell>')
        return cid

    h2_val = (
        "<div style='text-align:center;padding:5px;'>"
        "<b style='font-size:22px;color:#FFFFFF;'>BẢNG DỰ TOÁN KINH PHÍ CHI TIẾT &amp; LINK MUA HÀNG CHÍNH HÃNG TỪNG THIẾT BỊ</b><br/>"
        "<span style='font-size:13px;color:#93C5FD;'>Báo giá thực tế từ Siêu Thị Viễn Thông, TTG Shop, Panaco • Nhấp link mở trực tiếp trang sản phẩm</span>"
        "</div>"
    )
    add_t3(h2_val, "rounded=1;whiteSpace=wrap;html=1;fillColor=#0F172A;strokeColor=none;arcSize=6;align=center;verticalAlign=middle;", 40, 20, 1720, 75)

    for i, h in enumerate(headers):
        add_t3(f"<div style='text-align:center;'><b>{h}</b></div>", "rounded=0;whiteSpace=wrap;html=1;fillColor=#0F172A;strokeColor=#334155;fontColor=#FFFFFF;fontSize=11.5;fontStyle=1;align=center;verticalAlign=middle;", col_x[i] - 30, 110, col_w[i], 42)

    curr_y3 = 152
    for r_idx, row in enumerate(bom_items):
        stt, b64_p, name, specs, qty, price, total, shop, link = row
        row_h = 88 if stt in ["1", "3", "6"] else 80
        bg_row = "#F8FAFC" if r_idx % 2 == 1 else "#FFFFFF"
        add_t3(f"<div style='text-align:center;'><b>{stt}</b></div>", f"rounded=0;whiteSpace=wrap;html=1;fillColor={bg_row};strokeColor=#CBD5E1;fontSize=11;align=center;verticalAlign=middle;", col_x[0] - 30, curr_y3, col_w[0], row_h)
        img_html = f"<div style='text-align:center;'><img src='data:image/png;base64,{b64_p}' style='max-width:75px;max-height:{row_h-16}px;object-fit:contain;'/></div>" if b64_p else "<div style='text-align:center;font-size:10px;color:#94A3B8;'>N/A</div>"
        add_t3(img_html, f"rounded=0;whiteSpace=wrap;html=1;fillColor={bg_row};strokeColor=#CBD5E1;align=center;verticalAlign=middle;", col_x[1] - 30, curr_y3, col_w[1], row_h)
        add_t3(f"<div style='padding-left:6px;'><b><font style='font-size: 11px; color: #0F172A;'>{name.replace(chr(10), '<br/>')}</font></b></div>", f"rounded=0;whiteSpace=wrap;html=1;fillColor={bg_row};strokeColor=#CBD5E1;align=left;verticalAlign=middle;", col_x[2] - 30, curr_y3, col_w[2], row_h)
        add_t3(f"<div style='padding-left:6px;'><font style='font-size: 10px; color: #334155; line-height: 1.3;'>{specs.replace(chr(10), '<br/>')}</font></div>", f"rounded=0;whiteSpace=wrap;html=1;fillColor={bg_row};strokeColor=#CBD5E1;align=left;verticalAlign=middle;", col_x[3] - 30, curr_y3, col_w[3], row_h)
        add_t3(f"<div style='text-align:center;'><b><font style='font-size: 11px; color: #0F172A;'>{qty.replace(chr(10), '<br/>')}</font></b></div>", f"rounded=0;whiteSpace=wrap;html=1;fillColor={bg_row};strokeColor=#CBD5E1;align=center;verticalAlign=middle;", col_x[4] - 30, curr_y3, col_w[4], row_h)
        add_t3(f"<div style='text-align:right;padding-right:8px;'><font style='font-size: 11px; color: #475569;'>{price}</font></div>", f"rounded=0;whiteSpace=wrap;html=1;fillColor={bg_row};strokeColor=#CBD5E1;align=right;verticalAlign=middle;", col_x[5] - 30, curr_y3, col_w[5], row_h)
        col6_val = f"<div style='text-align:right;padding-right:10px;'><b><font style='font-size: 12px; color: #0284C7;'>{total.replace(chr(10), '<br/>')}</font></b><br/>"
        if link:
            col6_val += f"<a href='{link}' target='_blank' style='color: #2563EB; font-weight: bold; text-decoration: underline; font-size: 10.5px;'>[👉 Nhấn Mở Trang {shop}]</a></div>"
        else:
            col6_val += f"<font style='font-size: 10px; color: #64748B; font-style: italic;'>({shop})</font></div>"
        add_t3(col6_val, f"rounded=0;whiteSpace=wrap;html=1;fillColor={bg_row};strokeColor=#CBD5E1;align=right;verticalAlign=middle;", col_x[6] - 30, curr_y3, col_w[6], row_h)
        curr_y3 += row_h

    add_t3(tot_a_html, "rounded=0;whiteSpace=wrap;html=1;fillColor=#FEF2F2;strokeColor=#EF4444;strokeWidth=1.5;align=left;verticalAlign=middle;", col_x[0] - 30, curr_y3, 1720, 50)
    curr_y3 += 50
    add_t3(tot_b_html, "rounded=0;whiteSpace=wrap;html=1;fillColor=#F0FDF4;strokeColor=#22C55E;strokeWidth=1.5;align=left;verticalAlign=middle;", col_x[0] - 30, curr_y3, 1720, 50)
    curr_y3 += 50
    add_t3(depth_intro, "rounded=1;whiteSpace=wrap;html=1;fillColor=#FAF5FF;strokeColor=#A855F7;strokeWidth=1.5;arcSize=6;align=left;verticalAlign=middle;", col_x[0] - 30, curr_y3 + 15, 1720, 110)

    xml_lines.append('      </root>')
    xml_lines.append('    </mxGraphModel>')
    xml_lines.append('  </diagram>')

    # =========================================================================
    # TAB 4 (PHỤ): CHỈ HƯỚNG DẪN SETUP A-Z
    # =========================================================================
    xml_lines.append('  <diagram id="tab-setup" name="Tab Riêng: Hướng Dẫn Setup A-Z">')
    xml_lines.append('    <mxGraphModel dx="1600" dy="1100" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1800" pageHeight="1150" background="#F8FAFC">')
    xml_lines.append('      <root>')
    xml_lines.append('        <mxCell id="0" />')
    xml_lines.append('        <mxCell id="1" parent="0" />')
    
    t4_cid = 3000
    def add_t4(val, style, x, y, w, h):
        nonlocal t4_cid
        t4_cid += 1
        cid = f"t4_{t4_cid}"
        val_esc = saxutils.escape(val, {'"': '&quot;'})
        style_esc = saxutils.escape(style, {'"': '&quot;'})
        xml_lines.append(f'        <mxCell id="{cid}" parent="1" vertex="1" style="{style_esc}" value="{val_esc}"><mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry" /></mxCell>')
        return cid

    h3_val = (
        "<div style='text-align:center;padding:5px;'>"
        "<b style='font-size:22px;color:#FFFFFF;'>HƯỚNG DẪN THIẾT LẬP HỆ THỐNG TỪ A ĐẾN Z (BẤM 1 NÚT LÀ GHI HÌNH VÀO PC)</b><br/>"
        "<span style='font-size:13px;color:#93C5FD;'>Quy trình 6 bước chuẩn kỹ thuật: Lắp đặt vật lý • Cắm dây PoE • Đặt IP SADP Tool • Chia ổ SSD • Bấm chạy file BAT</span>"
        "</div>"
    )
    add_t4(h3_val, "rounded=1;whiteSpace=wrap;html=1;fillColor=#0F172A;strokeColor=none;arcSize=6;align=center;verticalAlign=middle;", 40, 20, 1720, 75)

    gy4 = 110
    col_w_g = 840
    for idx, (title, color, content) in enumerate(guide_steps):
        gx = 40 if idx % 2 == 0 else 920
        box_html = (
            "<div style='padding:8px 12px;font-family:Segoe UI, Arial;line-height:1.45;'>"
            f"<div style='background:{color};color:#FFFFFF;font-weight:bold;font-size:12px;padding:4px 8px;border-radius:4px;margin-bottom:8px;'>{title}</div>"
            f"<div style='font-size:11px;color:#1E293B;'>{content}</div>"
            "</div>"
        )
        add_t4(box_html, f"rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor={color};strokeWidth=1.8;arcSize=8;align=left;verticalAlign=top;shadow=1;", gx, gy4, col_w_g, 280)
        if idx % 2 == 1:
            gy4 += 295

    xml_lines.append('      </root>')
    xml_lines.append('    </mxGraphModel>')
    xml_lines.append('  </diagram>')

    xml_lines.append('</mxfile>')

    final_xml = "\n".join(xml_lines)
    with open(DRAWIO_PATH, "w", encoding="utf-8") as f:
        f.write(final_xml)

    print(f"File Draw.io created successfully at {DRAWIO_PATH} (Length: {len(final_xml)} chars)")
    return DRAWIO_PATH

if __name__ == "__main__":
    generate_master_drawio()
