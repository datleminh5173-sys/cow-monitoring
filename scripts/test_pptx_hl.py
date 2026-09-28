from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
blank_layout = prs.slide_layouts[6]
slide = prs.slides.add_slide(blank_layout)

txBox = slide.shapes.add_textbox(Inches(1), Inches(1), Inches(8), Inches(2))
tf = txBox.text_frame
p = tf.paragraphs[0]
p.text = "Camera Link: "
r = p.add_run()
r.text = "Hikvision DS-2CD1043G2-LIUF"
r.hyperlink.address = "https://www.sieuthivienthong.com/camera-ip-hong-ngoai-4.0-megapixel-hikvision-ds-2cd1043g2-liuf-83113.html"
r.font.underline = True
r.font.color.rgb = RGBColor(2, 132, 199)

prs.save("test_hl.pptx")
print("Saved test_hl.pptx successfully!")
