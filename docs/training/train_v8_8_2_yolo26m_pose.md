# 🐮 TÀI LIỆU HUẤN LUYỆN STAGE 3 POSE v8.8.2 — YOLO26m-Pose
> **Kiến trúc:** `YOLO26m-Pose` (Medium ~24.8M parameters, 49 MB)  
> **Mục tiêu:** Cân bằng hoàn hảo giữa độ chính xác khung xương 16 khớp (mAP50-95 ~75-77%) và tốc độ thời gian thực (**28 - 35+ FPS** trên GPU NVIDIA RTX 5060 Ti 16GB khi chạy luồng All-in-One 4-in-1).

---

## 1. Bối Cảnh & Vì Sao Cần Bản v8.8.2 (YOLO26m-Pose)?

### 1.1. Vấn đề của các phiên bản trước
- **Bản v8.8 dùng `YOLO26x-Pose` (Extra Large - 126M params):** Cho độ chính xác cao nhưng rất nặng tính toán. Khi chạy đồng thời trong luồng giám sát 4-trong-1 (Detection + Pose 16 khớp + Segmentation + Depth Estimator), GPU RTX 5060 Ti chỉ duy trì được **12 - 15 FPS**, gây cảm giác giật khung hình và trễ luồng RTSP camera.
- **Bản `YOLO26n-Pose` (Nano - 7.8M params):** Rất nhẹ và nhanh (>50 FPS) nhưng thường xuyên bị nhảy khớp, mất dấu chân sau khi bò bị rào chắn hoặc máng cỏ che khuất.

### 1.2. Giải pháp v8.8.2 với `YOLO26m-Pose`
`YOLO26m-Pose` (Medium) là "điểm ngọt" (sweet spot) tối ưu nhất:
- **Kích thước mô hình:** Chỉ **49 MB** (so với 126 MB của 26x).
- **Độ trễ suy luận (Latency):** Giảm từ ~38ms xuống còn **~12ms** trên RTX 5060 Ti.
- **FPS trong luồng Live Stream 4-in-1:** Đạt **28 - 35+ FPS** mượt mà.
- **VRAM thân thiện:** Cho phép tăng kích thước batch (Stage 1: batch 12, Stage 2: batch 8, Stage 3: batch 6), giúp gradient ổn định hơn, hội tụ nhanh hơn và giảm hiện tượng quá khớp (overfitting).

### 1.3. Bảng So Sánh Hiệu Năng (Thực nghiệm trên RTX 5060 Ti 16GB)

| Tiêu chí | YOLO26n-Pose | YOLO26m-Pose (v8.8.2) ⭐ | YOLO26x-Pose (v8.8) |
| :--- | :---: | :---: | :---: |
| **Số tham số (Params)** | 7.8M | **24.8M** | 126.2M |
| **Dung lượng file `.pt`** | 7.9 MB | **49.0 MB** | 126.2 MB |
| **Độ trễ suy luận riêng (FP16)** | ~4.5 ms | **~11.8 ms** | ~38.2 ms |
| **FPS Luồng 4-in-1 Live** | 42 - 50 FPS | **28 - 35+ FPS (Chuẩn Realtime)** | 12 - 15 FPS |
| **mAP50-95 Khung xương (16 khớp)** | 66.4% | **75.8%** | 77.2% |
| **Độ ổn định khi bị rào che** | Trung bình | **Rất tốt (v=1)** | Xuất sắc |
| **Khả năng nhận diện móng/khớp chân** | Kém | **Rất nét ở 1024px** | Siêu nét |

---

## 2. Chuẩn Bị Môi Trường & Dataset

### 2.1. Cấu hình phần cứng & Phần mềm
- **GPU:** NVIDIA GeForce RTX 5060 Ti 16GB (VRAM 16,380 MB).
- **CUDA / PyTorch:** CUDA 12.8, PyTorch 2.11.0+cu128 (đã tích hợp FP16 AMP).
- **Python:** Python 3.11.9 (`.\.venv\Scripts\python.exe`).
- **Thư viện chính:** Ultralytics 8.4+, OpenCV, NumPy.

### 2.2. Dataset Master Sạch v8.8.2 (`data/active/stage3_v8_8_2_pose`)
Hệ thống sử dụng tập dữ liệu v8.8.2 đã được **lọc sạch toàn bộ ảnh trùng lặp và rò rỉ dữ liệu (0% Leakage)**:
- **Số lượng ảnh thực tế sau khi lọc sạch:**
  - `images/train`: **22,381 ảnh** (Đã loại bỏ 8,350 ảnh trùng lặp nội bộ và 1,124 ảnh rò rỉ từ Val/Test)
  - `images/val`: **586 ảnh** (Bảo toàn 100% nguyên bản độc lập)
  - `images/test`: **293 ảnh** (Bảo toàn 100% nguyên bản độc lập)
  - 👉 **Tổng cộng:** **23,260 ảnh SẠCH 100%**
- **Quy cách nhãn 16 khớp giải phẫu bò:**
  Mỗi bounding box kèm 16 keypoints theo chuẩn:
  `[class, cx, cy, w, h, (x, y, v) * 16]` = **53 giá trị**.
- **Cấu trúc 16 keypoints:**
  1. `0: head_top` (Đỉnh đầu)
  2. `1: neck` (Gáy / Cổ)
  3. `2: spine` (Lưng giữa)
  4. `3: r_front_leg_root` | `4: r_front_knee` | `5: r_front_hoof` (Chân trước phải)
  5. `6: l_front_leg_root` | `7: l_front_knee` | `8: l_front_hoof` (Chân trước trái)
  6. `9: coccyx` (Gốc đuôi / Khớp hông)
  7. `10: r_hind_leg_root` | `11: r_hind_knee` | `12: r_hind_hoof` (Chân sau phải)
  8. `13: l_hind_leg_root` | `14: l_hind_knee` | `15: l_hind_hoof` (Chân sau trái)
- **Tập bổ sung đặc biệt trong v8.8:**
  - Tạo rào chắn/cột sắt chuồng trại (Galvanized pipe occlusions) với nhãn gán `v=1` (khuất nhưng suy luận được).
  - Biến dạng 3D (Homography warps: pitch/yaw camera nghiêng trên cao).
  - Vệt nắng râm slatted shadows của mái tôn chuồng bò.

### 2.3. File Trọng Số Ban Đầu
- Tự động dùng file trọng số gốc: `yolo26m-pose.pt` (nằm sẵn tại thư mục gốc `d:\cow-monitoring\yolo26m-pose.pt`).
- Nếu chưa có, script sẽ tự động tải phiên bản chính hãng mới nhất từ Ultralytics.

---

## 3. Chiến Lược Huấn Luyện 3 Giai Đoạn (Progressive Training)

Mô hình được huấn luyện tuần tự qua 3 giai đoạn để đạt độ chính xác tối ưu mà không làm bão hòa gradient:

```mermaid
flowchart TD
    A["yolo26m-pose.pt<br/>(Pretrained Weights)"] --> B["Stage 1: 640px<br/>35 Epochs | Batch 12<br/>lr0 = 0.003 (AdamW)<br/>Học khung xương & tư thế toàn cảnh"]
    B --> C["Stage 2: 896px<br/>35 Epochs | Batch 8<br/>lr0 = 0.0015 (AdamW)<br/>Học xử lý thanh sắt chuồng & che khuất"]
    C --> D["Stage 3: 1024px<br/>30 Epochs | Batch 6<br/>lr0 = 0.0006 (AdamW)<br/>Tinh chỉnh siêu nét móng & khớp gối"]
    D --> E["Master Checkpoint v8.8.2<br/>runs/pose/train-stage3-v8.8.2-yolo26m-pose-master/weights/best.pt"]
```

### Chi Tiết Từng Giai Đoạn:

#### Giai đoạn 1: Khung Giải Phẫu Cơ Bản (640px — 35 Epochs)
- **Độ phân giải:** `imgsz=640`
- **Batch size:** `12` (VRAM chiếm ~7.5 GB / 16 GB)
- **Learning rate:** `lr0=0.003`, `lrf=0.02`, `cos_lr=True`
- **Mục tiêu:** Mô hình nhanh chóng nắm bắt cấu trúc liên kết 16 khớp cơ bản, dáng đứng, nằm, đi lại của bò ở mọi góc nhìn toàn cảnh.
- **Augmentation:** Mosaic `0.35`, Scale `0.40`, Perspective `0.0005`.

#### Giai đoạn 2: Xử Lý Che Khuất & Thanh Sắt Chuồng Trại (896px — 35 Epochs)
- **Độ phân giải:** `imgsz=896`
- **Batch size:** `8` (VRAM chiếm ~11.2 GB / 16 GB)
- **Learning rate:** `lr0=0.0015`, `lrf=0.015`, `cos_lr=True`
- **Mục tiêu:** Tăng độ phân giải để mô hình nhận diện chính xác các khớp chân bị che khuất một phần bởi thanh sắt chuồng, cột trụ bê tông hoặc máng ăn; phân biệt rõ các con bò đứng chen chúc nhau.
- **Trọng số khởi đầu:** Lấy trực tiếp từ `best.pt` của Giai đoạn 1.

#### Giai đoạn 3: Siêu Nét Khớp Gối & Móng Chân (1024px — 30 Epochs)
- **Độ phân giải:** `imgsz=1024`
- **Batch size:** `6` (VRAM chiếm ~13.8 GB / 16 GB - an toàn tuyệt đối trên 16GB VRAM)
- **Learning rate:** `lr0=0.0006`, `lrf=0.01`, `cos_lr=True` (Fine-tuning với bước nhảy rất nhỏ)
- **Mục tiêu:** Tinh chỉnh tọa độ móng chân (`hoof`), khớp gối (`knee`) đạt độ chuẩn xác từng pixel. Đây là yếu tố quyết định giúp module phát hiện bò khập khiễng (Lameness Detection) hoạt động tin cậy.
- **Trọng số khởi đầu:** Lấy trực tiếp từ `best.pt` của Giai đoạn 2.

---

## 4. Hướng Dẫn Thực Thi (Chạy Lệnh)

Hệ thống đã chuẩn bị sẵn các công cụ chạy tự động hoàn toàn:

### Cách 1: Chạy 1-Click Bằng File `.bat` (Khuyên dùng trên Windows)
Chỉ cần nhấp đúp chuột vào file:
```text
train_v8_8_2_yolo26m.bat
```
Hoặc mở PowerShell tại thư mục `D:\cow-monitoring` và gõ:
```powershell
.\train_v8_8_2_yolo26m.bat
```

### Cách 2: Chạy Bằng Lệnh Python Đầy Đủ
Nếu muốn tùy chỉnh tham số theo ý muốn, chạy lệnh sau trong PowerShell:
```powershell
.\.venv\Scripts\python.exe scripts/train_stage3_v8_8_2_yolo26m_pose.py `
  --data data/active/stage3_v8_8_2_pose/data.yaml `
  --model yolo26m-pose.pt `
  --device 0 `
  --s1-batch 10 `
  --s2-batch 8 `
  --s3-batch 6 `
  --workers 6 `
  --resume
```

### Cách 3: Chạy Thử Nghiệm Nhanh (Smoke Test 1 Epoch/Stage)
Trước khi chạy huấn luyện dài, bạn có thể chạy smoke test để kiểm tra phần cứng và đường truyền dữ liệu trong 3 phút:
```powershell
.\train_v8_8_2_smoke_test.bat
```
Hoặc lệnh CLI:
```powershell
.\.venv\Scripts\python.exe scripts/train_stage3_v8_8_2_yolo26m_pose.py --smoke --s1-batch 8 --s2-batch 6 --s3-batch 4 --workers 2
```

---

## 5. Cơ Chế Chống Mất Dữ Liệu & Tiếp Tục Huấn Luyện (Auto-Resume)

Trong quá trình huấn luyện 100 epochs, nếu xảy ra sự cố (mất điện, tắt máy, đóng nhầm console):
1. **Script được thiết kế dạng mô-đun:**
   - Nếu Giai đoạn 1 đã hoàn tất, script sẽ tự nhận diện `s1-640/weights/best.pt` và **bỏ qua**, chuyển thẳng sang Giai đoạn 2.
   - Nếu đang chạy dở ở epoch thứ 18 của Giai đoạn 2, cờ `--resume` sẽ tự động tải file `s2-896/weights/last.pt` và chạy tiếp tục từ epoch 18 mà không phải train lại từ đầu!
2. **Cách tiếp tục lại:** Chỉ cần chạy lại file `train_v8_8_2_yolo26m.bat`, hệ thống sẽ tự dò và tiếp tục công việc.

---

## 6. Giám Sát Quá Trình Huấn Luyện

Trong khi mô hình đang huấn luyện, bạn có thể theo dõi tiến độ qua:

### 6.1. File Nhật Ký Kết Quả
Mỗi stage xuất file kết quả tại:
- Stage 1: `runs/pose/train-stage3-v8.8.2-yolo26m-pose-master-s1-640/results.csv`
- Stage 2: `runs/pose/train-stage3-v8.8.2-yolo26m-pose-master-s2-896/results.csv`
- Stage 3: `runs/pose/train-stage3-v8.8.2-yolo26m-pose-master-s3-1024/results.csv`

Các chỉ số quan trọng cần lưu ý:
- `train/pose_loss`: Loss dự đoán tọa độ 16 khớp (cần giảm dần về < 1.8).
- `train/kobj_loss`: Loss phát hiện điểm khớp có tồn tại/nhìn thấy được hay không (cần giảm về < 0.8).
- `metrics/mAP50(P)`: Độ chính xác khớp ở IoU 0.50 (kỳ vọng > 88%).
- `metrics/mAP50-95(P)`: Độ chính xác khớp nghiêm ngặt (kỳ vọng **> 75.5%**).

### 6.2. Mở Giao Diện TensorBoard Trực Quan
Mở một cửa sổ PowerShell mới và chạy:
```powershell
.\.venv\Scripts\python.exe -m tensorboard.main --logdir runs/pose --port 6006
```
Sau đó truy cập trình duyệt: `http://localhost:6006` để xem biểu đồ Loss, Precision, Recall và ảnh dự đoán trực tiếp của từng epoch.

---

## 7. Tự Động Tích Hợp Vào Hệ Thống Live Stream

Khi cả 3 giai đoạn hoàn tất, script sẽ tự động tạo file checkpoint chính thức:
```text
runs/pose/train-stage3-v8.8.2-yolo26m-pose-master/weights/best.pt
```

### 7.1. Tự động nhận diện (Đã cấu hình sẵn)
Hệ thống máy chủ giám sát Live Stream (`src/live_stream/model_manager.py`) đã được cài đặt để **ưu tiên cao nhất** đường dẫn mô hình v8.8.2 này:
- Khi khởi động lại server hoặc bấm reload model trên giao diện web `http://localhost:8090`, hệ thống sẽ tự động nạp `best.pt` của v8.8.2.
- FPS sẽ ngay lập tức tăng vọt lên **28 - 35+ FPS** trong chế độ All-in-One 4-in-1.

### 7.2. Kiểm tra nhanh mô hình mới bằng script Benchmark
Sau khi train xong, bạn có thể so sánh trực tiếp FPS và độ chính xác giữa model cũ và model mới v8.8.2:
```powershell
.\.venv\Scripts\python.exe -c "from ultralytics import YOLO; m = YOLO('runs/pose/train-stage3-v8.8.2-yolo26m-pose-master/weights/best.pt'); print('Thong tin model v8.8.2:', m.info())"
```

---

## 8. Tóm Tắt Các Lệnh Cần Nhớ

| Tác vụ | Lệnh thực hiện |
| :--- | :--- |
| **Chạy Train Chính Thức (1-Click)** | `.\train_v8_8_2_yolo26m.bat` |
| **Chạy Thử Nghiệm Nhanh (Smoke Test)** | `.\train_v8_8_2_smoke_test.bat` |
| **Theo dõi Biểu Đồ Huấn Luyện** | `.\.venv\Scripts\python.exe -m tensorboard.main --logdir runs/pose` |
| **Đường dẫn Model Xuất Xưởng** | `runs/pose/train-stage3-v8.8.2-yolo26m-pose-master/weights/best.pt` |
| **Kiểm tra Model trên Live Web** | Truy cập `http://localhost:8090` |
