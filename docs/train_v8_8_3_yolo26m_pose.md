# 🐮 TÀI LIỆU HUẤN LUYỆN STAGE 3 POSE v8.8.3 — YOLO26m-Pose

> **Kiến trúc:** `YOLO26m-Pose` (Medium ~24.8M parameters, ~49 MB)  
> **Trọng số khởi tạo:** Kế thừa trực tiếp từ `models/pose/yolo26m-pose-v8.8.2-master.pt`  
> **Mục tiêu:** Tích hợp toàn bộ tập dữ liệu mới chấm từ Web Annotator (550 ảnh gán nhãn thực tế + 393 ảnh Barn Augmentations, tổng cộng 24,203 ảnh sạch 100% không rò rỉ), nâng cao độ chính xác nhận diện tư thế ngoài đồng cỏ và trong chuồng rào che khuất.

---

## 1. Điểm Mới Trong Bản v8.8.3

### 1.1. Dữ liệu mới từ Web Annotator
1. **X-Gain Pasture Livestock:** Bổ sung **419 ảnh mới** chụp bò ngoài đồng cỏ với nhiều góc camera và tư thế đa dạng.
2. **Stage 1 v7 Human Reviewed:** Bổ sung **80 ảnh mới** đã được kiểm duyệt thủ công (Human Reviewed).
3. **8 Calves (AM/PM Feed):** Bổ sung **51 ảnh bê con** ăn máng.
4. **Barn Augmentations mới:** Sinh tự động **393 ảnh biến thể chuồng trại** (3D Homography Warps, Thanh rào sắt Galvanized Rails với gán nhãn che khuất `v=1`).
5. **Bảo toàn 100% Benchmark:** Giữ nguyên 586 ảnh Validation và 293 ảnh Test độc lập (0% Data Leakage qua MD5 verification).

### 1.2. Thống Kê Dataset v8.8.3 (`data/active/stage3_v8_8_3_pose`)

| Phân đoạn (Split) | Số lượng ảnh | Ghi chú |
| :--- | :---: | :--- |
| `images/train` | **23,324 ảnh** | Đã lọc 0% rò rỉ và 0% trùng lặp nội bộ |
| `images/val` | **586 ảnh** | Tập Validation độc lập chuẩn |
| `images/test` | **293 ảnh** | Tập Test chuẩn benchmark |
| **TỔNG CỘNG** | **24,203 ảnh** | **100% Sạch & Chuẩn 16 Khớp Giải Phẫu** |

---

## 2. Chiến Lược Huấn Luyện Progressive 3 Giai Đoạn

Mô hình kế thừa từ `yolo26m-pose-v8.8.2-master.pt` và huấn luyện liên tục:

```mermaid
flowchart TD
    A["yolo26m-pose-v8.8.2-master.pt<br/>(v8.8.2 Master Weights)"] --> B["Stage 1: 640px<br/>30 Epochs | Batch 10<br/>lr0 = 0.002 (AdamW)<br/>Hấp thụ phân phối dáng bò đồng cỏ mới"]
    B --> C["Stage 2: 896px<br/>30 Epochs | Batch 8<br/>lr0 = 0.001 (AdamW)<br/>Xử lý rào chắn, máng ăn & che khuất"]
    C --> D["Stage 3: 1024px<br/>25 Epochs | Batch 6<br/>lr0 = 0.0005 (AdamW)<br/>Tinh chỉnh siêu nét 16 khớp & móng chân"]
    D --> E["Master Checkpoint v8.8.3<br/>models/pose/yolo26m-pose-v8.8.3-master.pt"]
```

---

## 3. Lệnh Chạy Huấn Luyện

### 3.1. Huấn luyện toàn phần (Full Progressive Training)
```powershell
python scripts/train_stage3_v8_8_3_yolo26m_pose.py
```

### 3.2. Chạy thử nghiệm nhanh (Smoke Test - 1 Epoch mỗi Stage)
```powershell
python scripts/train_stage3_v8_8_3_yolo26m_pose.py --smoke
```

---

## 4. Đường Dẫn File Trọng Số Sau Khi Huấn Luyện

- **Model xuất xưởng chính:** `models/pose/yolo26m-pose-v8.8.3-master.pt`
- **Thư mục run chi tiết:** `runs/pose/train-stage3-v8.8.3-yolo26m-pose-master/weights/best.pt`
- **Checkpoints từng giai đoạn:**
  - Stage 1 (640px): `models/pose/yolo26m-pose-v8.8.3-s1-640.pt`
  - Stage 2 (896px): `models/pose/yolo26m-pose-v8.8.3-s2-896.pt`
  - Stage 3 (1024px): `models/pose/yolo26m-pose-v8.8.3-s3-1024.pt`
