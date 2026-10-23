from svglib.svglib import svg2rlg
from reportlab.graphics import renderPM

svg_path = r"D:\DU_AN_DAT\cow-monitoring\docs\logo-sumo.a6bd6b2.svg"
png_path = r"D:\DU_AN_DAT\cow-monitoring\docs\logo-sumo.png"

drawing = svg2rlg(svg_path)
if drawing is not None:
    renderPM.drawToFile(drawing, png_path, fmt="PNG")
    print("Successfully converted SVG to PNG.")
else:
    print("Failed to load SVG.")
