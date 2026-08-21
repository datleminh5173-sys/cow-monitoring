# Train Pose v8.4 - YOLO26L - 1024x1024

Tài liệu này hướng dẫn train model pose v8.4 với `yolo26l-pose`, ảnh đầu vào
1024x1024 và 16 keypoint.

## 1. Điều kiện bắt buộc trước khi train

Dataset phải dùng đúng chuẩn YOLO pose 16 keypoint:

```text
5 + (16 x 3) = 53 giá trị trên mỗi dòng label
```

Mỗi file label không được có dòng thiếu cột, thừa cột hoặc khác số keypoint.
Các nguồn 17, 18 hoặc 20 keypoint phải được remap về 16 keypoint trước khi
đưa vào dataset. Không được chỉ đổi `kpt_shape` trong `data.yaml`.

Dataset sạch hiện có để train v8.4 là `data/active/stage3_v7_pose`:

- Tổng cộng: **5.057 ảnh unique**.
- Train: **4.046 ảnh**.
- Validation: **1.011 ảnh**.
- Schema: **16 keypoint**.
- Manifest đã SHA-256 deduplicate.

Không dùng trực tiếp dataset v8.2 (`data/active/stage3_v8_2_pose`) cho run chính
v8.4 nếu chưa sửa label; cache của nó ghi nhận 1.258 label train và 163 label
validation bị loại.

## 2. Kiểm tra dataset

Kiểm tra dataset sạch `data/active/stage3_v7_pose`:

```powershell
.\.venv\Scripts\python.exe scripts/validate_yolo_dataset.py `
  --data-root data/active/stage3_v7_pose `
  --pose-kpts 16
```

Chỉ bắt đầu train khi kết quả cuối cùng là:

```text
Dataset validation passed.
```

Nếu validator báo lỗi số cột, phải sửa/remap label. Không nên xóa các dòng lỗi
để chạy tiếp vì như vậy sẽ làm mất keypoint của đối tượng.

## 3. Lệnh train v8.4 khuyến nghị

Chạy từ thư mục gốc `D:\cow-monitoring`:

```powershell
.\.venv\Scripts\python.exe src/pose/train_pose.py `
  --data data/active/stage3_v7_pose/data.yaml `
  --model yolo26l-pose.pt `
  --imgsz 1024 `
  --batch 8 `
  --epochs 150 `
  --device 0 `
  --workers 2 `
  --cache disk `
  --degrees 20.0 `
  --pose-gain 15.0 `
  --name train-stage3-v8.4-yolo26l-pose-imgsz1024
```

Thông số này phù hợp GPU 16GB:

- `batch=8`: giữ mức an toàn khi dùng YOLO26L ở 1024.
- `workers=2`: nhanh hơn `workers=0` nhưng ít rủi ro MemoryError hơn `workers=8`.
- `cache=disk`: tránh chiếm nhiều RAM và vẫn giữ tốc độ đọc ổn định.
- `epochs=150`: tổng số epoch của run chính.

Nếu chạy ổn định và GPU còn dư, có thể thử `--workers 4`. Không tăng batch lên
12 nếu VRAM vẫn gần 16GB.

## 4. Resume khi bị dừng

Nếu checkpoint cùng phiên bản model và optimizer tương thích, dùng:

```powershell
.\.venv\Scripts\yolo.exe pose train `
  resume="D:/cow-monitoring/runs/pose/train-stage3-v8.4-yolo26l-pose-imgsz1024/weights/last.pt" `
  workers=2 cache=disk
```

Log đúng phải có dạng:

```text
Resuming training ... from epoch N to 150 total epochs
```

## 5. Nếu resume báo lỗi optimizer

Nếu xuất hiện:

```text
ValueError: loaded state dict has a different number of parameter groups
```

Không dùng `--resume` nữa. Nạp trọng số `last.pt` và tạo run tiếp theo với
optimizer mới:

```powershell
.\.venv\Scripts\python.exe src/pose/train_pose.py `
  --data data/active/stage3_v7_pose/data.yaml `
  --model runs/pose/train-stage3-v8.4-yolo26l-pose-imgsz1024/weights/last.pt `
  --imgsz 1024 `
  --batch 8 `
  --epochs 75 `
  --device 0 `
  --workers 2 `
  --cache disk `
  --degrees 20.0 `
  --pose-gain 15.0 `
  --name train-stage3-v8.4-v2
```

Run này sẽ hiển thị `Epoch 1/75`, nhưng model đã bắt đầu từ trọng số của
checkpoint trước đó. Optimizer và bộ đếm epoch được khởi tạo lại.

## 6. Kiểm tra sau khi train

Các file cần kiểm tra:

```text
runs/pose/train-stage3-v8.4-yolo26l-pose-imgsz1024/weights/best.pt
runs/pose/train-stage3-v8.4-yolo26l-pose-imgsz1024/weights/last.pt
runs/pose/train-stage3-v8.4-yolo26l-pose-imgsz1024/results.csv
```

Trong log train chính thức không được xuất hiện hàng loạt dòng:

```text
ignoring corrupt image/label
```

Nếu các cảnh báo này xuất hiện, dừng việc đánh giá model và quay lại sửa
dataset trước.

