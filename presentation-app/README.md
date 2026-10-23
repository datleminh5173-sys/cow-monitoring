# TH True Milk · AI Cow Monitoring — Presentation Deck

Bộ trình bày dự án (web scrollytelling + dashboard) cho khách hàng **TH True Milk**.
Phong cách tối giản: nền gần đen, viền mảnh (hairline), một màu thương hiệu xanh dương
và các điểm nhấn trạng thái (xanh/vàng/đỏ) dùng tiết chế. **Không** dùng nhiều ô bo
tròn nhiều màu.

## Tính năng chính
- **Hero** với video nền + chỉ số đếm động (count-up).
- **Pipeline**: khi **lăn chuột (scroll)** tới từng stage, video/ảnh bên phải tự đổi —
  mô phỏng đúng hiệu ứng "scroll thì video chạy".
- **Dashboard giám sát real-time** cho hàng nghìn chuồng: trạng thái chuồng, cảnh báo ưu
  tiên, đề xuất hành động thức ăn (mô phỏng telemetry).
- **Bảng kết quả ước lượng khối lượng thức ăn** (RGB-D) theo số liệu thật.

## Cấu trúc
```
src/
  data/deck.ts          # Mọi con số / caption / media dùng chung
  lib/useCountUp.ts     # Count-up + helper định dạng
  lib/cn.ts             # Gộp class Tailwind
  components/
    Nav.tsx             # Thanh điều hướng + thanh tiến trình scroll
    Hero.tsx            # Màn hình mở đầu
    Objectives.tsx      # 2 mục tiêu
    Pipeline.tsx        # Các stage scroll-driven
    Feed.tsx            # Thức ăn RGB-D + bảng kết quả
    Deployment.tsx      # Kho mô hình + phần cứng/triển khai
    Dashboard.tsx       # Bảng điều khiển real-time
    Closing.tsx         # Lộ trình + kết
    primitives.tsx      # Reveal + SectionHeading
public/media/           # media1-3.mp4, image32.png (video/ảnh bằng chứng)
```

## Chạy thử
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # build production (tsc + vite)
npm run preview    # xem bản build
```

## Xuất file PowerPoint (.pptx)
File `.pptx` đi kèm được tạo bằng script Python (theme đồng bộ với web deck):
```bash
python scripts/make_pptx.py
```
Kết quả: `reports/executive_project_summary/TH_True_Milk_AI_Cow_Monitoring.pptx`
(video/ảnh được nhúng trực tiếp vào slide).

> Lưu ý: PowerPoint **không** hỗ trợ hiệu ứng "scroll chạy video" và dashboard real-time
> như web. Hai tính năng đó chỉ chạy đúng trên bản web (`npm run dev`); file `.pptx`
> là bản tĩnh để thuyết trình ngoại tuyến.

## Nguồn dữ liệu
Mọi số liệu lấy từ tài liệu dự án: `docs/training/*`, `reports/executive_project_summary/`,
và tham chiếu `docs/references/ai_goke/AI-GOKE.pptx`.
