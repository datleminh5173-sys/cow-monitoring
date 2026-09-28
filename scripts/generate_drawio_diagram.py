import xml.etree.ElementTree as ET
from pathlib import Path

def create_drawio():
    mxfile = ET.Element("mxfile", host="app.diagrams.net", modified="2026-09-24T15:45:00.000Z", agent="CowAI", version="24.0.0", type="device")
    diagram = ET.SubElement(mxfile, "diagram", id="cow-monitoring-lan", name="Sơ Đồ Kết Nối Hệ Thống Camera LAN Nội Bộ (Không Cần Wi-Fi & 4G)")
    
    model = ET.SubElement(diagram, "mxGraphModel", dx="1600", dy="1000", grid="1", gridSize="10", guides="1", tooltips="1", connect="1", arrows="1", fold="1", page="1", pageScale="1", pageWidth="1654", pageHeight="1169", background="#F8FAFC", math="0", shadow="0")
    root = ET.SubElement(model, "root")
    
    # Layer 0 & 1
    ET.SubElement(root, "mxCell", id="0")
    ET.SubElement(root, "mxCell", id="1", parent="0")
    
    cell_id = 2
    def get_id():
        nonlocal cell_id
        cid = str(cell_id)
        cell_id += 1
        return cid

    def add_shape(parent, value, style, x, y, w, h):
        cid = get_id()
        cell = ET.SubElement(root, "mxCell", id=cid, value=value, style=style, parent=parent, vertex="1")
        ET.SubElement(cell, "mxGeometry", x=str(x), y=str(y), width=str(w), height=str(h), **{"as": "geometry"})
        return cid

    def add_edge(parent, source, target, value, style, points=None):
        cid = get_id()
        edge = ET.SubElement(root, "mxCell", id=cid, value=value, style=style, parent=parent, edge="1", source=source, target=target)
        geo = ET.SubElement(edge, "mxGeometry", relative="1", **{"as": "geometry"})
        if points:
            pts_elem = ET.SubElement(geo, "Array", **{"as": "points"})
            for px, py in points:
                ET.SubElement(pts_elem, "mxPoint", x=str(px), y=str(py))
        return cid

    # Title Banner
    add_shape("1", 
              "<font style='font-size: 20px; font-weight: bold; color: #0F172A;'>HỆ THỐNG GHI HÌNH ĐA CAMERA LAN NỘI BỘ (OFFLINE 100%)</font><br><font style='font-size: 13px; color: #475569;'>Mô hình: 6 Camera IP PoE ──[Cáp Mạng Cat6]──> Switch PoE ──[LAN 1Gbps]──> PC Workstation (Lưu 2 SSD)</font>",
              "rounded=1;whiteSpace=wrap;html=1;fillColor=#E2E8F0;strokeColor=#94A3B8;strokeWidth=2;shadow=0;",
              40, 20, 1570, 70)

    # -------------------------------------------------------------
    # CONTAINER 1: KHU VỰC CHUỒNG BÒ (6 CAMERA IP POE)
    # -------------------------------------------------------------
    c1 = add_shape("1", 
                   "<b>KHU VỰC CHUỒNG BÒ TH TRUE MILK (6 CAMERA IP POE NGOÀI TRỜI)</b>",
                   "swimlane;whiteSpace=wrap;html=1;fillColor=#F1F5F9;strokeColor=#3B82F6;strokeWidth=2;startSize=30;fontColor=#1E3A8A;fontStyle=1;fontSize=13;rounded=1;",
                   40, 110, 480, 880)

    cam_data = [
        ("CAM 01: TOÀN CẢNH CHUỒNG", "192.168.1.101", "Full HD / 4MP F1.0 (25 fps)\nTheo dõi bò đứng/nằm, đếm đàn", "#2563EB", 160),
        ("CAM 02: LỐI ĐI VẮT SỮA", "192.168.1.102", "Góc ngang 90° sườn bò (25-30 fps)\nBắt Pose 16 khớp & Tật chân (Lameness)", "#2563EB", 300),
        ("CAM 03: CỬA LÙA / ĐÓN ĐẦU", "192.168.1.103", "Zoom quang / Cận cảnh đầu bò\nThu thập dữ liệu Thẻ Tai OCR", "#D97706", 440),
        ("CAM 04: DỌC MÁNG ĂN TMR", "192.168.1.104", "Full HD góc nhìn nghiêng máng\nTheo dõi hành vi ăn, tốc độ vơi cỏ", "#059669", 580),
        ("CAM 05: Ô ĐỆM NẰM NGHỈ", "192.168.1.105", "Full HD bao quát đệm cát\nĐo thời gian nằm nhai lại (Rumination)", "#059669", 720),
        ("CAM 06: KHU QUẠT LÀM MÁT", "192.168.1.106", "Full HD góc cao bao quát quạt\nPhát hiện bò tụ tập stress nhiệt (THI)", "#DC2626", 860)
    ]

    cam_ids = []
    for title, ip, desc, clr, y in cam_data:
        val = f"<b><font color='{clr}'>{title}</font></b><br>IP Tĩnh: <b>{ip}</b> (Port 554 RTSP)<br><font color='#64748B' style='font-size:11px;'>{desc}</font>"
        cid = add_shape("1", val, 
                        f"rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor={clr};strokeWidth=2;align=left;spacingLeft=15;",
                        70, y, 420, 100)
        cam_ids.append(cid)

    # -------------------------------------------------------------
    # CONTAINER 2: TỦ KỸ THUẬT & SWITCH POE
    # -------------------------------------------------------------
    c2 = add_shape("1", 
                   "<b>TỦ KỸ THUẬT TRUNG TÂM (ĐẶT GIỮA CHUỒNG)</b>",
                   "swimlane;whiteSpace=wrap;html=1;fillColor=#F8FAFC;strokeColor=#10B981;strokeWidth=2;startSize=30;fontColor=#065F46;fontStyle=1;fontSize=13;rounded=1;",
                   580, 110, 430, 880)

    # Switch Box
    sw_box = add_shape("1",
                       "<b>SWITCH POE CHUYÊN DỤNG (8 CỔNG GIGABIT)</b><br>"
                       "<font color='#059669'>Model: TP-Link TL-SF1008LP / HiLook / Hikvision</font><br><br>"
                       "• <b>Cổng 1 - 6 (PoE)</b>: Cấp nguồn 48V + Nhận Video từ 6 Cam<br>"
                       "• <b>Cổng 7 (Uplink)</b>: Nối cáp mạng Gigabit sang PC<br>"
                       "• Tốc độ: 100/1000 Mbps không gián đoạn<br>"
                       "• Chống sét 6KV, vỏ kim loại chuẩn công nghiệp",
                       "rounded=1;whiteSpace=wrap;html=1;fillColor=#ECFDF5;strokeColor=#10B981;strokeWidth=2;align=left;spacingLeft=15;",
                       610, 360, 370, 180)

    # Power Supply Note
    pwr_box = add_shape("1",
                        "<b>NGUỒN CẤP ĐIỆN 220V DUY NHẤT</b><br>"
                        "<font color='#475569' style='font-size:11px;'>"
                        "• Cắm vào ổ điện 220V tại tủ chuồng bò.<br>"
                        "• Switch PoE tự động chuyển đổi điện nuôi 6 camera.<br>"
                        "👉 <b>6 Camera ngoài chuồng KHÔNG CẦN CẮM ĐIỆN</b> (nuôi nguồn qua dây mạng LAN).</font>",
                        "rounded=1;whiteSpace=wrap;html=1;fillColor=#FEF3C7;strokeColor=#D97706;strokeWidth=1.5;align=left;spacingLeft=12;",
                        610, 600, 370, 110)

    # Feature highlight box in Switch
    note_lan = add_shape("1",
                         "<b>ƯU ĐIỂM DÂY MẠNG LAN CÔNG TRÌNH:</b><br>"
                         "<font color='#334155' style='font-size:11px;'>"
                         "✓ Chiều dài kéo dây lên tới <b>100 mét</b> mỗi sợi.<br>"
                         "✓ <b>Băng thông cực lớn</b>: 6 cam tốn 30Mbps, dây LAN chịu tới 1000Mbps.<br>"
                         "✓ <b>Không bị cản sóng</b> bởi hàng trăm thân bò hay kết cấu sắt.<br>"
                         "✓ Độ trễ &lt; 1ms, mượt mà 100%.</font>",
                         "rounded=1;whiteSpace=wrap;html=1;fillColor=#EFF6FF;strokeColor=#3B82F6;strokeWidth=1.5;align=left;spacingLeft=12;",
                         610, 750, 370, 130)

    # -------------------------------------------------------------
    # CONTAINER 3: MÁY TÍNH XỬ LÝ (PC WORKSTATION & STORAGE)
    # -------------------------------------------------------------
    c3 = add_shape("1", 
                   "<b>TRẠM LƯU TRỮ & MÁY TÍNH THỰC ĐỊA (PC WORKSTATION)</b>",
                   "swimlane;whiteSpace=wrap;html=1;fillColor=#F8FAFC;strokeColor=#6366F1;strokeWidth=2;startSize=30;fontColor=#3730A3;fontStyle=1;fontSize=13;rounded=1;",
                   1070, 110, 540, 880)

    # PC NIC Card
    pc_nic = add_shape("1",
                       "<b>CỔNG MẠNG LAN GIGABIT TRÊN PC (ETHERNET RJ45)</b><br>"
                       "Cài đặt IP Tĩnh: <b>192.168.1.100</b> (Subnet: 255.255.255.0)<br>"
                       "<font color='#475569' style='font-size:11px;'>Nhận cùng lúc 6 luồng RTSP từ Switch với băng thông dư thừa 97%</font>",
                       "rounded=1;whiteSpace=wrap;html=1;fillColor=#EEF2FF;strokeColor=#6366F1;strokeWidth=2;align=left;spacingLeft=15;",
                       1100, 170, 480, 90)

    # Python Recorder Engine
    py_engine = add_shape("1",
                          "<b>BỘ THU THẬP TỰ ĐỘNG: PYTHON MULTI-RTSP RECORDER</b><br>"
                          "<font color='#0284C7'>Script: scripts/record_multi_rtsp.py (Chạy qua chay_ghi_hinh_6_cam.bat)</font><br><br>"
                          "• Chế độ Stream Copy (<code>-c copy</code>): <b>Tải CPU máy chỉ 1% - 2%</b>.<br>"
                          "• Tự động chia nhỏ video: <b>30 phút / file</b> tránh rủi ro hỏng file.<br>"
                          "• Auto-reconnect: Tự động kết nối lại nếu có gián đoạn đường truyền.<br>"
                          "• Lưu song song 6 luồng độc lập vào các thư mục riêng biệt.",
                          "rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#0284C7;strokeWidth=2;align=left;spacingLeft=15;",
                          1100, 300, 480, 150)

    # Storage Box: 2x SSD
    ssd1 = add_shape("1",
                     "<b>Ổ ĐĨA SSD 1 (DUNG LƯỢNG 1TB - Ổ E:)</b><br>"
                     "• Lưu dữ liệu 3 Camera: <b>CAM 01, CAM 02, CAM 03</b><br>"
                     "• Dung lượng 7 ngày Full HD: ~450 GB (Còn dư > 480 GB trống)<br>"
                     "• Đường dẫn: <code>E:\\data\\sources\\raw\\videos\\CAM01..03</code>",
                     "rounded=1;whiteSpace=wrap;html=1;fillColor=#F0FDF4;strokeColor=#16A34A;strokeWidth=1.5;align=left;spacingLeft=12;",
                     1100, 490, 480, 100)

    ssd2 = add_shape("1",
                     "<b>Ổ ĐĨA SSD 2 (DUNG LƯỢNG 1TB - Ổ F:)</b><br>"
                     "• Lưu dữ liệu 3 Camera: <b>CAM 04, CAM 05, CAM 06</b><br>"
                     "• Dung lượng 7 ngày Full HD: ~450 GB (Còn dư > 480 GB trống)<br>"
                     "• Đường dẫn: <code>F:\\data\\sources\\raw\\videos\\CAM04..06</code>",
                     "rounded=1;whiteSpace=wrap;html=1;fillColor=#F0FDF4;strokeColor=#16A34A;strokeWidth=1.5;align=left;spacingLeft=12;",
                     1100, 620, 480, 100)

    # Data Summary Card
    sum_card = add_shape("1",
                         "<b>TỔNG KẾT BÀI TOÁN LƯU TRỮ 7 NGÀY (FULL HD):</b><br>"
                         "<font color='#0F172A' style='font-size:11px;'>"
                         "• Tổng số giờ video: <b>1.008 giờ video</b> (6 cam x 24h x 7 ngày).<br>"
                         "• Tổng dung lượng tiêu thụ: <b>~910 GB</b> (Nén chuẩn H.265 @ 2.0 Mbps).<br>"
                         "• Tổng dung lượng thực tế 2 ổ SSD: <b>1.862 GB</b>.<br>"
                         "👉 <b>AN TOÀN TUYỆT ĐỐI</b>: 2 ổ SSD mới đầy 50%, còn dư ~950 GB trống!</font>",
                         "rounded=1;whiteSpace=wrap;html=1;fillColor=#FEF2F2;strokeColor=#EF4444;strokeWidth=2;align=left;spacingLeft=12;",
                         1100, 750, 480, 130)

    # -------------------------------------------------------------
    # CONNECTING EDGES (DÂY CÁP MẠNG CAT6)
    # -------------------------------------------------------------
    # 6 Cameras to Switch
    edge_style_poe = "edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#2563EB;strokeWidth=2.5;fontColor=#1E40AF;fontSize=10;"
    for i, cid in enumerate(cam_ids):
        add_edge("1", cid, sw_box, f"Cáp Cat6 PoE #{i+1} (Dữ liệu + Điện)", edge_style_poe)

    # Power to Switch
    add_edge("1", pwr_box, sw_box, "Cấp điện 220V", "edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;strokeColor=#D97706;strokeWidth=2;dashed=1;")

    # Switch to PC NIC
    edge_style_uplink = "edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;strokeColor=#10B981;strokeWidth=3.5;fontColor=#065F46;fontSize=11;fontStyle=1;"
    add_edge("1", sw_box, pc_nic, "CÁP UPLINK GIGABIT 1000Mbps (Chỉ 1 sợi cáp LAN duy nhất)", edge_style_uplink)

    # PC NIC to Python Engine
    add_edge("1", pc_nic, py_engine, "Đọc 6 Luồng RTSP (Cổng 554)", "edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;strokeColor=#6366F1;strokeWidth=2.5;")

    # Python Engine to SSDs
    add_edge("1", py_engine, ssd1, "Ghi Cam 1, 2, 3 (~450GB)", "edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;strokeColor=#16A34A;strokeWidth=2;")
    add_edge("1", py_engine, ssd2, "Ghi Cam 4, 5, 6 (~450GB)", "edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;strokeColor=#16A34A;strokeWidth=2;")

    # Bottom Footer Legend
    add_shape("1",
              "<b>GHI CHÚ HỆ THỐNG:</b> &nbsp;&nbsp;&nbsp;&nbsp;"
              "<font color='#2563EB'>━━ Dây Cáp Cat6 PoE (Dẫn Video + Nuôi Điện Camera)</font> &nbsp;&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;&nbsp; "
              "<font color='#10B981'>━━ Dây Cáp Mạng LAN Gigabit sang PC</font> &nbsp;&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;&nbsp; "
              "<b>TÍNH NĂNG</b>: Offline 100% • 0đ 4G • Không Wi-Fi • Không cần Router Internet • Ổn định 24/7",
              "rounded=1;whiteSpace=wrap;html=1;fillColor=#1E293B;strokeColor=#334155;fontColor=#F8FAFC;fontSize=11;",
              40, 1010, 1570, 45)

    # Save to file
    out_path = Path("docs/so_do_ket_noi_camera_lan.drawio")
    tree = ET.ElementTree(mxfile)
    ET.indent(tree, space="  ", level=0)
    tree.write(str(out_path), encoding="utf-8", xml_declaration=True)
    print(f"Draw.io file generated successfully: {out_path.resolve()}")

if __name__ == "__main__":
    create_drawio()
