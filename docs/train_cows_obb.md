# Train YOLO-OBB cho bò

## Mục tiêu

Bộ OBB là bộ detection riêng, không trộn với `data/active/stage3_expanded` (pose 16 keypoint). Model dự đoán một lớp `cow` và hộp xoay quanh thân bò.

## Môi trường đã kiểm tra

- Python 3.13.14
- Ultralytics 8.4.98
- `yolo26n-obb.pt` đã tải tại thư mục gốc dự án

Kiểm tra nhanh:

```powershell
python -c "from ultralytics import YOLO; print(YOLO('yolo26n-obb.pt').task)"
```

Kết quả đúng phải là `obb`.

## Cấu trúc dataset YOLO-OBB

```text
data/active/cows2021_obb/
  images/train/*.jpg
  images/val/*.jpg
  labels/train/*.txt
  labels/val/*.txt
  data.yaml
```

Mỗi dòng nhãn YOLO-OBB có dạng:

```text
class_id x1 y1 x2 y2 x3 y3 x4 y4
```

Tám tọa độ góc phải được chuẩn hóa về khoảng `[0, 1]`. Cows2021 gốc cung cấp OBB thủ công ở dạng tâm/rộng/cao/góc, nên cần chuyển đổi trước khi train; không được tự dự đoán hoặc tự gắn nhãn.

## Train

```powershell
yolo obb train `
  model=yolo26n-obb.pt `
  data=data/active/cows2021_obb/data.yaml `
  epochs=100 `
  imgsz=640 `
  batch=8 `
  device=0 `
  project=runs/obb `
  name=cows2021_yolo26n_obb
```

Nếu chỉ kiểm tra nhãn trên CPU:

```powershell
yolo obb val model=runs/obb/cows2021_yolo26n_obb/weights/best.pt data=data/active/cows2021_obb/data.yaml device=cpu
```

## Lưu ý

- Đây là model OBB detection, không dự đoán 16 keypoint.
- YOLOv7 detection hiện tại không đọc trực tiếp nhãn OBB; dùng Ultralytics YOLO26 model `yolo26n-obb.pt`.
- Kiểm tra trùng ảnh và kiểm tra nhãn trước khi nhập dataset.

