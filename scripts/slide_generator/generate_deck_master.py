import sys
import os
import shutil
import pptx
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

sys.stdout.reconfigure(encoding='utf-8')

from build_slide_functions import (
    build_slide_1, build_slide_2, build_slide_4,
    build_slide_6, build_slide_7, build_slide_9,
    build_slide_11, build_slide_12, build_slide_14, build_slide_15,
    build_slide_17, build_slide_18, build_slide_19, build_slide_20,
    add_section_divider, set_slide_white_bg, clear_all_shapes, clear_shapes_except_video
)

def run():
    src_file = r"C:\Users\ADMIN\Downloads\vãi ò\AI Monitoring_backup.pptx"
    out_file = r"output_deck.pptx"
    
    print(f"Loading presentation from {src_file}...")
    prs = pptx.Presentation(src_file)
    print(f"Original slide count: {len(prs.slides)}")
    
    # Expand to 20 slides
    blank_layout = prs.slide_layouts[6]
    while len(prs.slides) < 20:
        prs.slides.add_slide(blank_layout)
    print(f"Expanded slide count: {len(prs.slides)}")
    
    # Build each slide at its index
    print("Building Slide 1 (Index 0)...")
    build_slide_1(prs.slides[0])
    
    print("Building Slide 2 (Index 1)...")
    build_slide_2(prs.slides[1])
    
    print("Building Phần I Divider (Index 2)...")
    add_section_divider(prs.slides[2], "I", "PHẦN I",
                        "TỔNG QUAN GIẢI PHÁP & BÀI TOÁN THỰC TẾ",
                        "Thách thức chẩn đoán sớm bệnh móng (Lameness) trong chăn nuôi đại gia súc công nghiệp")
    
    print("Building Slide 4 Bài toán (Index 3)...")
    build_slide_4(prs.slides[3])
    
    print("Building Phần II Divider (Index 4)...")
    add_section_divider(prs.slides[4], "II", "PHẦN II",
                        "KIẾN TRÚC HỆ THỐNG QUẢN LÝ VÀ ĐIỀU KHIỂN TÍCH HỢP 5 LỚP",
                        "Mô hình phân tầng tích hợp Đám mây – Biên – Thiết bị hiện trường chuẩn công nghiệp")
    
    print("Building Slide 6 Kiến trúc 5 lớp (Index 5)...")
    build_slide_6(prs.slides[5])
    
    print("Building Video 1 (Index 6, Old Slide 7)...")
    build_slide_17(prs.slides[6])
    
    print("Building Video 2 (Index 7, Old Slide 8)...")
    build_slide_18(prs.slides[7])
    
    print("Building Slide 7 Điện toán biên (Index 8)...")
    build_slide_7(prs.slides[8])
    
    print("Building Phần III Divider (Index 9)...")
    add_section_divider(prs.slides[9], "III", "PHẦN III",
                        "QUY TRÌNH VẬN HÀNH KHÉP KÍN (CLOSED-LOOP O&M)",
                        "Chu trình 6 bước tự động hóa toàn diện từ thu thập tín hiệu đến kiểm chứng phục hồi")
    
    print("Building Slide 9 Quy trình 6 bước (Index 10)...")
    build_slide_9(prs.slides[10])
    
    print("Building Phần IV Divider (Index 11)...")
    add_section_divider(prs.slides[11], "IV", "PHẦN IV",
                        "CÔNG NGHỆ THỊ GIÁC MÁY TÍNH & PHÂN TÍCH TƯ THẾ",
                        "Khung xương AI 17 điểm, trích xuất đặc trưng động học và định lượng thang đo quốc tế")
    
    print("Building Slide 11 Phân tích tư thế (Index 12)...")
    build_slide_11(prs.slides[12])
    
    print("Building Slide 12 Tập dữ liệu (Index 13)...")
    build_slide_12(prs.slides[13])
    
    print("Building Phần V Divider (Index 14)...")
    add_section_divider(prs.slides[14], "V", "PHẦN V",
                        "KẾT QUẢ THỰC NGHIỆM & ĐỘ CHÍNH XÁC MÔ HÌNH",
                        "Đánh giá định lượng qua ma trận nhầm lẫn và các đường cong hiệu năng chuẩn quốc tế")
    
    print("Building Slide 14 Ma trận nhầm lẫn (Index 15)...")
    build_slide_14(prs.slides[15])
    
    print("Building Slide 15 Đường cong hiệu năng (Index 16)...")
    build_slide_15(prs.slides[16])
    
    print("Building Phần VI Divider (Index 17)...")
    add_section_divider(prs.slides[17], "VI", "PHẦN VI",
                        "DEMO THỰC TẾ & HIỆU QUẢ KINH TẾ DỰ ÁN",
                        "Trực quan hóa video vận hành hiện trường, phân tích bài toán hoàn vốn và lộ trình triển khai")
    
    print("Building Slide 19 Hiệu quả kinh tế (Index 18)...")
    build_slide_19(prs.slides[18])
    
    print("Building Slide 20 Tổng kết & Liên hệ (Index 19)...")
    build_slide_20(prs.slides[19])
    
    # Reorder sldIdLst
    # Desired order of slide indices:
    # 0, 1, 2, 3, 4, 5, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 6, 7, 18, 19
    desired_indices = [0, 1, 2, 3, 4, 5, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 6, 7, 18, 19]
    print(f"Reordering slides to logical order...")
    sldIdLst = prs.slides._sldIdLst
    elements = list(sldIdLst)
    
    # Clear and re-append in desired order
    for elem in elements:
        sldIdLst.remove(elem)
        
    for idx in desired_indices:
        sldIdLst.append(elements[idx])
        
    print(f"Saving presentation to {out_file}...")
    prs.save(out_file)
    print("Done! File saved successfully.")

if __name__ == '__main__':
    run()
