"""
Generate a companion .pptx for the TH True Milk AI Cow Monitoring presentation.
Dark theme mirroring the web deck: near-black bg, hairline borders, one brand blue.
Run:  python scripts/make_pptx.py
"""
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
import os

INK        = RGBColor(0x05, 0x05, 0x06)
INK_2      = RGBColor(0x0A, 0x0A, 0x0C)
SURFACE    = RGBColor(0x14, 0x14, 0x17)
LINE       = RGBColor(0x26, 0x26, 0x2B)
LINE_STR   = RGBColor(0x3A, 0x3A, 0x42)
WHITE      = RGBColor(0xF4, 0xF5, 0xF7)
WHITE_DIM  = RGBColor(0x9A, 0x9B, 0xA1)
WHITE_FAINT= RGBColor(0x63, 0x64, 0x6B)
BRAND      = RGBColor(0x3F, 0x7D, 0xDD)
BRAND_SOFT = RGBColor(0x6E, 0xA3, 0xF0)
OK         = RGBColor(0x34, 0xC9, 0x8A)
WARN       = RGBColor(0xE0, 0xB3, 0x41)
CRIT       = RGBColor(0xE0, 0x57, 0x4B)

HERE = os.path.dirname(os.path.abspath(__file__))
MEDIA = os.path.normpath(os.path.join(HERE, "..", "presentation-app", "public", "media"))
OUT   = os.path.normpath(os.path.join(HERE, "..", "reports", "executive_project_summary",
                     "TH_True_Milk_AI_Cow_Monitoring.pptx"))

FONT = "Segoe UI"
MONO = "Consolas"

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
SW, SH = prs.slide_width, prs.slide_height
BLANK = prs.slide_layouts[6]
TOTAL = 9


def add_slide():
    s = prs.slides.add_slide(BLANK)
    bg = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, SW, SH)
    bg.fill.solid(); bg.fill.fore_color.rgb = INK
    bg.line.fill.background(); bg.shadow.inherit = False
    return s


def rect(slide, x, y, w, h, fill=None, line=LINE, line_w=0.75):
    sh = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, x, y, w, h)
    if fill is None:
        sh.fill.background()
    else:
        sh.fill.solid(); sh.fill.fore_color.rgb = fill
    if line is None:
        sh.line.fill.background()
    else:
        sh.line.color.rgb = line; sh.line.width = Pt(line_w)
    sh.shadow.inherit = False
    return sh


def text(slide, x, y, w, h, runs, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP,
         space_after=4, line_spacing=1.0):
    tb = slide.shapes.add_textbox(x, y, w, h)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    for i, para in enumerate(runs):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.space_after = Pt(space_after)
        p.line_spacing = line_spacing
        for (t, size, color, bold, font) in para:
            r = p.add_run(); r.text = t
            r.font.size = Pt(size); r.font.color.rgb = color
            r.font.bold = bold; r.font.name = font
    return tb


def eyebrow(slide, x, y, label, color=WHITE_FAINT):
    rect(slide, x, y + Emu(45720), Inches(0.28), Pt(1.1), fill=BRAND, line=None)
    text(slide, x + Inches(0.4), y - Emu(20000), Inches(8), Inches(0.3),
         [[(label.upper(), 10.5, color, True, MONO)]])


def footer(slide, idx):
    rect(slide, Inches(0.6), SH - Inches(0.62), SW - Inches(1.2), Pt(0.75), fill=LINE, line=None)
    text(slide, Inches(0.6), SH - Inches(0.5), Inches(8), Inches(0.3),
         [[("TH TRUE MILK  ·  AI COW MONITORING INITIATIVE", 8.5, WHITE_FAINT, False, MONO)]])
    text(slide, SW - Inches(1.6), SH - Inches(0.5), Inches(1), Inches(0.3),
         [[(f"{idx:02d} / {TOTAL:02d}", 8.5, WHITE_FAINT, False, MONO)]], align=PP_ALIGN.RIGHT)

# ══════════════════════════════════════════════════════════════════
# SLIDE 1 — Title
# ══════════════════════════════════════════════════════════════════
s = add_slide()
rect(s, SW - Inches(4), -Inches(1.5), Inches(5), Inches(5), fill=INK_2, line=None)
rect(s, Inches(0.9), Inches(2.5), Pt(3), Inches(2.3), fill=BRAND, line=None)
eyebrow(s, Inches(0.9), Inches(2.0), "Dự án AI · Trang trại bò sữa")
text(s, Inches(0.9), Inches(2.6), Inches(10.5), Inches(1.7),
     [[("Giám sát đàn bò bằng", 46, WHITE, True, FONT)],
      [("AI thị giác máy tính", 46, WHITE_DIM, True, FONT)]], line_spacing=1.02)
text(s, Inches(0.9), Inches(4.6), Inches(10), Inches(1),
     [[("Cảnh báo sớm dấu hiệu bệnh và giám sát lượng — phân bố thức ăn theo thời gian thực,", 14, WHITE_DIM, False, FONT)],
      [("cho hàng nghìn chuồng bò trên toàn hệ thống TH True Milk.", 14, WHITE_DIM, False, FONT)]],
     line_spacing=1.25)
stats = [("947", "Videos phân tích"), ("22,258", "Ảnh gán nhãn"),
         ("53,076", "Ảnh Detection"), ("24,203", "Ảnh Pose 16 khớp")]
sx = Inches(0.9)
for val, lab in stats:
    rect(s, sx, Inches(5.9), Inches(2.7), Inches(0.95), fill=SURFACE, line=LINE)
    rect(s, sx, Inches(5.9), Pt(2), Inches(0.95), fill=BRAND, line=None)
    text(s, sx + Inches(0.25), Inches(6.02), Inches(2.3), Inches(0.7),
         [[(val, 22, WHITE, True, MONO)], [(lab, 9.5, WHITE_FAINT, False, FONT)]])
    sx += Inches(2.85)

# ══════════════════════════════════════════════════════════════════
# SLIDE 2 — Two objectives
# ══════════════════════════════════════════════════════════════════
s = add_slide()
eyebrow(s, Inches(0.6), Inches(0.55), "Mục tiêu dự án")
text(s, Inches(0.6), Inches(0.9), Inches(11), Inches(0.8),
     [[("Hai trụ cột của hệ thống", 34, WHITE, True, FONT)]])
cards = [
    ("01", "Cảnh báo sớm sức khỏe đàn bò",
     "Phát hiện bò, theo dõi từng cá thể, phân tích tư thế, dáng đi và hành vi.",
     ["Đi khập khiễng (lameness)", "Giảm / bỏ ăn", "Nằm quá lâu / ít vận động"],
     "Cảnh báo nguy cơ + video bằng chứng"),
    ("02", "Giám sát thức ăn (RGB-D)",
     "Camera RGB-D đo hình học bề mặt thức ăn, tính thể tích và ước lượng khối lượng.",
     ["So mặt phẳng máng trống → thể tích", "Đánh giá phân bố theo đoạn máng",
      "Đề xuất: bổ sung · đẩy sát · thu gom"],
     "Khối lượng (kg) + vị trí phân bố"),
]
cx = Inches(0.6)
for code, title, summ, pts, out in cards:
    rect(s, cx, Inches(1.95), Inches(5.95), Inches(4.5), fill=SURFACE, line=LINE)
    rect(s, cx, Inches(1.95), Inches(5.95), Pt(2), fill=BRAND, line=None)
    text(s, cx + Inches(0.4), Inches(2.2), Inches(1.5), Inches(0.9),
         [[(code, 44, RGBColor(0x2A, 0x2A, 0x30), True, MONO)]])
    text(s, cx + Inches(0.4), Inches(3.15), Inches(5.2), Inches(0.6),
         [[(title, 19, WHITE, True, FONT)]])
    text(s, cx + Inches(0.4), Inches(3.75), Inches(5.2), Inches(0.7),
         [[(summ, 11.5, WHITE_DIM, False, FONT)]], line_spacing=1.2)
    py = Inches(4.55)
    for p in pts:
        rect(s, cx + Inches(0.42), py + Emu(60000), Pt(3.5), Pt(3.5), fill=BRAND, line=None)
        text(s, cx + Inches(0.62), py - Emu(40000), Inches(5.0), Inches(0.3),
             [[(p, 11, WHITE_DIM, False, FONT)]])
        py += Inches(0.4)
    rect(s, cx + Inches(0.4), Inches(5.75), Inches(5.15), Pt(0.75), fill=LINE, line=None)
    text(s, cx + Inches(0.4), Inches(5.9), Inches(5.15), Inches(0.5),
         [[("KẾT QUẢ ĐẦU RA", 8.5, WHITE_FAINT, True, MONO)],
          [(out, 11.5, WHITE, False, FONT)]])
    cx += Inches(6.18)
footer(s, 2)

# ══════════════════════════════════════════════════════════════════
# SLIDE 3 — Pipeline stage 1 (video)
# ══════════════════════════════════════════════════════════════════
s = add_slide()
eyebrow(s, Inches(0.6), Inches(0.55), "Kiến trúc pipeline · Stage 1")
text(s, Inches(0.6), Inches(0.9), Inches(11), Inches(0.8),
     [[("Phát hiện bò — YOLO26m Detection v6.4", 30, WHITE, True, FONT)]])
vid = os.path.join(MEDIA, "media1.mp4")
if os.path.exists(vid):
    rect(s, Inches(0.6), Inches(2.0), Inches(7.4), Inches(4.4), fill=SURFACE, line=LINE)
    s.shapes.add_movie(vid, Inches(0.7), Inches(2.1), Inches(7.2), Inches(4.2),
                       poster_frame_image=None, mime_type="video/mp4")
fx = Inches(8.35)
facts = [("0.719", "mAP50"), ("0.476", "mAP50-95"), ("53,076", "Ảnh train/val/test")]
fy = Inches(2.0)
for val, lab in facts:
    rect(s, fx, fy, Inches(4.35), Inches(1.0), fill=SURFACE, line=LINE)
    rect(s, fx, fy, Pt(2), Inches(1.0), fill=BRAND, line=None)
    text(s, fx + Inches(0.3), fy + Inches(0.14), Inches(4), Inches(0.7),
         [[(val, 22, WHITE, True, MONO)], [(lab, 10, WHITE_FAINT, False, FONT)]])
    fy += Inches(1.15)
text(s, fx, fy + Inches(0.1), Inches(4.35), Inches(1.3),
     [[("Nhận diện mọi cá thể kể cả khi bị che khuất 80–90%", 11, WHITE_DIM, False, FONT)],
      [("bởi máng, tường chuồng, hàng rào sắt — mọi góc 360°.", 11, WHITE_DIM, False, FONT)]],
     line_spacing=1.25)
footer(s, 3)


# ══════════════════════════════════════════════════════════════════
# SLIDE 4 — Pipeline stage 2 & 3 (two videos)
# ══════════════════════════════════════════════════════════════════
s = add_slide()
eyebrow(s, Inches(0.6), Inches(0.55), "Kiến trúc pipeline · Stage 2 & 3")
text(s, Inches(0.6), Inches(0.9), Inches(11), Inches(0.7),
     [[("Theo dõi cá thể · Pose 16 khớp", 32, WHITE, True, FONT)]])
for i, (mfile, title, sub) in enumerate([
    ("media2.mp4", "Theo dõi từng cá thể", "BoT-SORT / ByteTrack · ID ổn định qua che khuất"),
    ("media3.mp4", "Pose 16 khớp + hành vi", "YOLO26m-Pose · 28–35 FPS · đứng/nằm/đi/ăn"),
]):
    bx = Inches(0.6) + i * Inches(6.18)
    rect(s, bx, Inches(1.85), Inches(5.95), Inches(4.55), fill=SURFACE, line=LINE)
    rect(s, bx, Inches(1.85), Inches(5.95), Pt(2), fill=BRAND, line=None)
    vp = os.path.join(MEDIA, mfile)
    if os.path.exists(vp):
        s.shapes.add_movie(vp, bx + Inches(0.15), Inches(2.0), Inches(5.65), Inches(3.3),
                           poster_frame_image=None, mime_type="video/mp4")
    text(s, bx + Inches(0.2), Inches(5.45), Inches(5.5), Inches(0.8),
         [[(title, 15, WHITE, True, FONT)], [(sub, 10.5, WHITE_FAINT, False, FONT)]])
footer(s, 4)

# ══════════════════════════════════════════════════════════════════
# SLIDE 5 — Alert stage (image)
# ══════════════════════════════════════════════════════════════════
s = add_slide()
eyebrow(s, Inches(0.6), Inches(0.55), "Kiến trúc pipeline · Stage 4")
text(s, Inches(0.6), Inches(0.9), Inches(11), Inches(0.8),
     [[("Điểm bất thường & cảnh báo", 32, WHITE, True, FONT)]])
img = os.path.join(MEDIA, "image32.png")
if os.path.exists(img):
    rect(s, Inches(0.6), Inches(1.95), Inches(7.6), Inches(4.5), fill=SURFACE, line=LINE)
    s.shapes.add_picture(img, Inches(0.7), Inches(2.05), Inches(7.4), Inches(4.3))
sevs = [("Theo dõi", BRAND_SOFT), ("Cần kiểm tra", WARN), ("Khẩn", CRIT)]
sy = Inches(2.5)
text(s, Inches(8.55), Inches(1.95), Inches(4.2), Inches(0.4),
     [[("BA MỨC CẢNH BÁO", 9.5, WHITE_FAINT, True, MONO)]])
for name, color in sevs:
    rect(s, Inches(8.55), sy, Inches(4.2), Inches(0.72), fill=SURFACE, line=LINE)
    rect(s, Inches(8.55), sy, Pt(2), Inches(0.72), fill=color, line=None)
    text(s, Inches(8.8), sy + Inches(0.2), Inches(3.8), Inches(0.4),
         [[(name, 14, WHITE, True, FONT)]])
    sy += Inches(0.85)
text(s, Inches(8.55), sy + Inches(0.2), Inches(4.2), Inches(1.5),
     [[("Mỗi cảnh báo gồm: ID bò · thời gian · vị trí · mức tin cậy · video bằng chứng.", 11, WHITE_DIM, False, FONT)]],
     line_spacing=1.25)
footer(s, 5)


# ══════════════════════════════════════════════════════════════════
# SLIDE 6 — Feed RGB-D results table
# ══════════════════════════════════════════════════════════════════
s = add_slide()
eyebrow(s, Inches(0.6), Inches(0.55), "Thức ăn · RGB-D")
text(s, Inches(0.6), Inches(0.9), Inches(11), Inches(0.7),
     [[("Kết quả ước lượng khối lượng thức ăn", 30, WHITE, True, FONT)]])
rows = [
    ("Kịch bản", "Lần", "Thực tế", "Ước lượng", "MAE", "Sai số"),
    ("1.5m Indoor", "6", "32.45", "28.53", "3.92", "12.1%"),
    ("1.5m Outdoor", "2", "32.45", "36.28", "3.83", "11.8%"),
    ("2m Indoor", "3", "32.45", "35.87", "3.42", "10.5%"),
    ("2m Outdoor", "2", "32.45", "32.83", "0.58", "1.8%"),
    ("1m", "7", "11.10", "11.04", "0.89", "8.0%"),
]
tx, ty, tw = Inches(0.6), Inches(2.0), Inches(8.3)
rh = Inches(0.6)
col_w = [Inches(2.2), Inches(1.0), Inches(1.3), Inches(1.4), Inches(1.0), Inches(1.4)]
for ri, row in enumerate(rows):
    cx = tx
    head = ri == 0
    rect(s, tx, ty + ri * rh, tw, rh, fill=INK_2 if head else SURFACE, line=LINE, line_w=0.5)
    for ci, cell in enumerate(row):
        color = WHITE_FAINT if head else (WHITE if ci in (0, 3) else WHITE_DIM)
        align = PP_ALIGN.LEFT if ci == 0 else PP_ALIGN.RIGHT
        text(s, cx + Inches(0.2), ty + ri * rh + Inches(0.16), col_w[ci] - Inches(0.4), Inches(0.35),
             [[(cell, 9.5 if head else 11, color, head or ci == 0, MONO)]], align=align)
        cx += col_w[ci]
dx = Inches(9.15)
rect(s, dx, Inches(2.0), Inches(3.55), Inches(3.6), fill=SURFACE, line=LINE)
rect(s, dx, Inches(2.0), Inches(3.55), Pt(2), fill=BRAND, line=None)
text(s, dx + Inches(0.3), Inches(2.25), Inches(3), Inches(0.4),
     [[("MẬT ĐỘ HIỆU CHUẨN", 9.5, WHITE_FAINT, True, MONO)]])
text(s, dx + Inches(0.3), Inches(2.8), Inches(3), Inches(2.4),
     [[("Máng 1.5 / 2m", 11, WHITE_DIM, False, FONT)],
      [("85.44 kg/m³", 19, WHITE, True, MONO)],
      [(" ", 6, WHITE_DIM, False, FONT)],
      [("Máng 1m", 11, WHITE_DIM, False, FONT)],
      [("31.32 kg/m³", 19, WHITE, True, MONO)]])
text(s, dx + Inches(0.3), Inches(4.9), Inches(3), Inches(0.6),
     [[("Mật độ thay đổi theo loại thức ăn & độ ẩm.", 9.5, WHITE_FAINT, False, FONT)]], line_spacing=1.2)
footer(s, 6)

# ══════════════════════════════════════════════════════════════════
# SLIDE 7 — Model arsenal
# ══════════════════════════════════════════════════════════════════
s = add_slide()
eyebrow(s, Inches(0.6), Inches(0.55), "Kho mô hình")
text(s, Inches(0.6), Inches(0.9), Inches(11), Inches(0.7),
     [[("Bốn mô hình đã huấn luyện", 32, WHITE, True, FONT)]])
mdl = [
    ("Detection v6.4", "YOLO26m", "0.719", "mAP50 · 53,076 ảnh", BRAND),
    ("Pose v8.8.3", "YOLO26m-POSE", "0.913", "mAP50 (box) · 24,203 ảnh", BRAND),
    ("Ear-Tag v1 + OCR", "YOLO26s + CRNN", "0.912", "mAP50 nhận diện thẻ tai", OK),
    ("Behavior v1", "YOLO26s", "R&D", "Baseline · chưa lâm sàng", WARN),
]
cx = Inches(0.6)
for name, arch, metric, mlabel, accent in mdl:
    rect(s, cx, Inches(1.95), Inches(2.95), Inches(4.4), fill=SURFACE, line=LINE)
    rect(s, cx, Inches(1.95), Inches(2.95), Pt(2), fill=accent, line=None)
    text(s, cx + Inches(0.25), Inches(2.25), Inches(2.5), Inches(0.4),
         [[(arch.upper(), 8.5, accent, True, MONO)]])
    text(s, cx + Inches(0.25), Inches(2.75), Inches(2.5), Inches(0.8),
         [[(metric, 28, WHITE, True, MONO)]])
    text(s, cx + Inches(0.25), Inches(3.5), Inches(2.5), Inches(0.6),
         [[(mlabel, 9.5, WHITE_FAINT, False, FONT)]], line_spacing=1.2)
    rect(s, cx + Inches(0.25), Inches(4.4), Inches(2.45), Pt(0.75), fill=LINE, line=None)
    text(s, cx + Inches(0.25), Inches(4.6), Inches(2.5), Inches(1.6),
         [[(name, 15, WHITE, True, FONT)]])
    cx += Inches(3.08)
footer(s, 7)


# ══════════════════════════════════════════════════════════════════
# SLIDE 8 — Dashboard mockup
# ══════════════════════════════════════════════════════════════════
s = add_slide()
eyebrow(s, Inches(0.6), Inches(0.55), "Bộ điều khiển")
text(s, Inches(0.6), Inches(0.9), Inches(11), Inches(0.7),
     [[("Dashboard giám sát thời gian thực", 30, WHITE, True, FONT)]])
kpis = [("12", "khu trực tuyến", WHITE), ("2,900+", "bò giám sát", WHITE),
        ("21", "cảnh báo hoạt", WARN), ("30", "FPS edge", WHITE)]
kx = Inches(0.6)
for val, lab, vc in kpis:
    rect(s, kx, Inches(1.9), Inches(2.95), Inches(1.05), fill=SURFACE, line=LINE)
    rect(s, kx, Inches(1.9), Pt(2), Inches(1.05), fill=vc, line=None)
    text(s, kx + Inches(0.28), Inches(2.05), Inches(2.5), Inches(0.8),
         [[(val, 24, vc, True, MONO)], [(lab, 9.5, WHITE_FAINT, False, FONT)]])
    kx += Inches(3.08)
bx0, by0 = Inches(0.6), Inches(3.3)
barns = [("A1", "ok"), ("A2", "ok"), ("A3", "warn"), ("B1", "ok"),
         ("B2", "crit"), ("B3", "ok"), ("C1", "ok"), ("C2", "warn"),
         ("C3", "ok"), ("D1", "ok"), ("D2", "ok"), ("D3", "crit")]
sc = {"ok": OK, "warn": WARN, "crit": CRIT}
for i, (bid, st) in enumerate(barns):
    r, c = divmod(i, 6)
    bx = bx0 + c * Inches(1.35)
    by = by0 + r * Inches(1.35)
    rect(s, bx, by, Inches(1.2), Inches(1.2), fill=SURFACE, line=LINE_STR if st != "ok" else LINE)
    rect(s, bx, by, Inches(1.2), Pt(2), fill=sc[st], line=None)
    text(s, bx + Inches(0.18), by + Inches(0.28), Inches(1), Inches(0.4),
         [[(bid, 16, WHITE, True, MONO)]])
    rect(s, bx + Inches(0.2), by + Inches(0.82), Pt(5), Pt(5), fill=sc[st], line=None)
ax = Inches(9.0)
rect(s, ax, Inches(3.3), Inches(3.7), Inches(2.7), fill=SURFACE, line=LINE)
rect(s, ax, Inches(3.3), Pt(2), Inches(2.7), fill=CRIT, line=None)
text(s, ax + Inches(0.28), Inches(3.5), Inches(3.2), Inches(0.4),
     [[("CẢNH BÁO GẦN ĐÂY", 9.5, WHITE_FAINT, True, MONO)]])
alerts = [("COW-90318", "Bất đối xứng bước chân", CRIT),
          ("COW-77120", "Thời gian ở máng ↓ 42%", WARN),
          ("COW-62455", "Nằm liên tục 6.2h", WARN)]
ay = Inches(3.95)
for aid, msg, col in alerts:
    rect(s, ax + Inches(0.28), ay + Inches(0.06), Pt(3), Pt(3), fill=col, line=None)
    text(s, ax + Inches(0.45), ay - Emu(20000), Inches(3.1), Inches(0.6),
         [[(aid, 10, col, True, MONO)], [(msg, 9.5, WHITE_DIM, False, FONT)]])
    ay += Inches(0.66)
text(s, Inches(0.6), Inches(6.2), Inches(11), Inches(0.3),
     [[("ĐỀ XUẤT HÀNH ĐỘNG THỨC ĂN · 24H QUA", 9.5, WHITE_FAINT, True, MONO)]])
acts = [("Không hành động", 182, OK), ("Đẩy sát vào", 41, WARN),
        ("Bổ sung TMR", 27, BRAND), ("Thu gom", 9, CRIT)]
tot = sum(a[1] for a in acts)
ay = Inches(6.55)
for name, cnt, col in acts:
    pct = cnt / tot
    text(s, Inches(0.6), ay - Emu(20000), Inches(2.2), Inches(0.25),
         [[(name, 9.5, WHITE_DIM, False, FONT)]])
    rect(s, Inches(2.9), ay, Inches(7.5), Pt(7), fill=INK_2, line=None)
    rect(s, Inches(2.9), ay, Emu(int(Inches(7.5) * pct)), Pt(7), fill=col, line=None)
    text(s, Inches(10.6), ay - Emu(20000), Inches(1.2), Inches(0.25),
         [[(f"{cnt} · {round(pct * 100)}%", 9.5, WHITE, True, MONO)]])
    ay += Inches(0.3)
footer(s, 8)

# ══════════════════════════════════════════════════════════════════
# SLIDE 9 — Roadmap & closing
# ══════════════════════════════════════════════════════════════════
s = add_slide()
eyebrow(s, Inches(0.6), Inches(0.55), "Lộ trình")
text(s, Inches(0.6), Inches(0.9), Inches(11), Inches(0.7),
     [[("Từ pilot đến toàn hệ thống", 32, WHITE, True, FONT)]])
phases = [
    ("GIAI ĐOẠN 1", "Pilot trang trại", ["Lắp camera chuồng RGB", "Detection + Pose offline", "Xác thực cùng bác sĩ thú y"]),
    ("GIAI ĐOẠN 2", "Mở rộng chuồng", ["Triển khai edge nhiều điểm", "Dashboard trung tâm", "Hiệu chuẩn RGB-D máng ăn"]),
    ("GIAI ĐOẠN 3", "Vận hành toàn hệ thống", ["Mở rộng hàng nghìn chuồng", "Tinh chỉnh theo thực tế", "Báo cáo & tuân thủ"]),
]
cx = Inches(0.6)
for tag, title, items in phases:
    rect(s, cx, Inches(1.95), Inches(3.9), Inches(3.0), fill=SURFACE, line=LINE)
    rect(s, cx, Inches(1.95), Inches(3.9), Pt(2), fill=BRAND, line=None)
    text(s, cx + Inches(0.3), Inches(2.2), Inches(3.3), Inches(0.4),
         [[(tag, 9.5, BRAND_SOFT, True, MONO)]])
    text(s, cx + Inches(0.3), Inches(2.6), Inches(3.3), Inches(0.5),
         [[(title, 16, WHITE, True, FONT)]])
    iy = Inches(3.3)
    for it in items:
        rect(s, cx + Inches(0.32), iy + Inches(0.06), Pt(3), Pt(3), fill=BRAND, line=None)
        text(s, cx + Inches(0.5), iy - Emu(20000), Inches(3.2), Inches(0.3),
             [[(it, 11, WHITE_DIM, False, FONT)]])
        iy += Inches(0.42)
    cx += Inches(4.08)
rect(s, Inches(0.6), Inches(5.3), Inches(12.13), Inches(1.5), fill=SURFACE, line=LINE)
rect(s, Inches(0.6), Inches(5.3), Pt(3), Inches(1.5), fill=BRAND, line=None)
text(s, Inches(1.0), Inches(5.5), Inches(11.3), Inches(1.2),
     [[("AI hỗ trợ quyết định — con người giữ quyền điều trị.", 20, WHITE, True, FONT)],
      [("Phát hiện sớm dấu hiệu bất thường và lượng — phân bố thức ăn, giúp can thiệp đúng lúc,", 11.5, WHITE_DIM, False, FONT)],
      [("giảm tổn thất và tối ưu chi phí thức ăn trên toàn đàn.", 11.5, WHITE_DIM, False, FONT)]],
     line_spacing=1.2)
footer(s, 9)

os.makedirs(os.path.dirname(OUT), exist_ok=True)
prs.save(OUT)
print(f"Saved: {os.path.abspath(OUT)}")
print(f"Slides: {len(prs.slides._sldIdLst)}")

