import os
import shutil
from PIL import Image
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from matplotlib.offsetbox import OffsetImage, AnnotationBbox
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls, qn

USER_PICS = {
    "camera": r"C:/Users/ADMIN/.gemini/antigravity/brain/72abbadf-19ee-4a37-b5a4-85ae387d7830/.user_uploaded/media_1790244957239.png",
    "switch": r"C:/Users/ADMIN/.gemini/antigravity/brain/72abbadf-19ee-4a37-b5a4-85ae387d7830/.user_uploaded/media_1790245068457.png",
    "router": r"C:/Users/ADMIN/.gemini/antigravity/brain/72abbadf-19ee-4a37-b5a4-85ae387d7830/.user_uploaded/media_1790245091277.png",
    "pc":     r"C:/Users/ADMIN/.gemini/antigravity/brain/72abbadf-19ee-4a37-b5a4-85ae387d7830/.user_uploaded/media_1790245431533.png",
    "ssd":    r"C:/Users/ADMIN/.gemini/antigravity/brain/72abbadf-19ee-4a37-b5a4-85ae387d7830/.user_uploaded/media_1790246055022.png",
}

IMG_DIR = r"d:/DU_AN_DAT/cow-monitoring/docs/images"
os.makedirs(IMG_DIR, exist_ok=True)

def clean_and_crop(src_path, dst_path, crop_box=None):
    im = Image.open(src_path).convert("RGBA")
    if crop_box:
        im = im.crop(crop_box)
    im.save(dst_path)

LOCAL_PICS = {
    "camera": os.path.join(IMG_DIR, "camera_hikvision.png"),
    "switch": os.path.join(IMG_DIR, "switch_poe_tplink.png"),
    "router": os.path.join(IMG_DIR, "router_teltonika_rut200.png"),
    "pc":     os.path.join(IMG_DIR, "pc_workstation.png"),
    "ssd":    os.path.join(IMG_DIR, "ssd_hiksemi_wave.png"),
}

clean_and_crop(USER_PICS["camera"], LOCAL_PICS["camera"], (10, 40, 530, 520))
clean_and_crop(USER_PICS["switch"], LOCAL_PICS["switch"], (10, 10, 540, 260))
clean_and_crop(USER_PICS["router"], LOCAL_PICS["router"])
clean_and_crop(USER_PICS["pc"], LOCAL_PICS["pc"])
clean_and_crop(USER_PICS["ssd"], LOCAL_PICS["ssd"])

# 1. Vẽ sơ đồ mạng với font Times New Roman + Chú thích rõ ràng DÂY CAT6 PoE & 2x SSD 1TB
def draw_connection_diagram():
    fig, ax = plt.subplots(figsize=(18, 11), dpi=300)
    plt.rcParams['font.serif'] = ['Times New Roman', 'DejaVu Serif']
    plt.rcParams['font.family'] = 'serif'
    
    # Background
    fig.patch.set_facecolor('#F8FAFC')
    ax.set_facecolor('#F8FAFC')
    ax.set_xlim(0, 18)
    ax.set_ylim(0, 11)
    ax.axis('off')

    # Header Title Banner
    title_box = patches.FancyBboxPatch((0.6, 9.6), 16.8, 1.15, boxstyle="round,pad=0.15",
                                        facecolor='#0F172A', edgecolor='none')
    ax.add_patch(title_box)
    ax.text(9.0, 10.3, "SƠ ĐỒ NGUYÊN LÝ KẾT NỐI HỆ THỐNG CAMERA THU THẬP DỮ LIỆU ĐÀN BÒ", 
            ha='center', va='center', color='#FFFFFF', fontsize=17, fontweight='bold', fontfamily='serif')
    ax.text(9.0, 9.88, "Công Nghệ Cấp Nguồn Cáp Mạng Cat6 PoE (Power over Ethernet) • Lưu 24/7 Vào 2x SSD 1TB NVMe • 0% Chi Phí 4G", 
            ha='center', va='center', color='#38BDF8', fontsize=12, fontfamily='serif')

    # 4 Camera bên trái (x=0.6, w=3.4, h=1.65)
    cam_y = [8.1, 6.0, 3.9, 1.8]
    cam_labels = [
        ("CAM 1 - Góc Đông Bắc", "192.168.1.61", "Máng ăn & Hành lang 1"),
        ("CAM 2 - Góc Đông Nam", "192.168.1.62", "Khu vực bò nghỉ ngơi"),
        ("CAM 3 - Góc Tây Nam",  "192.168.1.63", "Máng uống & Cổng chuồng"),
        ("CAM 4 - Góc Tây Bắc",  "192.168.1.64", "Khu vận động & Ô nằm"),
    ]

    im_cam = Image.open(LOCAL_PICS['camera'])
    im_switch = Image.open(LOCAL_PICS['switch'])
    im_router = Image.open(LOCAL_PICS['router'])
    im_pc = Image.open(LOCAL_PICS['pc'])
    im_ssd = Image.open(LOCAL_PICS['ssd'])

    # Switch trung tâm
    sw_x, sw_y = 8.8, 5.0
    sw_w, sw_h = 3.6, 3.4

    # PC Trạm (Top Right)
    pc_x, pc_y = 15.2, 7.15
    pc_w, pc_h = 4.2, 3.6

    # Router 4G (Bottom Right)
    rt_x, rt_y = 15.2, 2.5
    rt_w, rt_h = 4.2, 2.7

    # 1. Đường dây mạng Cat6 PoE từ 4 Cam vào Switch
    for idx, y in enumerate(cam_y):
        port_y = (sw_y + 0.6) - idx * 0.35
        ax.plot([4.0, 5.8, sw_x - sw_w/2], [y, y, port_y], 
                color='#EA580C', linewidth=3.0, linestyle='-', zorder=1)
        ax.plot(sw_x - sw_w/2, port_y, marker='o', markersize=6, color='#EA580C', zorder=2)
        ax.text(sw_x - sw_w/2 + 0.12, port_y, f"PoE Port {idx+1}", va='center', ha='left', 
                fontsize=8.5, fontweight='bold', color='#C2410C', fontfamily='serif', zorder=5)

    # Callout Banner to trên đường cáp mạng PoE
    poe_callout = patches.FancyBboxPatch((4.05, 4.0), 2.5, 1.6, boxstyle="round,pad=0.08",
                                        facecolor='#FFF7ED', edgecolor='#FB923C', linewidth=1.5, zorder=3)
    ax.add_patch(poe_callout)
    ax.text(5.3, 5.25, "DÂY MẠNG CAT6 PoE", ha='center', va='center', 
            fontsize=9.5, fontweight='bold', color='#C2410C', fontfamily='serif', zorder=4)
    ax.text(5.3, 4.85, "• Cáp UTP đúc sẵn chống nước", ha='center', va='center', 
            fontsize=8, color='#7C2D12', fontfamily='serif', zorder=4)
    ax.text(5.3, 4.52, "• Vừa cấp nguồn 48V vừa lấy video", ha='center', va='center', 
            fontsize=8, color='#7C2D12', fontfamily='serif', zorder=4)
    ax.text(5.3, 4.2, "• KHÔNG cần kéo điện ra chuồng", ha='center', va='center', 
            fontsize=8, fontweight='bold', color='#DC2626', fontfamily='serif', zorder=4)

    # Đường dây Switch sang PC
    pc_conn_y = sw_y + 0.5
    ax.plot([sw_x + sw_w/2, 11.8, pc_x - pc_w/2], [pc_conn_y, pc_conn_y, pc_y], 
            color='#0284C7', linewidth=3.4, linestyle='-', zorder=1)
    ax.plot(sw_x + sw_w/2, pc_conn_y, marker='o', markersize=6, color='#0284C7', zorder=2)
    ax.plot(pc_x - pc_w/2, pc_y, marker='o', markersize=6, color='#0284C7', zorder=2)
    
    # Badge Port 5 (Uplink)
    p5_badge = patches.FancyBboxPatch((10.75, pc_conn_y + 0.08), 1.35, 0.35, boxstyle="round,pad=0.04",
                                      facecolor='#EFF6FF', edgecolor='#93C5FD', linewidth=1, zorder=4)
    ax.add_patch(p5_badge)
    ax.text(11.42, pc_conn_y + 0.25, "Port 5 (Uplink)", va='center', ha='center', 
            fontsize=8.5, fontweight='bold', color='#0284C7', fontfamily='serif', zorder=5)

    # Đường dây Switch sang Router
    rt_conn_y = sw_y - 0.5
    ax.plot([sw_x + sw_w/2, 11.8, rt_x - rt_w/2], [rt_conn_y, rt_conn_y, rt_y], 
            color='#16A34A', linewidth=2.8, linestyle='--', zorder=1)
    ax.plot(sw_x + sw_w/2, rt_conn_y, marker='o', markersize=6, color='#16A34A', zorder=2)
    ax.plot(rt_x - rt_w/2, rt_y, marker='o', markersize=6, color='#16A34A', zorder=2)
    
    # Badge Port 6 (LAN)
    p6_badge = patches.FancyBboxPatch((10.8, rt_conn_y + 0.08), 1.25, 0.35, boxstyle="round,pad=0.04",
                                      facecolor='#F0FDF4', edgecolor='#86EFAC', linewidth=1, zorder=4)
    ax.add_patch(p6_badge)
    ax.text(11.42, rt_conn_y + 0.25, "Port 6 (LAN)", va='center', ha='center', 
            fontsize=8.5, fontweight='bold', color='#16A34A', fontfamily='serif', zorder=5)

    # 2. Vẽ 4 Khối Camera (bên trái)
    for idx, y in enumerate(cam_y):
        card = patches.FancyBboxPatch((0.6, y - 0.8), 3.4, 1.65, boxstyle="round,pad=0.1",
                                      facecolor='#FFFFFF', edgecolor='#CBD5E1', linewidth=1.5, zorder=3)
        ax.add_patch(card)
        
        imagebox = OffsetImage(im_cam, zoom=0.16)
        ab = AnnotationBbox(imagebox, (1.3, y), frameon=False, zorder=4)
        ax.add_artist(ab)
        
        name, ip, desc = cam_labels[idx]
        ax.text(2.65, y + 0.52, name, ha='center', va='center', fontsize=9.5, fontweight='bold', color='#0F172A', fontfamily='serif', zorder=4)
        ax.text(2.65, y + 0.25, "Hikvision 4MP IP67 PoE", ha='center', va='center', fontsize=8.5, color='#64748B', fontfamily='serif', zorder=4)
        
        ip_badge = patches.FancyBboxPatch((1.95, y - 0.2), 1.4, 0.32, boxstyle="round,pad=0.04",
                                          facecolor='#FEF2F2', edgecolor='#F87171', linewidth=1, zorder=4)
        ax.add_patch(ip_badge)
        ax.text(2.65, y - 0.04, ip, ha='center', va='center', fontsize=9, fontweight='bold', color='#DC2626', fontfamily='serif', zorder=5)
        ax.text(2.65, y - 0.45, desc, ha='center', va='center', fontsize=7.5, fontstyle='italic', color='#334155', fontfamily='serif', zorder=4)

    # 3. Khối Switch PoE ở trung tâm
    sw_card = patches.FancyBboxPatch((sw_x - sw_w/2, sw_y - sw_h/2), sw_w, sw_h, boxstyle="round,pad=0.12",
                                     facecolor='#FFFFFF', edgecolor='#0284C7', linewidth=2.2, zorder=3)
    ax.add_patch(sw_card)
    
    sw_header = patches.FancyBboxPatch((sw_x - sw_w/2, sw_y + sw_h/2 - 0.55), sw_w, 0.55, boxstyle="round,pad=0.04",
                                       facecolor='#0284C7', edgecolor='none', zorder=4)
    ax.add_patch(sw_header)
    ax.text(sw_x, sw_y + sw_h/2 - 0.28, "SWITCH TRUNG TÂM CẤP NGUỒN POE", ha='center', va='center', 
            fontsize=10.5, fontweight='bold', color='#FFFFFF', fontfamily='serif', zorder=5)
    
    imagebox_sw = OffsetImage(im_switch, zoom=0.28)
    ab_sw = AnnotationBbox(imagebox_sw, (sw_x, sw_y + 0.42), frameon=False, zorder=4)
    ax.add_artist(ab_sw)
    
    ax.text(sw_x, sw_y - 0.32, "TP-Link TL-SF1008LP", ha='center', va='center', 
            fontsize=11.5, fontweight='bold', color='#0F172A', fontfamily='serif', zorder=4)
    ax.text(sw_x, sw_y - 0.6, "Switch 8-Port (4-Port PoE Chuẩn 41W)", ha='center', va='center', 
            fontsize=9.5, fontweight='bold', color='#0369A1', fontfamily='serif', zorder=4)
    
    features_sw = [
        "• Bơm nguồn 48V trực tiếp qua dây cáp Cat6",
        "• Hỗ trợ kéo xa tới 250m (Chế độ Extend chuồng rộng)",
        "• Hoạt động độc lập, tự nhận diện camera"
    ]
    for idx, f in enumerate(features_sw):
        ax.text(sw_x, sw_y - 0.9 - idx*0.23, f, ha='center', va='center', 
                fontsize=8, color='#334155', fontfamily='serif', zorder=4)

    # 4. Khối PC Thu Thập + 2x SSD 1TB Hiksemi Wave (Top Right)
    pc_card = patches.FancyBboxPatch((pc_x - pc_w/2, pc_y - pc_h/2), pc_w, pc_h, boxstyle="round,pad=0.12",
                                     facecolor='#FFFFFF', edgecolor='#2563EB', linewidth=2.2, zorder=3)
    ax.add_patch(pc_card)
    
    pc_header = patches.FancyBboxPatch((pc_x - pc_w/2, pc_y + pc_h/2 - 0.55), pc_w, 0.55, boxstyle="round,pad=0.04",
                                       facecolor='#1E40AF', edgecolor='none', zorder=4)
    ax.add_patch(pc_header)
    ax.text(pc_x, pc_y + pc_h/2 - 0.28, "MÁY TÍNH TRẠM & 2X SSD 1TB NVMe", ha='center', va='center', 
            fontsize=10.5, fontweight='bold', color='#FFFFFF', fontfamily='serif', zorder=5)
    
    # Ảnh PC (trái) và Ảnh SSD (phải) đặt ở nửa trên
    imagebox_pc = OffsetImage(im_pc, zoom=0.48)
    ab_pc = AnnotationBbox(imagebox_pc, (pc_x - 1.1, pc_y + 0.60), frameon=False, zorder=4)
    ax.add_artist(ab_pc)

    imagebox_ssd = OffsetImage(im_ssd, zoom=0.25)
    ab_ssd = AnnotationBbox(imagebox_ssd, (pc_x + 1.1, pc_y + 0.60), frameon=False, zorder=4)
    ax.add_artist(ab_ssd)
    
    # Nhãn thiết bị dưới ảnh
    ax.text(pc_x - 1.1, pc_y + 0.08, "Main PC (192.168.1.100)", ha='center', va='center', 
            fontsize=8.5, fontweight='bold', color='#0F172A', fontfamily='serif', zorder=4)
    ax.text(pc_x + 1.1, pc_y + 0.08, "2x SSD 1TB Hiksemi Wave", ha='center', va='center', 
            fontsize=8.5, fontweight='bold', color='#1D4ED8', fontfamily='serif', zorder=4)
    
    features_pc = [
        "• Tốc độ NVMe cực nhanh (>2000 MB/s), ghi 4 cam mượt mà",
        "• Dung lượng khả dụng ~1.850 GB (Chứa trọn 7 ngày ghi hình)",
        "• Script Python RTSP FFmpeg copy (CPU tải cực nhẹ ~2%)",
        "• Lưu độc lập vào SSD, 0% dùng dung lượng Internet/4G"
    ]
    for idx, f in enumerate(features_pc):
        ax.text(pc_x, pc_y - 0.32 - idx*0.24, f, ha='center', va='center', 
                fontsize=8, color='#1E3A8A', fontfamily='serif', zorder=4)

    # 5. Khối Router 4G Công Nghiệp (Bottom Right)
    rt_card = patches.FancyBboxPatch((rt_x - rt_w/2, rt_y - rt_h/2), rt_w, rt_h, boxstyle="round,pad=0.12",
                                     facecolor='#FFFFFF', edgecolor='#16A34A', linewidth=2.0, zorder=3)
    ax.add_patch(rt_card)
    
    rt_header = patches.FancyBboxPatch((rt_x - rt_w/2, rt_y + rt_h/2 - 0.52), rt_w, 0.52, boxstyle="round,pad=0.04",
                                       facecolor='#16A34A', edgecolor='none', zorder=4)
    ax.add_patch(rt_header)
    ax.text(rt_x, rt_y + rt_h/2 - 0.26, "ROUTER 4G CÔNG NGHIỆP (TÙY CHỌN MỞ RỘNG)", ha='center', va='center', 
            fontsize=10, fontweight='bold', color='#FFFFFF', fontfamily='serif', zorder=5)
    
    imagebox_rt = OffsetImage(im_router, zoom=0.22)
    ab_rt = AnnotationBbox(imagebox_rt, (rt_x - 1.3, rt_y + 0.22), frameon=False, zorder=4)
    ax.add_artist(ab_rt)
    
    ax.text(rt_x + 0.5, rt_y + 0.48, "Teltonika RUT200", ha='center', va='center', 
            fontsize=11, fontweight='bold', color='#0F172A', fontfamily='serif', zorder=4)
    ax.text(rt_x + 0.5, rt_y + 0.22, "IP: 192.168.1.1 (Gateway)", ha='center', va='center', 
            fontsize=9.5, fontweight='bold', color='#16A34A', fontfamily='serif', zorder=4)
    ax.text(rt_x + 0.5, rt_y - 0.02, "SIM 4G LTE Công nghiệp", ha='center', va='center', 
            fontsize=9, color='#475569', fontfamily='serif', zorder=4)
    
    features_rt = [
        "• Vỏ nhôm IP30, chịu nhiệt khắc nghiệt chuồng trại -40°C đến 75°C",
        "• Phát WiFi tại chỗ cho điện thoại & laptop kỹ thuật viên",
        "• Hỗ trợ mở rộng điều khiển & giám sát từ xa qua VPN"
    ]
    for idx, f in enumerate(features_rt):
        ax.text(rt_x, rt_y - 0.4 - idx*0.22, f, ha='center', va='center', 
                fontsize=8, color='#14532D', fontfamily='serif', zorder=4)

    # 6. Legend Banner ở dưới cùng
    legend_box = patches.FancyBboxPatch((0.6, 0.12), 16.8, 0.65, boxstyle="round,pad=0.1",
                                         facecolor='#F1F5F9', edgecolor='#CBD5E1', linewidth=1)
    ax.add_patch(legend_box)
    
    ax.plot([1.0, 1.6], [0.44, 0.44], color='#EA580C', linewidth=3.5)
    ax.text(1.75, 0.44, "Cáp mạng Cat6 PoE (Cấp nguồn 48V + Tín hiệu video RTSP 4MP qua 1 sợi duy nhất)", va='center', fontsize=9, color='#0F172A', fontweight='bold', fontfamily='serif')
    
    ax.plot([8.2, 8.8], [0.44, 0.44], color='#0284C7', linewidth=3.5)
    ax.text(8.95, 0.44, "Cáp mạng Cat6 LAN Gigabit nối PC (Ghi vào 2x SSD 1TB)", va='center', fontsize=9, color='#0F172A', fontweight='bold', fontfamily='serif')

    ax.plot([14.2, 14.8], [0.44, 0.44], color='#16A34A', linewidth=2.8, linestyle='--')
    ax.text(14.95, 0.44, "Cáp LAN nối Router 4G / WiFi (Tùy chọn)", va='center', fontsize=9, color='#0F172A', fontweight='bold', fontfamily='serif')

    plt.tight_layout()
    diagram_path = r"d:/DU_AN_DAT/cow-monitoring/docs/so_do_ket_noi_thiet_bi.png"
    plt.savefig(diagram_path, dpi=300, bbox_inches='tight')
    plt.close()
    print("Updated connection diagram with PoE & SSD at:", diagram_path)
    return diagram_path

# 2. Tạo Báo Cáo Word Chi Tiết với Times New Roman, Dây Cat6 PoE và 2x SSD 1TB Hiksemi Wave
def set_table_borders(table, color="CBD5E1", sz="6", val="single"):
    tblPr = table._tbl.tblPr
    tblBorders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="none"/>'
        f'<w:right w:val="none"/>'
        f'<w:insideH w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="none"/>'
        f'</w:tblBorders>'
    )
    tblPr.append(tblBorders)

def set_cell_margins(cell, top=140, bottom=140, left=160, right=160):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(
        f'<w:tcMar {nsdecls("w")}>'
        f'<w:top w:w="{top}" w:type="dxa"/>'
        f'<w:bottom w:w="{bottom}" w:type="dxa"/>'
        f'<w:left w:w="{left}" w:type="dxa"/>'
        f'<w:right w:w="{right}" w:type="dxa"/>'
        f'</w:tcMar>'
    )
    tcPr.append(tcMar)

def generate_word_report(diagram_img_path):
    doc = docx.Document()
    
    style_normal = doc.styles['Normal']
    style_normal.font.name = 'Times New Roman'
    style_normal.font.size = Pt(13)
    style_normal.font.color.rgb = RGBColor(30, 41, 59)
    style_normal.paragraph_format.line_spacing = 1.25
    style_normal.paragraph_format.space_after = Pt(6)
    
    rFonts = style_normal.element.rPr.get_or_add_rFonts()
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
    sub_run = sub_p.add_run("Công nghệ Cáp mạng PoE độc lập • Ghi hình liên tục 24/7 vào 2x SSD 1TB NVMe • 0% Chi phí 4G")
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
        [("Dự án:", True), ("Giám sát & Phân tích hành vi đàn bò bằng AI", False),
         ("Đơn vị thực hiện:", True), ("Nhóm Kỹ thuật & Nghiên cứu AI", False)],
        [("Thời gian thu thập:", True), ("Ghi hình 24/7 liên tục 7 ngày (2x SSD 1TB)", False),
         ("Kênh mua sắm đề xuất:", True), ("Siêu Thị Viễn Thông & TTG Shop (Đầy đủ VAT)", False)]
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
            r1.font.size = Pt(11.5)
            r2 = p.add_run(c2_t)
            r2.font.name = "Times New Roman"
            r2.font.size = Pt(11.5)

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

    # I. MỤC TIÊU VÀ YÊU CẦU DỰ ÁN
    add_heading_1("I. MỤC TIÊU VÀ YÊU CẦU DỰ ÁN")
    
    p1 = doc.add_paragraph()
    p1.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p1.paragraph_format.space_after = Pt(6)
    p1.paragraph_format.line_spacing = 1.25
    r_bold1 = p1.add_run("1. Mục tiêu cốt lõi: ")
    r_bold1.font.bold = True
    p1.add_run("Triển khai lắp đặt hệ thống 4 camera tại 4 góc chuồng bò để ghi hình độ phân giải cao liên tục 24/24h trong vòng 7 ngày. Dữ liệu video thu thập sẽ được lưu trữ an toàn trên 2 ổ SSD NVMe 1TB chuyên dụng để làm tập dữ liệu (dataset) huấn luyện mô hình thị giác máy tính AI (Computer Vision) nhận diện: bò ăn, bò uống nước, bò đứng/nằm, bò nhai lại, phát hiện sớm dấu hiệu ủ bệnh, sốt hoặc đi khập khiễng.")

    p2 = doc.add_paragraph()
    p2.paragraph_format.space_after = Pt(4)
    r_bold2 = p2.add_run("2. Các nguyên lý và tiêu chuẩn kỹ thuật bắt buộc:")
    r_bold2.font.bold = True

    reqs = [
        ("Sử dụng công nghệ Cáp mạng Cat6 PoE (Power over Ethernet): ", 
         "Mỗi camera ở 4 góc chuồng chỉ cần chạy đúng 1 sợi dây cáp mạng Cat6 duy nhất về Switch PoE trung tâm. Sợi dây cáp Cat6 này đảm nhiệm cùng lúc 2 nhiệm vụ: (1) Cấp nguồn điện một chiều 48V an toàn cho camera và (2) Truyền tín hiệu hình ảnh video 4MP tốc độ cao. Giải pháp này giúp chuồng bò hoàn toàn KHÔNG phải kéo dây điện 220V ra từng góc, triệt tiêu nguy cơ cháy nổ, chuột cắn dây điện và an toàn tuyệt đối khi công nhân xịt nước rửa chuồng trại."),
        ("Hoàn toàn không tốn tiền mạng Internet / 4G khi ghi hình: ", 
         "Dữ liệu video 4MP truyền trực tiếp từ Camera qua Switch PoE vào thẳng PC theo mạng LAN nội bộ. Quá trình ghi hình 24/7 hoàn toàn không đẩy lên cloud, không tốn bất kỳ kilobyte 4G nào và không bao giờ bị nghẽn mạng do thời tiết hay mất sóng."),
        ("Lưu trữ tốc độ cao trên 2x SSD NVMe 1TB Hiksemi Wave: ", 
         "Trang bị 2 ổ SSD chuẩn NVMe M.2 PCIe Gen3x4 với tốc độ đọc ghi vượt trội (>2000 MB/s), đảm bảo máy tính tiếp nhận đồng thời 4 luồng ghi video 24/7 liên tục mà không bị nghẽn cổ chai I/O hay rơi rụng khung hình (frame drop)."),
        ("Độ bền bỉ và chuẩn hình ảnh AI: ", 
         "Camera Hikvision đạt chuẩn chống nước bụi IP67 ngoài trời, chịu ẩm và hơi amoniac. Độ phân giải 4MP kèm ống kính 2.8mm (góc rộng 104°) bao quát toàn diện chuồng, có đèn đêm Smart Hybrid Light giúp nhận diện rõ màu sắc bò ban đêm.")
    ]
    for b_title, b_desc in reqs:
        bp = doc.add_paragraph(style='List Bullet')
        bp.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        bp.paragraph_format.space_after = Pt(4)
        bp.paragraph_format.line_spacing = 1.2
        r_bt = bp.add_run(b_title)
        r_bt.font.name = "Times New Roman"
        r_bt.font.bold = True
        r_bt.font.size = Pt(12.5)
        r_bd = bp.add_run(b_desc)
        r_bd.font.name = "Times New Roman"
        r_bd.font.size = Pt(12.5)

    # II. SƠ ĐỒ KẾT NỐI TỔNG THỂ HỆ THỐNG
    add_heading_1("II. SƠ ĐỒ NGUYÊN LÝ KẾT NỐI HỆ THỐNG")
    p_diag = doc.add_paragraph()
    p_diag.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p_diag.paragraph_format.space_after = Pt(8)
    p_diag.paragraph_format.line_spacing = 1.25
    p_diag.add_run("Sơ đồ dưới đây thể hiện luồng kết nối hoàn chỉnh: 4 Camera góc chuồng kết nối bằng cáp Cat6 PoE về Switch trung tâm, Switch truyền toàn bộ dữ liệu về PC trang bị 2x SSD 1TB NVMe, và kết nối mở rộng Router 4G công nghiệp:")

    diag_p = doc.add_paragraph()
    diag_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    diag_p.paragraph_format.space_after = Pt(4)
    diag_run = diag_p.add_run()
    diag_run.add_picture(diagram_img_path, width=Inches(6.6))

    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.space_after = Pt(12)
    c_run = cap.add_run("Hình 1: Sơ đồ nguyên lý mạng LAN PoE nội bộ và hệ thống lưu trữ 2x SSD 1TB chuồng bò")
    c_run.font.name = "Times New Roman"
    c_run.font.italic = True
    c_run.font.size = Pt(10.5)
    c_run.font.color.rgb = RGBColor(100, 116, 139)

    # III. DANH MỤC THIẾT BỊ VÀ DỰ TOÁN KINH PHÍ CHI TIẾT
    add_heading_1("III. DANH MỤC THIẾT BỊ LỰA CHỌN VÀ DỰ TOÁN KINH PHÍ CHI TIẾT")
    
    p_tab_intro = doc.add_paragraph()
    p_tab_intro.paragraph_format.space_after = Pt(6)
    p_tab_intro.add_run("Bảng kê chi tiết toàn bộ vật tư phần cứng, đơn giá chính hãng và thành tiền:")

    table = doc.add_table(rows=1, cols=6)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table, color="94A3B8", sz="6")
    
    headers = ["Hình ảnh", "Tên thiết bị & Model", "Thông số kỹ thuật chính", "SL", "Đơn giá", "Thành tiền (VAT)"]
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
         "• Độ phân giải 4MP (2560x1440), Ống kính 2.8mm (góc nhìn 104°)\n• Đèn đêm Smart Hybrid Light có màu\n• Chuẩn IP67 chống nước/bụi chuồng trại\n• Hỗ trợ PoE 802.3af, Mic thu âm tích hợp", "04", "1.280.000 đ", "5.120.000 đ"),
        
        (LOCAL_PICS["switch"], "Switch PoE TP-Link\nTL-SF1008LP", 
         "• 8 Cổng 10/100Mbps (4 cổng PoE tổng 41W)\n• Chế độ Extend truyền xa tới 250m\n• Cắm là chạy độc lập, tự cấp nguồn cho camera\n• Chuẩn công nghiệp cắm nguồn 220V adapter", "01", "710.000 đ", "710.000 đ"),
        
        (LOCAL_PICS["ssd"], "Ổ cứng SSD 1TB Hiksemi\nWave M.2 NVMe PCIe", 
         "• Chuẩn M.2 2280 NVMe PCIe Gen3 x4\n• Tốc độ đọc ghi cao (>2000 MB/s)\n• Dung lượng 1TB (1024GB) x 2 cái = 2TB\n• Chuyên dụng lưu trữ video liên tục 24/7\n• Bảo hành chính hãng 36 tháng (TTG Shop)", "02", "1.390.000 đ", "2.780.000 đ"),
        
        (None, "Dây cáp mạng Cat6\nNgoài trời đúc sẵn 2 đầu", 
         "• Cáp Cat6 UTP đồng nguyên chất, vỏ chống nước\n• Bấm đúc sẵn 2 đầu RJ45 có chụp cao su bảo vệ\n• 4 sợi kéo 4 góc chuồng (25m/sợi) + 1 sợi cắm PC\n• Chịu lực kéo, chống chuột cắn, chống ẩm", "05 sợi\n(~105m)", "100.000 đ\n(bình quân)", "500.000 đ"),
        
        (LOCAL_PICS["pc"], "Máy tính trạm thu thập\n(Main PC hiện có)", 
         "• Máy case có sẵn nguồn & card đồ họa\n• Cắm 2 ổ SSD Hiksemi Wave 1TB vào bo mạch\n• Chạy script Python tự động lấy luồng RTSP\n• CPU cực nhẹ (~2% do FFmpeg stream copy)", "01 bộ", "Có sẵn", "0 đ"),
        
        (LOCAL_PICS["router"], "Router 4G Công nghiệp\nTeltonika RUT200\n(Tùy chọn mở rộng)", 
         "• Vỏ nhôm IP30, chịu nhiệt -40°C đến +75°C\n• 4G LTE Cat 4 + Phát WiFi tại chuồng\n• Phục vụ xem từ xa & VPN khi cần", "01", "3.600.000 đ", "3.600.000 đ\n(Tùy chọn)"),
    ]

    for pic_path, name, specs, qty, price, total in items:
        row_cells = table.add_row().cells
        # Cột 0: Ảnh
        p_img = row_cells[0].paragraphs[0]
        p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
        if pic_path and os.path.exists(pic_path):
            run_img = p_img.add_run()
            run_img.add_picture(pic_path, width=Inches(0.95))
        else:
            p_img.add_run("Cat6 Cable\nOutdoor").font.size = Pt(8.5)
        
        # Cột 1: Tên
        row_cells[1].text = name
        # Cột 2: Thông số
        row_cells[2].text = specs
        # Cột 3: SL
        row_cells[3].text = qty
        row_cells[3].paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
        # Cột 4: Đơn giá
        row_cells[4].text = price
        row_cells[4].paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.RIGHT
        # Cột 5: Thành tiền
        row_cells[5].text = total
        row_cells[5].paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.RIGHT

        for idx, c in enumerate(row_cells):
            set_cell_margins(c, top=80, bottom=80, left=80, right=80)
            if idx > 0:
                p = c.paragraphs[0]
                p.paragraph_format.line_spacing = 1.15
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(9.5)

    doc.add_paragraph().paragraph_format.space_after = Pt(4)

    # Dự toán tổng kết
    cost_p = doc.add_paragraph()
    cost_p.paragraph_format.space_after = Pt(4)
    cost_p.paragraph_format.line_spacing = 1.25
    r_c1 = cost_p.add_run("1. Tổng kinh phí GÓI CỐT LÕI (Thu thập & Lưu trữ nội bộ 24/7 trên PC): ")
    r_c1.font.bold = True
    r_c2 = cost_p.add_run("9.110.000 VNĐ\n")
    r_c2.font.bold = True
    r_c2.font.color.rgb = RGBColor(220, 38, 38)
    cost_p.add_run("   • Gồm: 4 Camera Hikvision 4MP (5.120.000đ) + 1 Switch PoE TP-Link (710.000đ) + 2 Ổ cứng SSD 1TB NVMe Hiksemi Wave (2.780.000đ) + Dây cáp mạng Cat6 đúc sẵn (500.000đ).\n")
    cost_p.add_run("   • Giải pháp này đầy đủ 100% để bấm nút ghi hình liên tục 7 ngày đêm mà không cần mua thêm bất kỳ phụ kiện nào khác.")

    cost_p2 = doc.add_paragraph()
    cost_p2.paragraph_format.space_after = Pt(10)
    cost_p2.paragraph_format.line_spacing = 1.25
    r_c3 = cost_p2.add_run("2. Tổng kinh phí GÓI MỞ RỘNG (Trang bị thêm Router 4G công nghiệp Teltonika RUT200): ")
    r_c3.font.bold = True
    r_c4 = cost_p2.add_run("12.710.000 VNĐ\n")
    r_c4.font.bold = True
    r_c4.font.color.rgb = RGBColor(16, 149, 193)
    cost_p2.add_run("   • Dành cho trường hợp sau này muốn mở rộng phát WiFi tại chuồng hoặc gắn SIM 4G để theo dõi camera trực tiếp từ xa qua điện thoại.")

    # IV. TÍNH TOÁN BĂNG THÔNG VÀ DUNG LƯỢNG LƯU TRỮ
    add_heading_1("IV. TÍNH TOÁN BĂNG THÔNG VÀ KHẢ NĂNG ĐÁP ỨNG CỦA 2X SSD 1TB")
    
    calcs = [
        ("1. Băng thông dữ liệu (Bitrate mỗi camera): ", "Mỗi camera chuẩn nén H.265 ở độ phân giải 4MP (15 khung hình/giây) tiêu thụ trung bình 2.000 Kbps (~250 KB/s)."),
        ("2. Dung lượng 1 camera ghi liên tục trong 24 giờ: ", "250 KB/s × 86.400 giây ≈ 21,6 GB / camera / ngày."),
        ("3. Tổng dung lượng cả 4 camera ghi liên tục trong 7 ngày: ", "21,6 GB × 4 camera × 7 ngày = 604,8 GB (Tính cả mức trần dao động khung cảnh ban ngày tối đa ~850 GB)."),
        ("4. Khả năng đáp ứng tuyệt vời của 2 ổ SSD Hiksemi Wave 1TB: ", "Với 2 ổ SSD NVMe 1TB (Tổng dung lượng khả dụng ~1.850 GB), hệ thống hoàn toàn dư sức chứa trọn vẹn 7 ngày ghi hình của 4 camera, và vẫn còn trống hơn 1.000 GB cho hệ điều hành, cài đặt Python, môi trường PyTorch / YOLO và các công cụ xử lý mô hình AI.")
    ]
    for c_title, c_desc in calcs:
        p_c = doc.add_paragraph()
        p_c.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p_c.paragraph_format.space_after = Pt(4)
        p_c.paragraph_format.line_spacing = 1.25
        rc_t = p_c.add_run(c_title)
        rc_t.font.bold = True
        rc_t.font.name = "Times New Roman"
        rc_t.font.size = Pt(12.5)
        rc_d = p_c.add_run(c_desc)
        rc_d.font.name = "Times New Roman"
        rc_d.font.size = Pt(12.5)

    # V. KẾ HOẠCH TRIỂN KHAI 4 BƯỚC
    add_heading_1("V. KẾ HOẠCH TRIỂN KHAI 4 BƯỚC CHI TIẾT")
    steps = [
        ("Bước 1: Mua sắm và Chuẩn bị thiết bị", "Đặt mua 4 camera Hikvision DS-2CD1043G2-LIUF (tiêu cự 2.8mm), 1 Switch PoE TP-Link TL-SF1008LP, 5 sợi dây cáp mạng Cat6 đúc sẵn tại Siêu Thị Viễn Thông (sieuthivienthong.com); Đặt mua 2 ổ SSD Hiksemi Wave 1TB NVMe M.2 tại TTG Shop (ttgshop.vn)."),
        ("Bước 2: Lắp đặt cơ khí và Đi dây Cat6 PoE tại chuồng", "Bắt vít cố định 4 camera tại 4 góc chuồng ở độ cao 2.8m - 3.2m, chúc góc xuống 30° - 45°. Kéo mỗi góc 1 sợi cáp mạng Cat6 PoE dọc theo xà gồ chuồng về cắm vào cổng 1-4 của Switch PoE trung tâm. Cắm nguồn 220V cho adapter của Switch. Không cần kéo điện ra các góc chuồng."),
        ("Bước 3: Lắp SSD vào PC, Đặt IP tĩnh và Kiểm tra mạng", "Gắn 2 ổ SSD Hiksemi Wave 1TB vào khe M.2 trên mainboard PC. Cắm dây mạng từ cổng số 5 của Switch vào PC. Cài đặt IP tĩnh cho PC là 192.168.1.100. Dùng phần mềm Hikvision SADP Tool trên PC để gán IP tĩnh cho 4 camera từ 192.168.1.61 đến 192.168.1.64."),
        ("Bước 4: Kích hoạt kịch bản ghi hình tự động 24/7", "Khởi chạy file kịch bản tự động 'chay_ghi_hinh_6_cam.bat' trên máy tính. Script Python sẽ tự động kết nối luồng RTSP của 4 camera, dùng FFmpeg stream copy ghi trực tiếp file MP4 (mỗi đoạn 30 phút) vào ổ SSD, đảm bảo an toàn dữ liệu và tải CPU chỉ ~2%.")
    ]
    for st_title, st_desc in steps:
        sp = doc.add_paragraph()
        sp.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        sp.paragraph_format.space_after = Pt(5)
        sp.paragraph_format.line_spacing = 1.25
        st_r = sp.add_run(st_title + ": ")
        st_r.font.bold = True
        st_r.font.name = "Times New Roman"
        st_r.font.size = Pt(12.5)
        st_r.font.color.rgb = RGBColor(15, 23, 42)
        desc_r = sp.add_run(st_desc)
        desc_r.font.name = "Times New Roman"
        desc_r.font.size = Pt(12.5)

    # VI. KẾT LUẬN VÀ KIẾN NGHỊ
    add_heading_1("VI. KẾT LUẬN VÀ KIẾN NGHỊ")
    p_end = doc.add_paragraph()
    p_end.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p_end.paragraph_format.space_after = Pt(8)
    p_end.paragraph_format.line_spacing = 1.25
    p_end.add_run("Phương án xây dựng mạng LAN PoE nội bộ kết hợp lưu trữ trên 2 ổ SSD Hiksemi Wave 1TB NVMe là giải pháp tối ưu và an toàn nhất cho mục tiêu thu thập dữ liệu đàn bò: Chi phí đầu tư trọn gói cốt lõi chỉ 9,11 triệu đồng (đã có đủ cả camera, switch PoE, dây mạng và 2 ổ SSD 1TB), độ tin cậy tuyệt đối (ghi hình liên tục 24/7 không gián đoạn, 0% chi phí viễn thông 4G), hình ảnh chuẩn AI 4MP. Kính đề xuất cấp quản lý phê duyệt kế hoạch để triển khai mua sắm và lắp đặt đúng tiến độ.")

    doc_path = r"d:/DU_AN_DAT/cow-monitoring/docs/Bao_Cao_Ke_Hoach_Setup_Camera_Thu_Thap_Data_Bo_v2.docx"
    doc_path_v3 = r"d:/DU_AN_DAT/cow-monitoring/docs/Bao_Cao_Ke_Hoach_Setup_Camera_Thu_Thap_Data_Bo_v3.docx"
    
    saved_path = doc_path
    try:
        doc.save(doc_path)
    except PermissionError:
        doc.save(doc_path_v3)
        saved_path = doc_path_v3
        
    print("Generated Word Report at:", saved_path)
    return saved_path

if __name__ == "__main__":
    diag_path = draw_connection_diagram()
    report_path = generate_word_report(diag_path)
    print("ALL FINISHED SUCCESSFULLY!")
