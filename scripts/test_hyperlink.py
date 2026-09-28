import docx
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls, qn

def add_hyperlink(paragraph, url, text, color="0284C7", underline=True, font_size_pt=9.5):
    part = paragraph.part
    r_id = part.relate_to(url, docx.opc.constants.RELATIONSHIP_TYPE.HYPERLINK, is_external=True)
    hyperlink = parse_xml(f'<w:hyperlink {nsdecls("w")} r:id="{r_id}" {nsdecls("r")}/>')
    half_pts = int(font_size_pt * 2)
    new_run = parse_xml(f'<w:r {nsdecls("w")}><w:rPr><w:rFonts {nsdecls("w")} w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:color {nsdecls("w")} w:val="{color}"/><w:sz {nsdecls("w")} w:val="{half_pts}"/><w:u {nsdecls("w")} w:val="single"/></w:rPr><w:t>{text}</w:t></w:r>')
    hyperlink.append(new_run)
    paragraph._p.append(hyperlink)
    return hyperlink

doc = docx.Document()
p = doc.add_paragraph("Link kiểm tra: ")
add_hyperlink(p, "https://www.sieuthivienthong.com/camera-ip-hong-ngoai-4.0-megapixel-hikvision-ds-2cd1043g2-liuf-83113.html", "Camera Hikvision DS-2CD1043G2-LIUF")
doc.save("test_hl.docx")
print("Saved test_hl.docx successfully!")
