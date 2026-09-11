# Lệnh Huấn Luyện Pose v8.3 (Tăng độ phân giải, Dữ liệu v8.2)

Dữ liệu huấn luyện sử dụng lại toàn bộ của **v8.2** (`data/active/stage3_v8_2_pose/data.yaml`).
Tăng độ phân giải từ `640` (ở v8.2) lên `1024` hoặc `1280` để nhận diện chi tiết hơn các khớp chân/đầu bò ở xa.

---

### 1. Lệnh Train v8.3 - Độ phân giải 1024x1024 (Khuyên dùng cho GPU 16GB - RTX 5060 Ti)

#### Chạy qua Python script (`src/pose/train_pose.py`):
```powershell
.\.venv\Scripts\python.exe src/pose/train_pose.py --data data/active/stage3_v8_2_pose/data.yaml --model yolo26l-pose.pt --imgsz 1024 --batch 12 --epochs 150 --device 0 --workers 6 --cache disk --degrees 20.0 --pose-gain 15.0 --name train-stage3-v8.3-yolo26l-pose-imgsz1024
```

#### Hoặc chạy trực tiếp CLI Ultralytics YOLO:
```powershell
.\.venv\Scripts\yolo.exe pose train data=data/active/stage3_v8_2_pose/data.yaml model=yolo26l-pose.pt imgsz=1024 batch=12 epochs=150 device=0 workers=6 cache=disk degrees=20.0 pose=15.0 project=runs/pose name=train-stage3-v8.3-yolo26l-pose-imgsz1024
```

---

### 2. Lệnh Train v8.3 - Độ phân giải siêu cao 1280x1280

*(Lưu ý giảm batch xuống 8 để tối ưu bộ nhớ GPU VRAM)*

#### Chạy qua Python script (`src/pose/train_pose.py`):
```powershell
python src/pose/train_pose.py --data data/active/stage3_v8_2_pose/data.yaml --model yolo26l-pose.pt --imgsz 1280 --batch 8 --epochs 150 --device 0 --workers 6 --cache disk --degrees 20.0 --pose-gain 15.0 --name train-stage3-v8.3-yolo26l-pose-imgsz1280
```

---

### 3. 🚀 Lệnh Train Tiếp Nối Bản v8.3.2 (Nạp trọng số Epoch 75 từ v8.3 + Train bộ dữ liệu mới 5,867 ảnh)

*(Kế thừa 100% tri thức từ Epoch 75 của v8.3 (`last.pt`), huấn luyện tiếp 75 Epochs còn lại trên bộ dữ liệu mở rộng 5,867 ảnh `stage3_v8_3_2_pose` ở độ phân giải 1024px)*

#### Chạy qua Python script (`src/pose/train_pose.py`):
```powershell
.\.venv\Scripts\python.exe src/pose/train_pose.py --data data/active/stage3_v8_3_2_pose/data.yaml --model runs/pose/runs/pose/train-stage3-v8.3-yolo26l-pose-imgsz1024/weights/last.pt --imgsz 1024 --batch 8 --epochs 75 --device 0 --workers 6 --cache false --degrees 20.0 --pose-gain 15.0 --name train-stage3-v8.3.2-yolo26l-pose-imgsz1024
```

#### Hoặc chạy trực tiếp CLI Ultralytics YOLO:
```powershell
.\.venv\Scripts\yolo.exe pose train data=data/active/stage3_v8_3_2_pose/data.yaml model=runs/pose/runs/pose/train-stage3-v8.3-yolo26l-pose-imgsz1024/weights/last.pt imgsz=1024 batch=8 epochs=75 device=0 workers=6 cache=False degrees=20.0 pose=15.0 project=runs/pose name=train-stage3-v8.3.2-yolo26l-pose-imgsz1024
```

---

### 4. 🚀 Lệnh Train Bản v8.4 - YOLO26-Large Pose (1024x1024)

#### Option A: Train Mới 150 Epoch từ Trọng số gốc `yolo26l-pose.pt` (Khuyên dùng)
*(Chạy chuẩn 150 Epochs full từ đầu ở độ phân giải 1024px với `--workers 6` và `--cache false` tối ưu GPU RTX 5060 Ti 16GB)*

```powershell
.\.venv\Scripts\python.exe src/pose/train_pose.py --data data/active/stage3_v8_4_pose/data.yaml --model yolo26l-pose.pt --imgsz 1024 --batch 8 --epochs 150 --device 0 --workers 6 --cache false --degrees 20.0 --pose-gain 15.0 --name train-stage3-v8.4-yolo26l-pose-imgsz1024
```

#### Option B: Train v8.4 kế thừa từ trọng số xuất sắc nhất của v8.3 (`best.pt`)
*(Fine-tune 150 Epochs kế thừa tri thức từ v8.3 `best.pt`)*

```powershell
.\.venv\Scripts\python.exe src/pose/train_pose.py --data data/active/stage3_v8_4_pose/data.yaml --model runs/pose/runs/pose/train-stage3-v8.3-yolo26l-pose-imgsz1024/weights/best.pt --imgsz 1024 --batch 8 --epochs 150 --device 0 --workers 6 --cache false --degrees 20.0 --pose-gain 15.0 --name train-stage3-v8.4-yolo26l-pose-imgsz1024
```

#### Option C: Chạy qua CLI Ultralytics YOLO trực tiếp
```powershell
.\.venv\Scripts\yolo.exe pose train data=data/active/stage3_v8_4_pose/data.yaml model=yolo26l-pose.pt imgsz=1024 batch=8 epochs=150 device=0 workers=6 cache=False degrees=20.0 pose=15.0 project=runs/pose name=train-stage3-v8.4-yolo26l-pose-imgsz1024
```

---

### 📌 Ghi chú thông số cấu hình v8.4:
- **`model`**: `yolo26l-pose.pt` (Mô hình YOLO26-Large Pose 28.4M tham số).
- **`data`**: `data/active/stage3_v8_4_pose/data.yaml` (Bộ dữ liệu 5,867 ảnh gán nhãn 16 keypoints).
- **`imgsz`**: `1024` (Độ phân giải cao siêu nét).
- **`batch`**: `8` (Tối ưu sử dụng ~12.5 GB / 16 GB VRAM GPU, tránh tràn RAM).
- **`workers`**: `6` (Chạy đa tiến trình mượt mà trên Windows, không gây tràn paging RAM).
- **`cache`**: `false` (Tắt RAM cache để chống đầy 32GB RAM hệ thống).
- **`pose-gain`**: `15.0` (Trọng số Loss khớp xương cao để ưu tiên chính xác keypoints).

---

### 📂 THỐNG KÊ CHI TIẾT SỐ LƯỢNG ẢNH & THƯ MỤC DÙNG TRAIN V8.4

- **File Cấu Hình Chính:** `data/active/stage3_v8_4_pose/data.yaml`

| Thư mục dữ liệu | Đường dẫn chi tiết trên ổ đĩa | Số lượng File Ảnh | Số lượng File Nhãn `.txt` |
| :--- | :--- | :---: | :---: |
| **Tập Train (`images/train`)** | `D:\cow-monitoring\data\active\stage3_v8_4_pose\images\train` | **4,988 ảnh** | **4,988 nhãn** |
| **Tập Val (`images/val`)** | `D:\cow-monitoring\data\active\stage3_v8_4_pose\images\val` | **586 ảnh** | **586 nhãn** |
| **Tập Test (`images/test`)** | `D:\cow-monitoring\data\active\stage3_v8_4_pose\images\test` | **293 ảnh** | **293 nhãn** |
| **TỔNG BỘ DỮ LIỆU** | `D:\cow-monitoring\data\active\stage3_v8_4_pose` | **5,867 ảnh** | **5,867 nhãn** |

---

# 🏷️ LỆNH HUẤN LUYỆN MODEL PHÁT HIỆN THẺ TAI BÒ v1 (Ear Tag Detection v1)

- **Bộ Dữ Liệu:** `data/active/ear_tag_v1/data.yaml`
- **Số lượng:** **2,675 ảnh** (10,771 bounding box thẻ tai)
- **Kiến trúc khuyên dùng:** `yolo26s.pt` (hoặc `yolo26n.pt` cho live-stream real-time)
- **Độ phân giải khuyên dùng:** `896x896` hoặc `1024x1024` (thẻ tai nhỏ ở khoảng cách xa)

### 1. Chạy nhanh bằng file Batch:
```powershell
.\train_ear_tag_v1.bat
```

### 2. Chạy qua Python script (`scripts/train_ear_tag_v1.py`):
```powershell
.\.venv\Scripts\python.exe scripts/train_ear_tag_v1.py --model yolo26s.pt --batch 8 --workers 4 --imgsz 896 --epochs 100 --name train-ear-tag-v1-yolo26s
```

### 3. Hoặc chạy trực tiếp qua CLI Ultralytics YOLO:
```powershell
.\.venv\Scripts\yolo.exe detect train data=data/active/ear_tag_v1/data.yaml model=yolo26s.pt imgsz=896 batch=8 epochs=100 device=0 workers=4 project=runs/detect name=train-ear-tag-v1-yolo26s
```

### 📊 Bảng Thống Kê Chi Tiết Bộ Dữ Liệu `ear_tag_v1`:

| Phân tập (Split) | Đường dẫn trên ổ đĩa | Tổng ảnh | Ảnh có thẻ tai | Ảnh âm bản (Background) | Tổng số thẻ tai (BBox) |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Train (80%)** | `D:\cow-monitoring\data\active\ear_tag_v1\images\train` | **2,140** | 1,961 | 179 | **8,642** |
| **Val (12%)** | `D:\cow-monitoring\data\active\ear_tag_v1\images\val` | **321** | 292 | 29 | **1,273** |
| **Test (8%)** | `D:\cow-monitoring\data\active\ear_tag_v1\images\test` | **214** | 198 | 16 | **856** |
| **TỔNG CỘNG** | `D:\cow-monitoring\data\active\ear_tag_v1` | **2,675** | **2,451** | **224** | **10,771 thẻ tai** |


