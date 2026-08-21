# Train Pose v8.7.2 — YOLO26X — fresh hard-case run

Bản này dùng `yolo26x-pose.pt` và tạo run mới hoàn toàn, không `resume` optimizer
của v8.5/v8.6/v8.7. “Từ đầu” ở đây là bắt đầu một thí nghiệm mới từ trọng số
pretrained chuẩn của kiến trúc X; không dùng trọng số đã train của các bản cũ.

## 1. Chuẩn bị dữ liệu

Script dùng v8.5.2 làm nền sạch và thêm các tập hard-case nhỏ nếu thư mục tồn tại.
Master dataset v8.6 (đã hợp nhất depth/seg/copy-paste) có thể thêm thủ công bằng
`--extra` nếu cần mở rộng:

```powershell
.\.venv\Scripts\python.exe scripts\prepare_stage3_v8_7_2_pose.py

# Tùy chọn mở rộng sau khi bản nền đã chạy ổn
.\.venv\Scripts\python.exe scripts\prepare_stage3_v8_7_2_pose.py --force `
  --extra data/active/stage3_v8_6_master_dataset data/active/v8_6_hard_cases_review
```

Kết quả nằm ở `data/active/stage3_v8_7_2_pose`. Script tự:

- làm sạch về đúng `5 + 16 x 3 = 53` cột, bỏ comment trong label;
- giữ `val/test` nguyên bản, không thêm ảnh tổng hợp vào benchmark;
- giữ ảnh ở độ phân giải gốc và oversample ảnh high-resolution khoảng 18%;
- giữ hard pose, ảnh đen/trắng tương phản mạnh và đàn đông/đứng thành hàng;
- tạo rào/cột che trong train; keypoint bị che chuyển từ `v=2` sang `v=1`;
- ghi `manifest.csv` và `build_stats.json` để kiểm tra tỷ lệ từng nhóm.

Nếu cần dựng lại, chỉ dùng `--force` khi chắc chắn thư mục đích là bản sinh ra:

```powershell
.\.venv\Scripts\python.exe scripts\prepare_stage3_v8_7_2_pose.py --force
```

Kiểm tra label trước khi train:

```powershell
.\.venv\Scripts\python.exe scripts\validate_yolo_dataset.py `
  --data-root data/active/stage3_v8_7_2_pose `
  --pose-kpts 16
```

Chỉ tiếp tục khi hiện `Dataset validation passed.`. Nên xem overlay ít nhất 200
ảnh train, toàn bộ hard-test, và kiểm tra rào/cột có làm `v=1` đúng vị trí.

## 2. Smoke test

```powershell
.\.venv\Scripts\python.exe scripts\train_stage3_v8_7_2_pose.py `
  --smoke --batch 1 --workers 0
```

## 3. Train chính bằng bản X

```powershell
.\.venv\Scripts\python.exe scripts\train_stage3_v8_7_2_pose.py `
  --device 0 --batch 2 --workers 2 --epochs 100 --highres-epochs 30
```

Có hai pha:

1. `100 epoch`, `imgsz=1024`, `multi_scale=True`, mosaic nhẹ `0.20`, mixup tắt.
   Pha này học đủ ảnh độ phân giải khác nhau và các cảnh che/chồng lấn.
2. `30 epoch`, `imgsz=1280`, mosaic/multi-scale tắt, batch tự giảm một nửa.
   Pha này ưu tiên bò xa, chân nhỏ và keypoint trong ảnh high-resolution.

Checkpoint cuối:

```text
runs/pose/train-stage3-v8.7.2-yolo26x-pose-fresh-highres/weights/best.pt
```

Không dùng `resume=` để chuyển giữa hai pha; script nạp `best.pt` bằng optimizer
mới. Nếu hết VRAM, dùng `--batch 1`; không giảm `imgsz` của pha high-res trước khi
thử giảm batch.

## 4. Tiêu chí đánh giá

Đánh giá cùng một hard-test cố định, tách riêng recall cho: rào/cột che chân,
bò đen-trắng, tư thế khó, đàn đứng thành hàng, và bò nhỏ/xa. Không chọn model chỉ
bằng mAP chung; cần kiểm tra lỗi kéo keypoint sang con kế bên và false positive
trên ảnh chuồng không có bò.

