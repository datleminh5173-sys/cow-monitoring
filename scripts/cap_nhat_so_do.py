import os
from PIL import Image
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from matplotlib.offsetbox import OffsetImage, AnnotationBbox

IMG_DIR = r"d:/DU_AN_DAT/cow-monitoring/docs/images"
LOCAL_PICS = {
    "camera": os.path.join(IMG_DIR, "camera_hikvision.png"),
    "switch": os.path.join(IMG_DIR, "switch_poe_tplink.png"),
    "router": os.path.join(IMG_DIR, "router_teltonika_rut200.png"),
    "pc":     os.path.join(IMG_DIR, "pc_workstation.png"),
    "ssd":    os.path.join(IMG_DIR, "ssd_hiksemi_wave.png"),
}

def draw_clean_connection_diagram():
    # Setup canvas: 18x11 inches, 300 DPI
    fig, ax = plt.subplots(figsize=(18, 11), dpi=300)
    plt.rcParams['font.serif'] = ['Times New Roman', 'DejaVu Serif', 'Arial']
    plt.rcParams['font.family'] = 'serif'
    
    # Clean background
    fig.patch.set_facecolor('#F8FAFC')
    ax.set_facecolor('#F8FAFC')
    ax.set_xlim(0, 18)
    ax.set_ylim(0, 11)
    ax.axis('off')

    # Top Header Title Banner (Clean, Modern, Big)
    title_box = patches.FancyBboxPatch((0.6, 9.6), 16.8, 1.15, boxstyle="round,pad=0.15",
                                        facecolor='#0F172A', edgecolor='none')
    ax.add_patch(title_box)
    ax.text(9.0, 10.32, "SƠ ĐỒ KẾT NỐI HỆ THỐNG CAMERA THU THẬP DỮ LIỆU ĐÀN BÒ", 
            ha='center', va='center', color='#FFFFFF', fontsize=19, fontweight='bold', fontfamily='serif')
    ax.text(9.0, 9.88, "4 Cáp Cat6 PoE Nguồn 48V • Lưu Trữ 2x SSD 1TB NVMe • Router RUT200 Có Sẵn • 0% Chi Phí 4G", 
            ha='center', va='center', color='#38BDF8', fontsize=13, fontfamily='serif')

    # 4 Camera bên trái
    cam_y = [8.1, 6.0, 3.9, 1.8]
    cam_data = [
        ("CAM 1", "Góc Đông Bắc", "192.168.1.61"),
        ("CAM 2", "Góc Đông Nam", "192.168.1.62"),
        ("CAM 3", "Góc Tây Nam",  "192.168.1.63"),
        ("CAM 4", "Góc Tây Bắc",  "192.168.1.64"),
    ]

    im_cam = Image.open(LOCAL_PICS['camera'])
    im_switch = Image.open(LOCAL_PICS['switch'])
    im_router = Image.open(LOCAL_PICS['router'])
    im_pc = Image.open(LOCAL_PICS['pc'])
    im_ssd = Image.open(LOCAL_PICS['ssd'])

    # Coordinates
    cam_box_w, cam_box_h = 3.8, 1.75
    cam_right_x = 0.6 + cam_box_w  # 4.4

    # Switch trung tâm
    sw_x, sw_y = 8.8, 4.95
    sw_w, sw_h = 3.9, 4.3

    # PC Trạm (Top Right)
    pc_x, pc_y = 15.1, 7.15
    pc_w, pc_h = 4.6, 3.6

    # Router 4G (Bottom Right)
    rt_x, rt_y = 15.1, 2.5
    rt_w, rt_h = 4.6, 2.8

    # 1. ĐƯỜNG DÂY TỪ 4 CAM VÀO SWITCH (HOÀN TOÀN KHÔNG CÓ BẢNG MÀU CAM, DÂY NỐI THẲNG RÕ RÀNG)
    for idx, y in enumerate(cam_y):
        sw_in_y = sw_y + 0.80 - idx * 0.53
        # Direct clean orange line from camera into switch
        ax.plot([cam_right_x, 6.5, sw_x - sw_w/2], [y, y, sw_in_y], 
                color='#EA580C', linewidth=3.8, linestyle='-', zorder=1)
        ax.plot(sw_x - sw_w/2, sw_in_y, marker='o', markersize=7.5, color='#EA580C', zorder=2)

    # 2. ĐƯỜNG DÂY TỪ SWITCH SANG PC (XÓA BỎ HOÀN TOÀN BADGE PORT 5, DÂY XANH DƯƠNG RÕ NÉT)
    pc_conn_y = sw_y + 0.65
    ax.plot([sw_x + sw_w/2, 11.8, pc_x - pc_w/2], [pc_conn_y, pc_conn_y, pc_y], 
            color='#0284C7', linewidth=4.2, linestyle='-', zorder=1)
    ax.plot(sw_x + sw_w/2, pc_conn_y, marker='o', markersize=7.5, color='#0284C7', zorder=2)
    ax.plot(pc_x - pc_w/2, pc_y, marker='o', markersize=7.5, color='#0284C7', zorder=2)
    
    # 3. ĐƯỜNG DÂY TỪ SWITCH SANG ROUTER (XÓA BỎ HOÀN TOÀN BADGE PORT 6, DÂY XANH LÁ NÉT ĐỨT)
    rt_conn_y = sw_y - 0.65
    ax.plot([sw_x + sw_w/2, 11.8, rt_x - rt_w/2], [rt_conn_y, rt_conn_y, rt_y], 
            color='#16A34A', linewidth=3.5, linestyle='--', zorder=1)
    ax.plot(sw_x + sw_w/2, rt_conn_y, marker='o', markersize=7.5, color='#16A34A', zorder=2)
    ax.plot(rt_x - rt_w/2, rt_y, marker='o', markersize=7.5, color='#16A34A', zorder=2)

    # 4. VẼ 4 CAMERA TO, RÕ RÀNG, CHỮ TO DỄ NHÌN
    for idx, y in enumerate(cam_y):
        card = patches.FancyBboxPatch((0.6, y - cam_box_h/2), cam_box_w, cam_box_h, boxstyle="round,pad=0.1",
                                      facecolor='#FFFFFF', edgecolor='#0284C7', linewidth=2.0, zorder=3)
        ax.add_patch(card)
        
        # Ảnh Camera to, rõ
        imagebox = OffsetImage(im_cam, zoom=0.23)
        ab = AnnotationBbox(imagebox, (1.50, y), frameon=False, zorder=4)
        ax.add_artist(ab)
        
        c_name, c_loc, c_ip = cam_data[idx]
        ax.text(3.0, y + 0.52, f"{c_name} • {c_loc}", ha='center', va='center', 
                fontsize=12, fontweight='bold', color='#0F172A', fontfamily='serif', zorder=4)
        ax.text(3.0, y + 0.16, "Hikvision 4MP PoE (IP67)", ha='center', va='center', 
                fontsize=10, color='#475569', fontfamily='serif', zorder=4)
        
        # IP Badge to rõ ràng
        ip_badge = patches.FancyBboxPatch((2.1, y - 0.58), 1.8, 0.42, boxstyle="round,pad=0.06",
                                          facecolor='#FEF2F2', edgecolor='#EF4444', linewidth=1.2, zorder=4)
        ax.add_patch(ip_badge)
        ax.text(3.0, y - 0.37, f"IP: {c_ip}", ha='center', va='center', 
                fontsize=11.5, fontweight='bold', color='#DC2626', fontfamily='serif', zorder=5)

    # 5. KHỐI SWITCH POE TRUNG TÂM (TO, RÕ RÀNG, THOÁNG MẮT, KHÔNG RƯỜM RÀ)
    sw_card = patches.FancyBboxPatch((sw_x - sw_w/2, sw_y - sw_h/2), sw_w, sw_h, boxstyle="round,pad=0.12",
                                     facecolor='#FFFFFF', edgecolor='#0284C7', linewidth=2.5, zorder=3)
    ax.add_patch(sw_card)
    
    sw_header = patches.FancyBboxPatch((sw_x - sw_w/2, sw_y + sw_h/2 - 0.65), sw_w, 0.65, boxstyle="round,pad=0.04",
                                       facecolor='#0284C7', edgecolor='none', zorder=4)
    ax.add_patch(sw_header)
    ax.text(sw_x, sw_y + sw_h/2 - 0.33, "SWITCH POE TRUNG TÂM", ha='center', va='center', 
            fontsize=13, fontweight='bold', color='#FFFFFF', fontfamily='serif', zorder=5)
    
    # Ảnh Switch to
    imagebox_sw = OffsetImage(im_switch, zoom=0.38)
    ab_sw = AnnotationBbox(imagebox_sw, (sw_x, sw_y + 0.55), frameon=False, zorder=4)
    ax.add_artist(ab_sw)
    
    ax.text(sw_x, sw_y - 0.35, "TP-Link TL-SF1008LP", ha='center', va='center', 
            fontsize=15, fontweight='bold', color='#0F172A', fontfamily='serif', zorder=4)
    ax.text(sw_x, sw_y - 0.78, "8 Cổng (4 Cổng Cấp Nguồn PoE 41W)", ha='center', va='center', 
            fontsize=12, fontweight='bold', color='#0284C7', fontfamily='serif', zorder=4)
    
    # Tag ngắn gọn, dứt khoát
    sw_tag = patches.FancyBboxPatch((sw_x - 1.65, sw_y - 1.70), 3.3, 0.62, boxstyle="round,pad=0.08",
                                     facecolor='#F0F9FF', edgecolor='#BAE6FD', linewidth=1.2, zorder=4)
    ax.add_patch(sw_tag)
    ax.text(sw_x, sw_y - 1.39, "Cấp nguồn 48V & Dữ liệu tập trung", ha='center', va='center',
            fontsize=11, fontweight='bold', color='#0369A1', fontfamily='serif', zorder=5)

    # 6. KHỐI PC WORKSTATION & 2X SSD 1TB (TO, RÕ RÀNG, CHỮ TO KHÔNG BỊ ĐÈ LÊN ẢNH)
    pc_card = patches.FancyBboxPatch((pc_x - pc_w/2, pc_y - pc_h/2), pc_w, pc_h, boxstyle="round,pad=0.12",
                                     facecolor='#FFFFFF', edgecolor='#1E40AF', linewidth=2.5, zorder=3)
    ax.add_patch(pc_card)
    
    pc_header = patches.FancyBboxPatch((pc_x - pc_w/2, pc_y + pc_h/2 - 0.65), pc_w, 0.65, boxstyle="round,pad=0.04",
                                       facecolor='#1E40AF', edgecolor='none', zorder=4)
    ax.add_patch(pc_header)
    ax.text(pc_x, pc_y + pc_h/2 - 0.33, "MÁY TÍNH TRẠM AI & 2X SSD 1TB NVMe", ha='center', va='center', 
            fontsize=12.5, fontweight='bold', color='#FFFFFF', fontfamily='serif', zorder=5)
    
    # Đặt ảnh PC và SSD cao hơn để không bị đè chữ
    imagebox_pc = OffsetImage(im_pc, zoom=0.52)
    ab_pc = AnnotationBbox(imagebox_pc, (pc_x - 1.25, pc_y + 0.68), frameon=False, zorder=4)
    ax.add_artist(ab_pc)

    # Ảnh SSD
    imagebox_ssd = OffsetImage(im_ssd, zoom=0.22)
    ab_ssd = AnnotationBbox(imagebox_ssd, (pc_x + 1.25, pc_y + 0.68), frameon=False, zorder=4)
    ax.add_artist(ab_ssd)
    
    ax.text(pc_x - 1.25, pc_y - 0.08, "PC Workstation", ha='center', va='center', 
            fontsize=12, fontweight='bold', color='#0F172A', fontfamily='serif', zorder=4)
    ax.text(pc_x - 1.25, pc_y - 0.40, "IP: 192.168.1.100", ha='center', va='center', 
            fontsize=10.5, color='#64748B', fontfamily='serif', zorder=4)

    ax.text(pc_x + 1.25, pc_y - 0.08, "2x SSD 1TB NVMe", ha='center', va='center', 
            fontsize=12, fontweight='bold', color='#1D4ED8', fontfamily='serif', zorder=4)
    ax.text(pc_x + 1.25, pc_y - 0.38, "7.780.000 VNĐ", ha='center', va='center', 
            fontsize=11, fontweight='bold', color='#DC2626', fontfamily='serif', zorder=4)
    ax.text(pc_x + 1.25, pc_y - 0.62, "(3.890.000 đ / cái)", ha='center', va='center', 
            fontsize=9.5, color='#64748B', fontfamily='serif', zorder=4)

    # Highlight ngắn gọn
    pc_tag = patches.FancyBboxPatch((pc_x - 2.1, pc_y - 1.52), 4.2, 0.75, boxstyle="round,pad=0.08",
                                     facecolor='#EFF6FF', edgecolor='#BFDBFE', linewidth=1.2, zorder=4)
    ax.add_patch(pc_tag)
    ax.text(pc_x, pc_y - 1.20, "Ghi hình RTSP 24/7 trực tiếp vào SSD", ha='center', va='center',
            fontsize=11, fontweight='bold', color='#1E3A8A', fontfamily='serif', zorder=5)
    ax.text(pc_x, pc_y - 1.48, "Lưu nội bộ trên LAN • Hoàn toàn không tốn 4G", ha='center', va='center',
            fontsize=10, color='#2563EB', fontfamily='serif', zorder=5)

    # 7. KHỐI ROUTER TELTONIKA RUT200 (TO, GỌN, CHỮ TO)
    rt_card = patches.FancyBboxPatch((rt_x - rt_w/2, rt_y - rt_h/2), rt_w, rt_h, boxstyle="round,pad=0.12",
                                     facecolor='#FFFFFF', edgecolor='#16A34A', linewidth=2.2, zorder=3)
    ax.add_patch(rt_card)
    
    rt_header = patches.FancyBboxPatch((rt_x - rt_w/2, rt_y + rt_h/2 - 0.60), rt_w, 0.60, boxstyle="round,pad=0.04",
                                       facecolor='#16A34A', edgecolor='none', zorder=4)
    ax.add_patch(rt_header)
    ax.text(rt_x, rt_y + rt_h/2 - 0.30, "ROUTER TELTONIKA RUT200 (CÓ SẴN - 0 Đ)", ha='center', va='center', 
            fontsize=12, fontweight='bold', color='#FFFFFF', fontfamily='serif', zorder=5)
    
    # Ảnh Router to
    imagebox_rt = OffsetImage(im_router, zoom=0.29)
    ab_rt = AnnotationBbox(imagebox_rt, (rt_x - 1.35, rt_y - 0.05), frameon=False, zorder=4)
    ax.add_artist(ab_rt)
    
    ax.text(rt_x + 0.75, rt_y + 0.35, "Teltonika RUT200", ha='center', va='center', 
            fontsize=14, fontweight='bold', color='#0F172A', fontfamily='serif', zorder=4)
    ax.text(rt_x + 0.75, rt_y + 0.02, "IP: 192.168.1.1 (Gateway)", ha='center', va='center', 
            fontsize=12, fontweight='bold', color='#16A34A', fontfamily='serif', zorder=4)
    ax.text(rt_x + 0.75, rt_y - 0.30, "Cấp IP DHCP & WiFi nội bộ", ha='center', va='center', 
            fontsize=11, color='#334155', fontfamily='serif', zorder=4)
    ax.text(rt_x + 0.75, rt_y - 0.60, "(Hỗ trợ kết nối VPN từ xa)", ha='center', va='center', 
            fontsize=10, fontstyle='italic', color='#64748B', fontfamily='serif', zorder=4)

    # 8. LEGEND Ở ĐÁY: GỌN GÀNG, RÕ RÀNG, CHỮ TO
    legend_box = patches.FancyBboxPatch((0.6, 0.12), 16.8, 0.68, boxstyle="round,pad=0.1",
                                         facecolor='#F1F5F9', edgecolor='#CBD5E1', linewidth=1)
    ax.add_patch(legend_box)
    
    ax.plot([0.9, 1.5], [0.46, 0.46], color='#EA580C', linewidth=4.0)
    ax.text(1.65, 0.46, "Cáp Cat6 PoE (Nguồn 48V + RTSP Video 4MP)", va='center', fontsize=11, color='#0F172A', fontweight='bold', fontfamily='serif')
    
    ax.plot([7.6, 8.2], [0.46, 0.46], color='#0284C7', linewidth=4.2)
    ax.text(8.35, 0.46, "Cáp LAN Gigabit nối PC (Ghi vào 2x SSD 1TB)", va='center', fontsize=11, color='#0F172A', fontweight='bold', fontfamily='serif')

    ax.plot([13.7, 14.3], [0.46, 0.46], color='#16A34A', linewidth=3.5, linestyle='--')
    ax.text(14.45, 0.46, "Cáp LAN Router RUT200 (Có sẵn - 0đ)", va='center', fontsize=11, color='#0F172A', fontweight='bold', fontfamily='serif')

    plt.tight_layout()
    diagram_path = r"d:/DU_AN_DAT/cow-monitoring/docs/so_do_ket_noi_thiet_bi.png"
    plt.savefig(diagram_path, dpi=300, bbox_inches='tight')
    plt.close()
    print("Clean diagram without clutter generated successfully at:", diagram_path)
    return diagram_path

if __name__ == "__main__":
    draw_clean_connection_diagram()
