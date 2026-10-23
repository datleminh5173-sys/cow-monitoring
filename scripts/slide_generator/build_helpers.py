import sys
import os
import shutil
import pptx
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

sys.stdout.reconfigure(encoding='utf-8')

# ==========================================
# PALETTE & CONSTANTS (SUMOLAB STANDARD)
# ==========================================
NAVY = RGBColor(11, 42, 91)       # #0B2A5B Primary Tech Header
TECH_BLUE = RGBColor(22, 102, 208) # #1666D0 Secondary Tech Blue
DEEP_BLUE = RGBColor(19, 69, 127)  # #13457F Accent Blue
GOLD = RGBColor(230, 160, 13)      # #E6A00D Sumo Gold
DARK_TEXT = RGBColor(30, 41, 59)   # #1E293B Body Text
MUTED_TEXT = RGBColor(100, 116, 139) # #64748B Secondary Text
CARD_BG = RGBColor(244, 248, 254)  # #F4F8FE Light Card Fill
CARD_BORDER = RGBColor(201, 220, 244) # #C9DCF4 Card Border
PILL_BG = RGBColor(234, 242, 253)  # #EAF2FD Pill Background
WHITE = RGBColor(255, 255, 255)
GREEN = RGBColor(16, 149, 93)     # #10955D Success
RED = RGBColor(220, 38, 38)       # #DC2626 Warning / Severe
DIVIDER_LINE = RGBColor(226, 232, 240)

SW = 18288000 # 20 inches
SH = 10287000 # 11.25 inches

LOGO_PATH = r"d:\DU_AN_DAT\cow-monitoring\sumolab_media\image6.png"

def set_slide_white_bg(slide):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = WHITE

def add_header(slide, title_text, subtitle_text, pill_tag="SUMO LAB  |  AI MONITORING"):
    # Section Tag Pill
    pill = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, 700000, 320000, 3800000, 360000)
    pill.fill.solid()
    pill.fill.fore_color.rgb = PILL_BG
    pill.line.color.rgb = CARD_BORDER
    pill.line.width = Pt(1)
    tf = pill.text_frame
    tf.word_wrap = False
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.text = pill_tag
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(11)
    p.font.bold = True
    p.font.color.rgb = NAVY

    # Slide Title
    tb = slide.shapes.add_textbox(700000, 720000, 13800000, 650000)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.text = title_text
    p.font.name = "Segoe UI"
    p.font.size = Pt(25)
    p.font.bold = True
    p.font.color.rgb = NAVY

    # Subtitle
    tb_sub = slide.shapes.add_textbox(700000, 1380000, 13800000, 420000)
    tf_sub = tb_sub.text_frame
    tf_sub.word_wrap = True
    tf_sub.margin_left = tf_sub.margin_top = tf_sub.margin_right = tf_sub.margin_bottom = 0
    p_sub = tf_sub.paragraphs[0]
    p_sub.text = subtitle_text
    p_sub.font.name = "Segoe UI"
    p_sub.font.size = Pt(13)
    p_sub.font.color.rgb = TECH_BLUE

    # Logo
    if os.path.exists(LOGO_PATH):
        slide.shapes.add_picture(LOGO_PATH, 15000000, 320000, 2600000, 900000)

    # Subtle horizontal line
    line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 700000, 1850000, 16888000, 15000)
    line.fill.solid()
    line.fill.fore_color.rgb = DIVIDER_LINE
    line.line.fill.background()

def add_section_divider(slide, roman_num, part_name, title_text, subtitle_text):
    set_slide_white_bg(slide)
    # Header logo
    if os.path.exists(LOGO_PATH):
        slide.shapes.add_picture(LOGO_PATH, 15000000, 400000, 2600000, 900000)

    # Big Roman Badge Box
    badge = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 1200000, 3200000, 1400000, 1400000)
    badge.fill.solid()
    badge.fill.fore_color.rgb = NAVY
    badge.line.fill.background()
    tf = badge.text_frame
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.text = roman_num
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(50)
    p.font.bold = True
    p.font.color.rgb = WHITE

    # Golden accent strip next to badge
    strip = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 2800000, 3200000, 100000, 1400000)
    strip.fill.solid()
    strip.fill.fore_color.rgb = GOLD
    strip.line.fill.background()

    # Part tag
    tb_part = slide.shapes.add_textbox(3100000, 3150000, 13500000, 500000)
    tf_p = tb_part.text_frame
    tf_p.word_wrap = True
    tf_p.margin_left = tf_p.margin_top = 0
    p = tf_p.paragraphs[0]
    p.text = part_name
    p.font.name = "Segoe UI"
    p.font.size = Pt(18)
    p.font.bold = True
    p.font.color.rgb = TECH_BLUE

    # Title
    tb_title = slide.shapes.add_textbox(3100000, 3650000, 13800000, 950000)
    tf_t = tb_title.text_frame
    tf_t.word_wrap = True
    tf_t.margin_left = tf_t.margin_top = 0
    p = tf_t.paragraphs[0]
    p.text = title_text
    p.font.name = "Segoe UI"
    p.font.size = Pt(32)
    p.font.bold = True
    p.font.color.rgb = NAVY

    # Subtitle
    tb_sub = slide.shapes.add_textbox(3100000, 4700000, 13800000, 700000)
    tf_s = tb_sub.text_frame
    tf_s.word_wrap = True
    tf_s.margin_left = tf_s.margin_top = 0
    p = tf_s.paragraphs[0]
    p.text = subtitle_text
    p.font.name = "Segoe UI"
    p.font.size = Pt(16)
    p.font.color.rgb = MUTED_TEXT

    # Bottom spec strip
    bot = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 1200000, 8500000, 15888000, 800000)
    bot.fill.solid()
    bot.fill.fore_color.rgb = CARD_BG
    bot.line.color.rgb = CARD_BORDER
    tf_b = bot.text_frame
    tf_b.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf_b.paragraphs[0]
    p.text = "HỆ THỐNG GIÁM SÁT SỨC KHỎE ĐÀN BÒ BẰNG AI  ·  SUMO SOLUTIONS VIETNAM  ·  KIẾN TRÚC VẬN HÀNH KHÉP KÍN"
    p.alignment = PP_ALIGN.CENTER
    p.font.name = "Segoe UI"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = DEEP_BLUE

def add_card(slide, left, top, width, height, title, bullets, top_stripe_color=TECH_BLUE, bg_color=CARD_BG):
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    card.fill.solid()
    card.fill.fore_color.rgb = bg_color
    card.line.color.rgb = CARD_BORDER
    card.line.width = Pt(1)

    # Top stripe
    stripe = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, left + 40000, top + 30000, width - 80000, 70000)
    stripe.fill.solid()
    stripe.fill.fore_color.rgb = top_stripe_color
    stripe.line.fill.background()

    # Title
    tb = slide.shapes.add_textbox(left + 250000, top + 150000, width - 500000, 500000)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.text = title
    p.font.name = "Segoe UI"
    p.font.size = Pt(16)
    p.font.bold = True
    p.font.color.rgb = NAVY

    # Bullets
    tb_b = slide.shapes.add_textbox(left + 250000, top + 680000, width - 500000, height - 780000)
    tf_b = tb_b.text_frame
    tf_b.word_wrap = True
    tf_b.margin_left = tf_b.margin_top = tf_b.margin_right = tf_b.margin_bottom = 0
    for idx, (b_lead, b_body) in enumerate(bullets):
        p = tf_b.paragraphs[0] if idx == 0 else tf_b.add_paragraph()
        p.space_after = Pt(6)
        r1 = p.add_run()
        r1.text = "• " + b_lead + (": " if b_lead else "")
        r1.font.name = "Segoe UI"
        r1.font.size = Pt(12)
        r1.font.bold = True
        r1.font.color.rgb = NAVY
        r2 = p.add_run()
        r2.text = b_body
        r2.font.name = "Segoe UI"
        r2.font.size = Pt(12)
        r2.font.color.rgb = DARK_TEXT

print("Helper functions defined.")
