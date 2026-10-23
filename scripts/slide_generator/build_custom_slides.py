import os
import sys
import matplotlib.pyplot as plt
import matplotlib.patches as patches
import matplotlib.patheffects as patheffects
import numpy as np
from PIL import Image

sys.stdout.reconfigure(encoding='utf-8')

# Configure high-quality fonts for Vietnamese
plt.rcParams['font.sans-serif'] = ['Segoe UI', 'Arial', 'Calibri', 'Tahoma', 'DejaVu Sans']
plt.rcParams['font.family'] = 'sans-serif'
plt.rcParams['axes.unicode_minus'] = False

# Colors based on TH True Milk brand guidelines & Dark Enterprise / Clean Tech palette
BG_COLOR = "#F4F7FB"
CARD_BG = "#FFFFFF"
CARD_BORDER = "#CBD5E1"
NAVY_HEADER = "#063569"
TECH_BLUE = "#1666D0"
FARM_GREEN = "#0B4B29"
LIGHT_GREEN = "#E8F5E9"
AMBER_GOLD = "#D97706"
LIGHT_AMBER = "#FEF3C7"
RED_ALERT = "#DC2626"
THERMAL_ORANGE = "#EA580C"
LIGHT_BLUE = "#E0F2FE"
TEXT_DARK = "#0F172A"
TEXT_MUTED = "#64748B"
DIVIDER_COLOR = "#E2E8F0"

OUTPUT_DIR = r"d:\DU_AN_DAT\cow-monitoring\docs\slide"
os.makedirs(OUTPUT_DIR, exist_ok=True)

# -----------------------------------------------------------------------------
# 1. GENERATE SLIDE: SƠ ĐỒ BỐ TRÍ CAMERA TRONG CHUỒNG TRẠI (BẢN CHUẨN THỰC ĐỊA)
# -----------------------------------------------------------------------------
def generate_camera_layout_image():
    print("Generating Camera Layout Slide Image (Pixel Perfect)...")
    fig, ax = plt.subplots(figsize=(19.2, 10.8), dpi=200)
    fig.patch.set_facecolor(BG_COLOR)
    ax.set_facecolor(BG_COLOR)
    ax.set_xlim(0, 19.2)
    ax.set_ylim(0, 10.8)
    ax.axis('off')

    # Header section
    tag_box = patches.FancyBboxPatch((0.8, 9.85), 6.2, 0.42, boxstyle="round,pad=0.08,rounding_size=0.15",
                                     facecolor="#EBF3FC", edgecolor="#93C5FD", linewidth=1.2)
    ax.add_patch(tag_box)
    ax.text(1.0, 10.02, "TH TRUE MILK  |  HẠ TẦNG HIỆN TRƯỜNG & THIẾT KẾ BỐ TRÍ CAMERA",
            fontsize=11, fontweight='bold', color=TECH_BLUE, va='center')

    # Main Title & Subtitle
    ax.text(0.8, 9.35, "02. SƠ ĐỒ BỐ TRÍ CAMERA TRONG CHUỒNG TRẠI",
            fontsize=26, fontweight='bold', color=NAVY_HEADER, va='center')
    ax.text(0.8, 8.85, "Quy hoạch không gian chuẩn đại trang trại TH: Loại bỏ điểm mù, tích hợp Camera nhiệt và bảo đảm an toàn cơ giới",
            fontsize=13, color=TEXT_MUTED, va='center')

    # Load TH Milk Logo if exists
    th_logo_path = r"d:\DU_AN_DAT\cow-monitoring\th_milk_logo.png"
    if os.path.exists(th_logo_path):
        try:
            th_img = Image.open(th_logo_path)
            logo_ax = fig.add_axes([0.86, 0.88, 0.08, 0.09])
            logo_ax.imshow(th_img)
            logo_ax.axis('off')
        except Exception as e:
            print("Error loading logo:", e)

    # ---------------------------------------------------------
    # LEFT PANEL: BARN BLUEPRINT / FLOOR PLAN (2D ARCHITECTURAL MAP)
    # ---------------------------------------------------------
    bp_x, bp_y, bp_w, bp_h = 0.8, 0.7, 12.0, 7.8
    card_bp = patches.FancyBboxPatch((bp_x, bp_y), bp_w, bp_h, boxstyle="round,pad=0.1,rounding_size=0.2",
                                     facecolor="#FFFFFF", edgecolor="#CBD5E1", linewidth=1.5)
    ax.add_patch(card_bp)

    # Barn Plan Header
    ax.text(bp_x + 0.4, bp_y + bp_h - 0.35, "MẶT BẰNG CHUỒNG BÒ SỮA CHUẨN TH TRUE MILK (QUY MÔ 60m × 24m)",
            fontsize=13, fontweight='bold', color=NAVY_HEADER, va='center')
    ax.text(bp_x + 0.4, bp_y + bp_h - 0.60, "Tỷ lệ khảo sát 1:200 · Bố trí 6 Camera chuyên dụng (5 Camera thị giác + 1 Camera nhiệt hồng ngoại)",
            fontsize=9.5, fontweight='bold', color=FARM_GREEN, va='center')

    # Line divider
    ax.plot([bp_x + 0.4, bp_x + bp_w - 0.4], [bp_y + bp_h - 0.80, bp_y + bp_h - 0.80], color="#E2E8F0", lw=1.2)

    # Barn outer boundary (Raised by 0.2 to give bottom legend plenty of breathing room)
    bx0, by0, bw, bh = bp_x + 0.8, bp_y + 0.8, 10.4, 5.75
    outer_wall = patches.Rectangle((bx0, by0), bw, bh, facecolor="#F8FAFC", edgecolor="#475569", linewidth=2.5, linestyle='-')
    ax.add_patch(outer_wall)

    # Roof column grid markers (pillars) along the structure
    pillar_xs = np.linspace(bx0 + 0.6, bx0 + bw - 0.6, 6)
    for px in pillar_xs:
        for py in [by0 + 0.2, by0 + bh/2 - 1.25, by0 + bh/2 + 1.25, by0 + bh - 0.2]:
            ax.add_patch(patches.Rectangle((px - 0.09, py - 0.09), 0.18, 0.18, facecolor="#94A3B8", edgecolor="#334155", lw=1.2))

    # ZONE 1: Central Feed Alley (Đường xe rải thức ăn TMR - HOÀN TOÀN THÔNG THOÁNG)
    feed_y = by0 + bh/2 - 0.70
    feed_h = 1.40
    feed_alley = patches.Rectangle((bx0, feed_y), bw, feed_h, facecolor="#FEF9C3", edgecolor="#EAB308", linewidth=1.5, linestyle='--')
    ax.add_patch(feed_alley)

    # Trục đường xe rải TMR: không có bất kỳ vật cản nào ở giữa
    ax.text(bx0 + bw/2, feed_y + feed_h/2, "TRỤC ĐƯỜNG XE RẢI THỨC ĂN TMR TRUNG TÂM (LÒNG ĐƯỜNG CƠ GIỚI THÔNG THOÁNG 4.5m)",
            fontsize=10.2, fontweight='bold', color="#854D0E", ha='center', va='center')

    # Headlocks / Feed Bunk Lines on both sides of feed alley
    feed_bunk_north = patches.Rectangle((bx0 + 0.5, feed_y + feed_h - 0.14), bw - 1.0, 0.14, facecolor="#CA8A04", edgecolor="#854D0E", lw=1)
    feed_bunk_south = patches.Rectangle((bx0 + 0.5, feed_y), bw - 1.0, 0.14, facecolor="#CA8A04", edgecolor="#854D0E", lw=1)
    ax.add_patch(feed_bunk_north)
    ax.add_patch(feed_bunk_south)
    ax.text(bx0 + 1.6, feed_y + feed_h + 0.14, "◄ Máng ăn Dãy Bắc", fontsize=8.5, color="#A16207", fontweight='bold')
    ax.text(bx0 + 1.6, feed_y - 0.24, "◄ Máng ăn Dãy Nam", fontsize=8.5, color="#A16207", fontweight='bold')

    # ZONE 2: Walking & Milking Alleys
    walk_north_y = feed_y + feed_h + 0.32
    walk_south_y = feed_y - 1.15
    walk_north = patches.Rectangle((bx0, walk_north_y), bw, 0.85, facecolor="#EFF6FF", edgecolor="#BFDBFE", lw=1)
    walk_south = patches.Rectangle((bx0, walk_south_y), bw, 0.85, facecolor="#EFF6FF", edgecolor="#BFDBFE", lw=1)
    ax.add_patch(walk_north)
    ax.add_patch(walk_south)

    # Shift walking alley label slightly left so it never touches CAM 06 on the right
    ax.text(bx0 + bw*0.35, walk_north_y + 0.55, "HÀNH LANG DI CHUYỂN DÃY BẮC (WALKING ALLEY NORTH)",
            fontsize=9.0, fontweight='bold', color="#1D4ED8", ha='center', va='center')
    ax.text(bx0 + bw*0.30, walk_south_y + 0.55, "HÀNH LANG VẮT SỮA DÃY NAM (MILKING ALLEY SOUTH)",
            fontsize=9.0, fontweight='bold', color="#1D4ED8", ha='center', va='center')

    # Direction arrows for cows moving towards Milking Parlor
    for arrow_x in [bx0 + 1.2, bx0 + 3.2, bx0 + 5.8]:
        ax.annotate("", xy=(arrow_x + 0.7, walk_south_y + 0.28), xytext=(arrow_x, walk_south_y + 0.28),
                    arrowprops=dict(arrowstyle="->", color="#2563EB", lw=2, mutation_scale=13))

    # ZONE 3: Free-stall Cubicles / Resting Area
    # North Cubicles
    cub_north_y = walk_north_y + 0.85 + 0.18
    cub_north_h = bh - (cub_north_y - by0) - 0.15
    cub_north = patches.Rectangle((bx0 + 0.5, cub_north_y), bw - 1.0, cub_north_h, facecolor="#F0FDF4", edgecolor="#86EFAC", lw=1)
    ax.add_patch(cub_north)
    ax.text(bx0 + bw*0.55, cub_north_y + cub_north_h - 0.25, "KHU VỰC Ô ĐỆM NẰM NGHỈ DÃY BẮC (FREE-STALL CUBICLES / SAND BEDDING)",
            fontsize=9.2, fontweight='bold', color="#166534", ha='center', va='center')
    for cx in np.linspace(bx0 + 0.8, bx0 + bw - 0.8, 18):
        ax.plot([cx, cx], [cub_north_y, cub_north_y + cub_north_h], color="#BBF7D0", lw=1)

    # South Cubicles
    cub_south_y = by0 + 0.18
    cub_south_h = walk_south_y - cub_south_y - 0.18
    cub_south = patches.Rectangle((bx0 + 0.5, cub_south_y), bw - 3.2, cub_south_h, facecolor="#F0FDF4", edgecolor="#86EFAC", lw=1)
    ax.add_patch(cub_south)
    # Centered label for South Cubicles away from CAM 05 and CAM 02
    ax.text(bx0 + 4.8, cub_south_y + cub_south_h/2, "KHU VỰC Ô ĐỆM NẰM NGHỈ DÃY NAM (CUBICLES / RESTING ZONE)",
            fontsize=8.8, fontweight='bold', color="#166534", ha='center', va='center')
    for cx in np.linspace(bx0 + 0.8, bx0 + bw - 3.5, 12):
        ax.plot([cx, cx], [cub_south_y, cub_south_y + cub_south_h], color="#BBF7D0", lw=1)

    # ZONE 4: Narrow Chute & Sorting Area (Lối đi hẹp dẫn ra nhà vắt sữa)
    sort_x = bx0 + bw - 2.5
    sort_y = by0 + 0.18
    sort_w = 2.3
    sort_h = walk_south_y + 0.85 - by0 - 0.18
    sorting_box = patches.Rectangle((sort_x, sort_y), sort_w, sort_h, facecolor="#FEE2E2", edgecolor="#EF4444", lw=2, linestyle='-')
    ax.add_patch(sorting_box)
    ax.text(sort_x + sort_w/2, sort_y + sort_h/2 + 0.30, "HÀNH LANG LÙA HẸP", fontsize=10.0, fontweight='bold', color="#991B1B", ha='center')
    ax.text(sort_x + sort_w/2, sort_y + sort_h/2 - 0.05, "(CHUTE / SORTING)", fontsize=9.0, fontweight='bold', color="#991B1B", ha='center')
    ax.text(sort_x + sort_w/2, sort_y + sort_h/2 - 0.45, "Lối ra Nhà Vắt Sữa ►", fontsize=8.8, color="#B91C1C", ha='center', fontweight='bold')

    # TECHNICAL CABINET: Gắn cố định vào Cột đầu hồi chuồng phía Bắc (An toàn, không cản xe cơ giới)
    cab_x, cab_y = bx0 + 0.2, cub_north_y + cub_north_h - 0.70
    cabinet_box = patches.FancyBboxPatch((cab_x, cab_y), 1.6, 0.60, boxstyle="round,pad=0.04,rounding_size=0.1",
                                         facecolor="#065F46", edgecolor="#022C22", lw=1.5, zorder=15)
    ax.add_patch(cabinet_box)
    ax.text(cab_x + 0.8, cab_y + 0.38, "TỦ POE SWITCH", fontsize=8.2, fontweight='bold', color="#FFFFFF", ha='center', zorder=16)
    ax.text(cab_x + 0.8, cab_y + 0.15, "(Gắn cột đầu hồi)", fontsize=7.0, color="#A7F3D0", ha='center', zorder=16)

    # ---------------------------------------------------------
    # CAMERA PLACEMENTS & FOV CONES
    # ---------------------------------------------------------
    def draw_camera(cam_id, cam_x, cam_y, fov_angle_center, fov_span, radius, color, label, target_desc, badge_offset=(0, 0.45)):
        theta1 = fov_angle_center - fov_span/2
        theta2 = fov_angle_center + fov_span/2
        wedge = patches.Wedge((cam_x, cam_y), radius, theta1, theta2, facecolor=color, alpha=0.22, edgecolor=color, lw=1.2, linestyle=':')
        ax.add_patch(wedge)

        cam_circ = patches.Circle((cam_x, cam_y), 0.26, facecolor=color, edgecolor="#FFFFFF", lw=2, zorder=10)
        ax.add_patch(cam_circ)
        ax.text(cam_x, cam_y, cam_id, fontsize=8.2, fontweight='bold', color="#FFFFFF", ha='center', va='center', zorder=11)

        bx, by = cam_x + badge_offset[0], cam_y + badge_offset[1]
        badge_box = patches.FancyBboxPatch((bx - 0.95, by - 0.22), 1.9, 0.44, boxstyle="round,pad=0.04,rounding_size=0.08",
                                            facecolor="#1E293B", edgecolor=color, lw=1.2, zorder=12)
        ax.add_patch(badge_box)
        ax.text(bx, by + 0.07, label, fontsize=7.6, fontweight='bold', color="#FFFFFF", ha='center', va='center', zorder=13)
        ax.text(bx, by - 0.09, target_desc, fontsize=6.6, color="#94A3B8", ha='center', va='center', zorder=13)

    # 1. CAM 01: Toàn cảnh chuồng (Đầu hồi Bắc)
    draw_camera("01", bx0 + 0.4, by0 + bh - 0.4, -35, 70, 4.2, "#2563EB", "CAM 01: TOÀN CẢNH", "Góc cao 4.2m · Quét tổng đàn", badge_offset=(0.3, 0.35))

    # 2. CAM 02: Lối đi vắt sữa (Bắt Pose 17 khớp & Dáng đi) - Badge directed upwards into walking alley
    draw_camera("02", bx0 + 5.5, walk_south_y + 0.05, 90, 60, 2.7, "#DC2626", "CAM 02: DÁNG ĐI / POSE", "Góc ngang 90° · Bắt 17 khớp", badge_offset=(0.0, 0.50))

    # 3. CAM 03: Hành lang lùa hẹp (Bắt mã thẻ tai cá thể) - Badge placed above the chute
    draw_camera("03", sort_x + sort_w - 0.2, sort_y + sort_h - 0.25, 195, 50, 2.4, "#D97706", "CAM 03: THẺ TAI VISION", "Đón đầu 2.5m · Đọc mã thẻ tai", badge_offset=(0.0, 0.52))

    # 4. CAM 04: Dọc máng ăn TMR (Giám sát hành vi ăn)
    draw_camera("04", bx0 + 0.8, feed_y + feed_h + 0.15, -15, 65, 3.8, "#059669", "CAM 04: MÁNG ĂN TMR", "Nghiêng 45° · Giám sát bò ăn", badge_offset=(0.1, 0.48))

    # 5. CAM 05: Khu ô đệm nằm nghỉ (Giám sát nằm nghỉ) - Badge placed neatly below
    draw_camera("05", bx0 + 1.8, cub_south_y + 0.2, 90, 75, 2.5, "#7C3AED", "CAM 05: CHUỒNG NGHỈ", "Cao 4.0m · Giám sát Nằm/Đứng", badge_offset=(0.0, -0.45))

    # 6. CAM 06: CAMERA NHIỆT HỒNG NGOẠI (Giàn làm mát & Máng ăn - VỊ TRÍ 2)
    draw_camera("06", bx0 + 8.4, feed_y + feed_h + 0.20, -90, 75, 3.2, THERMAL_ORANGE, "CAM 06: CAM NHIỆT IRT", "Thân nhiệt · Làm mát thông minh", badge_offset=(0.0, 0.50))

    # Cables dashed lines to Technical Cabinet on North Pillar
    cab_center_x, cab_center_y = cab_x + 0.8, cab_y + 0.30
    cam_coords = [
        (bx0 + 0.4, by0 + bh - 0.4),
        (bx0 + 5.5, walk_south_y + 0.05),
        (sort_x + sort_w - 0.2, sort_y + sort_h - 0.25),
        (bx0 + 0.8, feed_y + feed_h + 0.15),
        (bx0 + 1.8, cub_south_y + 0.2),
        (bx0 + 8.4, feed_y + feed_h + 0.20)
    ]
    for cx, cy in cam_coords:
        ax.plot([cx, cab_center_x], [cy, cab_center_y], color="#10B981", linestyle=":", lw=1.2, alpha=0.7)

    # Blueprint Bottom Legend (Ample spacing, raised to bp_y + 0.25)
    leg_x, leg_y = bp_x + 0.8, bp_y + 0.28
    ax.plot([leg_x, leg_x + 0.5], [leg_y, leg_y], color="#10B981", linestyle=":", lw=2)
    ax.text(leg_x + 0.6, leg_y, "Cáp Cat6 PoE về tủ cột đầu hồi", fontsize=8.8, color="#475569", va='center')
    ax.add_patch(patches.Rectangle((leg_x + 4.2, leg_y - 0.10), 0.3, 0.2, facecolor="#FEF9C3", edgecolor="#EAB308", lw=1))
    ax.text(leg_x + 4.6, leg_y, "Đường xe rải TMR", fontsize=8.8, color="#475569", va='center')
    ax.add_patch(patches.Rectangle((leg_x + 6.8, leg_y - 0.10), 0.3, 0.2, facecolor="#F0FDF4", edgecolor="#86EFAC", lw=1))
    ax.text(leg_x + 7.2, leg_y, "Ô đệm nằm nghỉ", fontsize=8.8, color="#475569", va='center')
    ax.add_patch(patches.Circle((leg_x + 9.5, leg_y), 0.12, facecolor=THERMAL_ORANGE, edgecolor="none"))
    ax.text(leg_x + 9.7, leg_y, "Camera nhiệt hồng ngoại", fontsize=8.8, color=THERMAL_ORANGE, fontweight='bold', va='center')

    # ---------------------------------------------------------
    # RIGHT PANEL: TECHNICAL SPECIFICATIONS & STANDARDS
    # ---------------------------------------------------------
    rp_x, rp_y, rp_w, rp_h = 13.1, 0.7, 5.3, 7.8

    # CARD 1: 6 CAMERA ROLES BREAKDOWN (WITH THERMAL CAMERA)
    c1_h = 3.65
    c1_y = rp_y + rp_h - c1_h
    card1 = patches.FancyBboxPatch((rp_x, c1_y), rp_w, c1_h, boxstyle="round,pad=0.08,rounding_size=0.15",
                                   facecolor="#FFFFFF", edgecolor="#CBD5E1", linewidth=1.2)
    ax.add_patch(card1)
    hbar1 = patches.FancyBboxPatch((rp_x, c1_y + c1_h - 0.45), rp_w, 0.45, boxstyle="round,pad=0.08,rounding_size=0.15",
                                  facecolor="#0B2A5B", edgecolor="none")
    ax.add_patch(hbar1)
    ax.text(rp_x + 0.3, c1_y + c1_h - 0.23, "DANH MỤC 6 VỊ TRÍ CAMERA CHUYÊN DỤNG",
            fontsize=11.5, fontweight='bold', color="#FFFFFF", va='center')

    cam_specs = [
        ("CAM 01", "Toàn cảnh chuồng", "104° FOV · Quét mật độ & kiểm soát đàn 24/7", "#2563EB"),
        ("CAM 02", "Lối đi vắt sữa", "Góc ngang 90° · Bắt Pose 17 khớp & dáng đi què", "#DC2626"),
        ("CAM 03", "Hành lang lùa hẹp", "Góc đón đầu 2.5m · Nhận diện thẻ tai (Ear-tag)", "#D97706"),
        ("CAM 04", "Dọc máng ăn TMR", "Nghiêng 45° · Giám sát tần suất ăn & bỏ ăn", "#059669"),
        ("CAM 05", "Ô đệm nằm nghỉ", "Góc cao 4m · Giám sát thời gian Nằm vs Đứng", "#7C3AED"),
        ("CAM 06", "Camera nhiệt hồng ngoại", "Đo thân nhiệt · Kích hoạt làm mát thông minh", THERMAL_ORANGE),
    ]
    for idx, (cid, cname, cdesc, cclr) in enumerate(cam_specs):
        cy = c1_y + c1_h - 0.85 - idx * 0.47
        ax.add_patch(patches.Circle((rp_x + 0.35, cy), 0.13, facecolor=cclr, edgecolor="none"))
        ax.text(rp_x + 0.35, cy, str(idx+1), fontsize=7.5, fontweight='bold', color="#FFFFFF", ha='center', va='center')
        ax.text(rp_x + 0.65, cy + 0.08, f"{cid} - {cname}", fontsize=9.8, fontweight='bold', color=TEXT_DARK, va='center')
        ax.text(rp_x + 0.65, cy - 0.13, cdesc, fontsize=8.3, color=TEXT_MUTED, va='center')

    # CARD 2: INSTALLATION STANDARDS
    c2_h = 2.15
    c2_y = c1_y - c2_h - 0.18
    card2 = patches.FancyBboxPatch((rp_x, c2_y), rp_w, c2_h, boxstyle="round,pad=0.08,rounding_size=0.15",
                                   facecolor="#FFFFFF", edgecolor="#CBD5E1", linewidth=1.2)
    ax.add_patch(card2)
    hbar2 = patches.FancyBboxPatch((rp_x, c2_y + c2_h - 0.40), rp_w, 0.40, boxstyle="round,pad=0.08,rounding_size=0.15",
                                  facecolor=FARM_GREEN, edgecolor="none")
    ax.add_patch(hbar2)
    ax.text(rp_x + 0.3, c2_y + c2_h - 0.20, "QUY CHUẨN LẮP ĐẶT THỰC ĐỊA TRANG TRẠI",
            fontsize=11.2, fontweight='bold', color="#FFFFFF", va='center')

    standards = [
        ("Chiều cao treo camera:", "3.5m - 4.2m (Tránh va chạm xe xúc/cơ giới & bò húc)"),
        ("Góc nghiêng chúc xuống:", "30° - 45° (Hạn chế ngược sáng & giảm bám bụi bẩn)"),
        ("Chuẩn kháng môi trường:", "IP67 chống nước áp lực rửa chuồng, chống khí NH3"),
        ("Chống rung & giá đỡ:", "Gá kẹp thép mạ kẽm định hình vào cột bê tông / xà gồ chuồng"),
    ]
    for idx, (lbl, val) in enumerate(standards):
        sy = c2_y + c2_h - 0.68 - idx * 0.37
        ax.text(rp_x + 0.3, sy + 0.05, f"• {lbl}", fontsize=8.8, fontweight='bold', color=TEXT_DARK, va='center')
        ax.text(rp_x + 0.3, sy - 0.11, f"  {val}", fontsize=8.2, color="#334155", va='center')

    # CARD 3: POE INFRASTRUCTURE & SAFETY
    c3_h = 1.62
    c3_y = rp_y
    card3 = patches.FancyBboxPatch((rp_x, c3_y), rp_w, c3_h, boxstyle="round,pad=0.08,rounding_size=0.15",
                                   facecolor="#F0FDF4", edgecolor="#86EFAC", linewidth=1.2)
    ax.add_patch(card3)
    ax.text(rp_x + 0.3, c3_y + c3_h - 0.3, "● 100% CẤP NGUỒN POE 48V QUA CÁP MẠNG CAT6",
            fontsize=10.2, fontweight='bold', color="#166534", va='center')
    ax.text(rp_x + 0.3, c3_y + c3_h - 0.62, "• Không chạy nguồn điện 220V ngoài chuồng, triệt tiêu rủi ro cháy nổ.", fontsize=8.2, color="#15803D")
    ax.text(rp_x + 0.3, c3_y + c3_h - 0.90, "• Cáp Cat6 FTP bọc kim chống nhiễu, chống sét lan truyền 6KV.", fontsize=8.2, color="#15803D")
    ax.text(rp_x + 0.3, c3_y + c3_h - 1.18, "• Tủ mạng treo cột đầu hồi chuồng, đường cơ giới TMR thông thoáng 100%.", fontsize=8.2, color="#15803D")

    # Bottom footer notice
    ax.text(0.8, 0.3, "TH True Milk Dairy Farm · Nghĩa Đàn, Nghệ An   |   Sumo Robotics Vietnam — Husbandry AI Provider",
            fontsize=10, color="#94A3B8")

    out_file = os.path.join(OUTPUT_DIR, "slide_bo_tri_camera.png")
    plt.savefig(out_file, dpi=200, bbox_inches='tight')
    plt.close()
    print("Camera layout image saved at:", out_file)
    return out_file

# -----------------------------------------------------------------------------
# 2. GENERATE SLIDE: SƠ ĐỒ HỆ THỐNG THÔNG TIN (CHUẨN XÁC, KHÔNG BỊA)
# -----------------------------------------------------------------------------
def generate_system_diagram_image():
    print("Generating Information System Architecture Slide Image (Realistic)...")
    fig, ax = plt.subplots(figsize=(19.2, 10.8), dpi=200)
    fig.patch.set_facecolor(BG_COLOR)
    ax.set_facecolor(BG_COLOR)
    ax.set_xlim(0, 19.2)
    ax.set_ylim(0, 10.8)
    ax.axis('off')

    # Header with wider pill box
    tag_box = patches.FancyBboxPatch((0.8, 9.85), 6.2, 0.42, boxstyle="round,pad=0.08,rounding_size=0.15",
                                     facecolor="#EBF3FC", edgecolor="#93C5FD", linewidth=1.2)
    ax.add_patch(tag_box)
    ax.text(1.0, 10.02, "TH TRUE MILK  |  HỆ THỐNG THÔNG TIN & ĐIỆN TOÁN BIÊN",
            fontsize=11, fontweight='bold', color=TECH_BLUE, va='center')

    ax.text(0.8, 9.35, "03. SƠ ĐỒ HỆ THỐNG THÔNG TIN & LUỒNG TRUYỀN DẪN DỮ LIỆU",
            fontsize=26, fontweight='bold', color=NAVY_HEADER, va='center')
    ax.text(0.8, 8.85, "Kiến trúc mạng nội bộ PoE khép kín, trạm xử lý Edge AI tại chuồng và dashboard hỗ trợ quyết định thú y",
            fontsize=13, color=TEXT_MUTED, va='center')

    # TH Milk Logo
    th_logo_path = r"d:\DU_AN_DAT\cow-monitoring\th_milk_logo.png"
    if os.path.exists(th_logo_path):
        try:
            th_img = Image.open(th_logo_path)
            logo_ax = fig.add_axes([0.86, 0.88, 0.08, 0.09])
            logo_ax.imshow(th_img)
            logo_ax.axis('off')
        except Exception:
            pass

    # 4 Columns - Realistic and strictly aligned with the actual project
    cols = [
        {
            "tier": "TẦNG 1: HIỆN TRƯỜNG",
            "name": "THU THẬP THỊ GIÁC & CẢM BIẾN",
            "subtitle": "Khu chuồng trại nuôi bò thực tế",
            "color": "#1E3A8A", "accent": "#3B82F6", "bg": "#EFF6FF",
            "items": [
                ("Camera IP PoE Giám Sát", "Giám sát toàn cảnh, tư thế đứng/nằm\nvà hành vi tiếp cận máng ăn"),
                ("Camera Thân 90° Lối Đi", "Bắt góc ngang sườn phục vụ trích xuất\nPose 17 khớp & phân tích dáng đi"),
                ("Camera Nhận Diện Thẻ Tai", "Góc đón đầu lối đi hẹp, nhận diện\nmã số thẻ tai (Ear-tag Vision)"),
                ("Camera Nhiệt Hồng Ngoại IRT", "Quét phân bố nhiệt đàn bò, phát hiện\nstress nhiệt để kích hoạt làm mát"),
                ("Chuẩn Kháng Bụi Nước IP67", "Chịu áp lực nước xịt rửa chuồng\nvà nồng độ hơi amoniac cao")
            ]
        },
        {
            "tier": "TẦNG 2: TRUYỀN DẪN LAN",
            "name": "SWITCH POE CÔNG NGHIỆP",
            "subtitle": "Tủ mạng gắn cột đầu hồi chuồng",
            "color": "#065F46", "accent": "#10B981", "bg": "#ECFDF5",
            "items": [
                ("Switch PoE Gigabit 8-16 Ports", "Thiết bị công nghiệp DIN-rail,\ntích hợp chống sét lan truyền 6KV"),
                ("Cấp Nguồn PoE 48V Tập Trung", "Cấp nguồn qua cáp mạng Cat6,\nKHÔNG CẦN điện 220V trong chuồng"),
                ("Hạ Tầng Cáp Mạng Cat6 FTP", "Cáp bọc kim chống nhiễu chuyên dụng,\nchống gặm nhấm, độ bền cao"),
                ("Mạng LAN Nội Bộ 1000 Mbps", "Độ trễ thấp < 1ms, băng thông dồi dào\nđáp ứng 6 luồng video Full HD"),
                ("Cách Ly Mạng Độc Lập", "Xử lý khép kín trong mạng chuồng,\nhoàn toàn không tốn cước 4G")
            ]
        },
        {
            "tier": "TẦNG 3: ĐIỆN TOÁN BIÊN",
            "name": "TRẠM XỬ LÝ BIÊN EDGE AI",
            "subtitle": "Máy chủ GPU đặt tại trạm kỹ thuật trại",
            "color": "#4338CA", "accent": "#6366F1", "bg": "#EEF2FF",
            "items": [
                ("Bộ Thu RTSP Đa Luồng", "Thu đồng thời 6 luồng video RTSP,\ntối ưu hóa giải mã phần cứng"),
                ("Pipeline AI Thời Gian Thực", "YOLO Detect + ByteTrack + RTMPose\n+ Phân tích sải bước khập khiễng"),
                ("Mô-đun Phân Tích Thân Nhiệt", "Đối chiếu ngưỡng nhiệt độ đàn bò,\nphát hiện cá thể sốt / stress nhiệt"),
                ("Lưu Trữ SSD NVMe Cục Bộ", "Lưu trữ metadata cá thể & clip bằng chứng\nphục vụ kiểm tra xác minh"),
                ("Vận Hành Offline 100%", "Không phụ thuộc Internet, hệ thống\ntự động vận hành liên tục 24/7")
            ]
        },
        {
            "tier": "TẦNG 4: ĐIỀU HÀNH",
            "name": "GIÁM SÁT & HỖ TRỢ QUYẾT ĐỊNH",
            "subtitle": "Web Dashboard điều hành tại trang trại",
            "color": "#9A3412", "accent": "#EA580C", "bg": "#FFF7ED",
            "items": [
                ("Web Dashboard Chuồng Trại", "Giao diện trực quan xem trực tiếp\ntrạng thái phân bố đàn & máng ăn"),
                ("Cảnh Báo Sức Khỏe Cá Thể", "Danh sách bò nghi ngờ đi khập khiễng\nkèm mức độ nguy cơ (Lameness Score)"),
                ("Trích Xuất Clip Bằng Chứng", "Cung cấp đoạn video quay chậm để\nBác sĩ thú y thẩm định chẩn đoán"),
                ("Khuyến Nghị Làm Mát & Máng", "Thông báo vùng nhiệt độ cao và đoạn\nmáng ăn cạn cần đẩy/bổ sung cỏ"),
                ("Sẵn Sàng Mở Rộng API", "Cấu trúc dữ liệu chuẩn hóa, sẵn sàng\nkết nối hệ thống quản lý tổng TH")
            ]
        }
    ]

    total_w = 17.6
    card_w = (total_w - 3 * 0.45) / 4 # ~4.06
    card_h = 6.6
    top_y = 1.8

    for i, col in enumerate(cols):
        cx = 0.8 + i * (card_w + 0.45)

        # Main Card Box
        card = patches.FancyBboxPatch((cx, top_y), card_w, card_h, boxstyle="round,pad=0.08,rounding_size=0.18",
                                      facecolor="#FFFFFF", edgecolor="#CBD5E1", linewidth=1.5)
        ax.add_patch(card)

        # Header Banner
        hbar = patches.FancyBboxPatch((cx, top_y + card_h - 1.15), card_w, 1.15, boxstyle="round,pad=0.08,rounding_size=0.18",
                                     facecolor=col["color"], edgecolor="none")
        ax.add_patch(hbar)

        # Tier number tag
        tier_tag = patches.FancyBboxPatch((cx + 0.25, top_y + card_h - 0.4), card_w - 0.5, 0.26, boxstyle="round,pad=0.04,rounding_size=0.08",
                                          facecolor="#FFFFFF", alpha=0.25, edgecolor=col["accent"], lw=1)
        ax.add_patch(tier_tag)
        ax.text(cx + card_w/2, top_y + card_h - 0.27, col["tier"], fontsize=9.5, fontweight='bold', color="#FFFFFF", ha='center', va='center')

        # Tier title & subtitle
        ax.text(cx + card_w/2, top_y + card_h - 0.65, col["name"], fontsize=11.5, fontweight='bold', color="#FFFFFF", ha='center', va='center')
        ax.text(cx + card_w/2, top_y + card_h - 0.95, col["subtitle"], fontsize=8.5, color="#E2E8F0", ha='center', va='center')

        # List of items
        item_y_start = top_y + card_h - 1.35
        for j, (it_title, it_desc) in enumerate(col["items"]):
            iy = item_y_start - j * 1.02
            it_box = patches.FancyBboxPatch((cx + 0.15, iy - 0.72), card_w - 0.3, 0.86, boxstyle="round,pad=0.05,rounding_size=0.1",
                                           facecolor=col["bg"], edgecolor=col["accent"], linewidth=0.8, alpha=0.9)
            ax.add_patch(it_box)

            # Bullet icon / number
            ax.add_patch(patches.Circle((cx + 0.4, iy - 0.16), 0.12, facecolor=col["accent"], edgecolor="none"))
            ax.text(cx + 0.4, iy - 0.16, str(j+1), fontsize=8, fontweight='bold', color="#FFFFFF", ha='center', va='center')

            ax.text(cx + 0.65, iy - 0.16, it_title, fontsize=9.2, fontweight='bold', color=TEXT_DARK, va='center')
            ax.text(cx + 0.30, iy - 0.48, it_desc, fontsize=7.8, color="#475569", va='center', linespacing=1.15)

        # Forward Connection Arrow to next block (Carefully positioned to avoid card overlap)
        if i < len(cols) - 1:
            arrow_x = cx + card_w + 0.05
            arrow_y = top_y + card_h / 2
            ax.annotate("", xy=(arrow_x + 0.35, arrow_y), xytext=(arrow_x, arrow_y),
                        arrowprops=dict(arrowstyle="->", color=TECH_BLUE, lw=2.2, mutation_scale=16))
            link_lbl = "Cáp PoE" if i==0 else ("LAN Gb" if i==1 else "Web LAN")
            ax.text(arrow_x + 0.175, arrow_y + 0.28, link_lbl,
                    fontsize=7.5, fontweight='bold', color=TECH_BLUE, ha='center')

    # ---------------------------------------------------------
    # BOTTOM HIGHLIGHT BAND: SECURITY & RESILIENCE HIGHLIGHTS
    # ---------------------------------------------------------
    bot_y = 0.65
    bot_h = 0.95
    bot_card = patches.FancyBboxPatch((0.8, bot_y), total_w, bot_h, boxstyle="round,pad=0.08,rounding_size=0.15",
                                      facecolor="#0B2A5B", edgecolor="#1E3A8A", linewidth=1.2)
    ax.add_patch(bot_card)

    ax.text(1.2, bot_y + bot_h/2 + 0.15, "ĐẶC TÍNH VẬN HÀNH THỰC ĐỊA: ĐỘC LẬP TẠI TRẠI — AN TOÀN SINH HỌC & TIẾT KIỆM CHI PHÍ",
            fontsize=11.5, fontweight='bold', color="#FDE047", va='center')

    features = [
        "● 100% Vận hành Offline: Mất Internet camera và Edge AI vẫn hoạt động 24/7",
        "● 0% Cước dữ liệu 4G: Toàn bộ video xử lý tại chỗ trên Edge AI Server",
        "● An toàn sinh học & Cơ giới: Nguồn PoE 48V chống giật, đường TMR thông thoáng"
    ]
    ax.text(1.2, bot_y + bot_h/2 - 0.20, "   •   ".join(features), fontsize=8.6, color="#E2E8F0", va='center')

    out_file = os.path.join(OUTPUT_DIR, "slide_so_do_he_thong_thong_tin.png")
    plt.savefig(out_file, dpi=200, bbox_inches='tight')
    plt.close()
    print("Information system diagram saved at:", out_file)
    return out_file

# -----------------------------------------------------------------------------
# 3. GENERATE SLIDE: MỤC LỤC MỚI (NEW AGENDA / TABLE OF CONTENTS)
# -----------------------------------------------------------------------------
def generate_agenda_image():
    print("Generating New Agenda / Table of Contents Slide Image...")
    fig, ax = plt.subplots(figsize=(19.2, 10.8), dpi=200)
    fig.patch.set_facecolor(BG_COLOR)
    ax.set_facecolor(BG_COLOR)
    ax.set_xlim(0, 19.2)
    ax.set_ylim(0, 10.8)
    ax.axis('off')

    # Decorative background graphics
    bg_circle1 = patches.Circle((18.5, 9.5), 3.0, facecolor="#EBF3FC", edgecolor="none", alpha=0.6)
    bg_circle2 = patches.Circle((0.5, 1.0), 2.5, facecolor="#F0FDF4", edgecolor="none", alpha=0.5)
    ax.add_patch(bg_circle1)
    ax.add_patch(bg_circle2)

    # Header with wider pill box
    tag_box = patches.FancyBboxPatch((0.8, 9.85), 5.4, 0.42, boxstyle="round,pad=0.08,rounding_size=0.15",
                                     facecolor="#EBF3FC", edgecolor="#93C5FD", linewidth=1.2)
    ax.add_patch(tag_box)
    ax.text(1.0, 10.02, "TH TRUE MILK  |  KẾ HOẠCH DỰ ÁN TỔNG THỂ",
            fontsize=11, fontweight='bold', color=TECH_BLUE, va='center')

    ax.text(0.8, 9.30, "MỤC LỤC DỰ ÁN",
            fontsize=32, fontweight='bold', color=NAVY_HEADER, va='center')
    ax.text(0.8, 8.75, "ỨNG DỤNG AI TRONG THEO DÕI SỨC KHỎE BÒ SỮA — TH TRUE MILK × SUMO ROBOTICS",
            fontsize=14, fontweight='bold', color=FARM_GREEN, va='center')

    # TH Milk Logo
    th_logo_path = r"d:\DU_AN_DAT\cow-monitoring\th_milk_logo.png"
    if os.path.exists(th_logo_path):
        try:
            th_img = Image.open(th_logo_path)
            logo_ax = fig.add_axes([0.86, 0.88, 0.08, 0.09])
            logo_ax.imshow(th_img)
            logo_ax.axis('off')
        except Exception:
            pass

    # 10 AGENDA ITEMS
    agenda_items = [
        # Left Column: Parts 1 to 5
        ("01", "Hệ thống giám sát bò bằng AI", "Tổng quan giải pháp, thị giác máy tính & giám sát sức khỏe thời gian thực", "#063569", False),
        ("02", "Sơ đồ bố trí camera trong chuồng trại", "Mặt bằng 60m×24m, 6 vị trí camera chuyên dụng (có Camera nhiệt IRT)", "#0B4B29", True),
        ("03", "Sơ đồ hệ thống thông tin & Luồng dữ liệu", "Hạ tầng mạng PoE nội bộ, trạm xử lý Edge AI 100% Offline & Dashboard trại", "#1666D0", True),
        ("04", "Kiến trúc & Quy trình vận hành 5 lớp", "Mô hình phân tầng tích hợp từ hiện trường chuồng đến trung tâm điều hành", "#063569", False),
        ("05", "Vòng kín nghiệp vụ vận hành 6 bước", "Chu trình khép kín: Thu thập → Phân tích → Cảnh báo → Thú y xác nhận", "#063569", False),

        # Right Column: Parts 6 to 10
        ("06", "Phân tích hành vi & Phát hiện bệnh", "Phát hiện bò đi khập khiễng (Lameness), góc cong sống lưng & tỷ lệ nằm nghỉ", "#063569", False),
        ("07", "Tập dữ liệu huấn luyện & Mô hình AI", "Dữ liệu thực địa chuồng trại độc quyền, chuẩn hóa không rò rỉ dữ liệu", "#063569", False),
        ("08", "Video demo thực tế tại hiện trường", "Trực quan hóa nhận diện cá thể, đọc thẻ tai Vision & phân tích dáng đi", "#063569", False),
        ("09", "Kết quả đánh giá mô hình", "Ma trận nhầm lẫn định lượng, đường cong Precision-Recall & F1 Score", "#063569", False),
        ("10", "Hướng phát triển: Tự động hóa & Giám sát", "Hệ thống làm mát thông minh theo thân nhiệt & Robot cấp thức ăn AGV", "#063569", False),
    ]

    col_w = 8.5
    col_gap = 0.6
    card_h = 1.3
    row_gap = 0.22

    for idx, (num, title, desc, clr, is_new) in enumerate(agenda_items):
        is_right = idx >= 5
        col_idx = idx - 5 if is_right else idx
        cx = 0.8 + (col_w + col_gap) if is_right else 0.8
        cy = 8.35 - (col_idx + 1) * (card_h + row_gap)

        # Card container
        card_face = "#FEF3C7" if is_new and num=="02" else ("#EFF6FF" if is_new and num=="03" else "#FFFFFF")
        card_edge = "#F59E0B" if is_new and num=="02" else ("#3B82F6" if is_new and num=="03" else "#CBD5E1")
        card_lw = 2.0 if is_new else 1.2

        item_card = patches.FancyBboxPatch((cx, cy), col_w, card_h, boxstyle="round,pad=0.08,rounding_size=0.18",
                                           facecolor=card_face, edgecolor=card_edge, linewidth=card_lw)
        ax.add_patch(item_card)

        # Number chip badge
        chip_x, chip_y = cx + 0.35, cy + card_h/2 - 0.4
        chip_w, chip_h = 0.85, 0.8
        chip_color = "#D97706" if is_new and num=="02" else ("#1666D0" if is_new and num=="03" else NAVY_HEADER)
        chip = patches.FancyBboxPatch((chip_x, chip_y), chip_w, chip_h, boxstyle="round,pad=0.06,rounding_size=0.15",
                                      facecolor=chip_color, edgecolor="none")
        ax.add_patch(chip)
        ax.text(chip_x + chip_w/2, chip_y + chip_h/2, num,
                fontsize=16, fontweight='bold', color="#FFFFFF", ha='center', va='center')

        # Title text
        ax.text(cx + 1.45, cy + card_h - 0.42, title,
                fontsize=13.5, fontweight='bold', color=NAVY_HEADER if not is_new else (FARM_GREEN if num=="02" else TECH_BLUE), va='center')

        # Description text
        ax.text(cx + 1.45, cy + 0.35, desc,
                fontsize=10, color=TEXT_MUTED if not is_new else "#334155", va='center')

        # [MỚI] Badge for new additions
        if is_new:
            new_badge = patches.FancyBboxPatch((cx + col_w - 1.25, cy + card_h - 0.45), 1.05, 0.3,
                                               boxstyle="round,pad=0.04,rounding_size=0.1",
                                               facecolor="#DC2626" if num=="02" else "#2563EB", edgecolor="none")
            ax.add_patch(new_badge)
            ax.text(cx + col_w - 0.725, cy + card_h - 0.3, "MỤC MỚI",
                fontsize=8.5, fontweight='bold', color="#FFFFFF", ha='center', va='center')

    # Footer note
    ax.text(0.8, 0.4, "Đồng hành cùng TH true MILK: Thật sự thiên nhiên – Vì tầm vóc Việt   |   Sumo Robotics Vietnam",
            fontsize=10.5, color="#94A3B8")

    out_file = os.path.join(OUTPUT_DIR, "slide_muc_luc_moi.png")
    plt.savefig(out_file, dpi=200, bbox_inches='tight')
    plt.close()
    print("New Agenda image saved at:", out_file)
    return out_file

if __name__ == '__main__':
    img_cam = generate_camera_layout_image()
    img_sys = generate_system_diagram_image()
    img_agd = generate_agenda_image()
    print("All 3 slide images generated successfully with perfect realistic layout!")
