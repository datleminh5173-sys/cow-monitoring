# 🐮 TÀI LIỆU HUẤN LUYỆN MASTER COW DETECTION v6.4 — YOLO26m

> **Kiến trúc:** `YOLO26m` (Medium Detection Model ~24.8M parameters, ~44 MB)  
> **Trọng số khởi tạo:** Kế thừa từ `models/detect/yolo26m-detect-v6.3.3.pt` (Top 1 SOTA Master)  
> **Tập dữ liệu:** `data/active/detect_v6_4_yolo26m` (**53,076 ảnh** sạch 100%, bổ sung 5,249 ảnh tăng cường chuyên biệt)

---

## 1. Bốn Nâng Cấp Đột Phá Trong Bản v6.4

### 1.1. Chống Che Khuất Cực Hạn 80% — 90% (Trên, Dưới, Trái, Phải)
* **Khuất dưới (Bottom 80%):** Máng ăn bê tông, gờ tường chuồng che lấp 80-88% thân dưới, chỉ để lộ sống lưng và đỉnh đầu.
* **Khuất trên (Top 80%):** Mái che thấp, hệ thống đường ống, quạt thông gió che lấp 80-88% thân trên, chỉ để lộ 4 chân và bụng.
* **Khuất trái / phải (Left/Right 80%):** Trụ cột bê tông, vách ngăn ô chuồng, mép khung hình camera che 80-88% cơ thể theo chiều dọc.
* **Hệ thống rào thanh sắt (Galvanized Rails & Dense Slats):** 4–6 thanh ống sắt mạ kẽm lớn hoặc song sắt nan đứng dày đặc che cắt ngang dọc toàn bộ thân bò.
* **Cơ chế nhãn:** Toàn bộ bounding box của con bò được **bảo toàn nguyên vẹn 100%**, huấn luyện mạng suy đoán vị trí toàn thân chính xác chỉ từ 10–20% dấu vết nhìn thấy.

### 1.2. Khắc Phục Màu Cực Đoan (Bò Quá Đen & Bò Quá Trắng)
* **Bò đen nhánh trong góc tối (Pitch-Black Shadows):** Giảm gamma cực sâu, hạ độ sáng V (0.22–0.42), bổ sung nhiễu hạt sensor ban đêm.
* **Bò trắng cháy sáng (Blinding White Glare):** Tăng sáng cực hạn V (1.45–1.95), hạ bão hòa màu S (0.15–0.40), mô phỏng ánh nắng gắt nhiệt đới rọi trực tiếp hoặc đèn LED công nghiệp chiếu chói lóa.
* **Camera hồng ngoại ban đêm (Night IR Monochrome):** Mô phỏng camera đêm đơn sắc kèm tăng cường tương phản thích ứng CLAHE.
* **Ngược sáng (Backlit Silhouettes):** Nền ngoài trời cháy sáng chói lọi, thân bò trong chuồng tối sẫm như bóng đen (silhouette).

### 1.3. Nhận Diện Mọi Góc Xoay 360° & Đa Dáng 3D
* **Full 360° In-Plane Rotation:** Huấn luyện với tham số `degrees=180.0` (xoay tự do ±180°) kết hợp `flipud=0.5` và `fliplr=0.5`.
* **Góc nhìn từ trần nhà dốc đứng (Steep Overhead 60°–85°):** Thân bò bị nén dẹp theo trục dọc, sống lưng chiếm ưu thế, 4 chân bị thu gọn dưới bụng.
* **Biến dạng xa gần (Pitch/Yaw Foreshortening):** Mô phỏng bò quay mông thẳng vào camera (mông to, đầu nhỏ ở xa) và bò quay đầu trực diện (đầu/sừng to, thân ẩn sau).

### 1.4. Bò Đứng Sát Nhau & Các Dãy Lưng Gần Nhau (Dense Touching Herds)
* **Tăng độ phân giải lên 1024px (`imgsz=1024`):** Cung cấp đủ mật độ pixel để mạng phân tách ranh giới giữa 2 đường sống lưng song song chỉ cách nhau vài cm.
* **Copy-Paste Augmentation (`copy_paste=0.35`) & Mixup (`mixup=0.25`):** Cấy ghép các cá thể bò kề sát nhau, chồng lấn sườn 30–50% để model triệt để không bị gộp nhiều con bò thành một box to.

---

## 2. Thống Kê Tập Dữ Liệu v6.4 (`data/active/detect_v6_4_yolo26m`)

| Phân đoạn (Split) | Số lượng ảnh | Ghi chú |
| :--- | :---: | :--- |
| `images/train` | **46,854 ảnh** | Gồm 41,605 ảnh nền tảng + 5,249 ảnh tăng cường 4 bài toán |
| `images/val` | **3,193 ảnh** | Tập Validation chuẩn benchmark độc lập (0% rò rỉ) |
| `images/test` | **3,029 ảnh** | Tập Test chuẩn benchmark |
| **TỔNG CỘNG** | **53,076 ảnh** | **100% Định dạng chuẩn YOLO Single-class `0: cow`** |

---

## 3. Lệnh Chạy Huấn Luyện (Dành Cho User)

### 3.1. Lệnh Huấn Luyện Chính Thức (Khuyên Dùng)
Chạy trực tiếp trên GPU **RTX 5060 Ti 16GB** (Thời gian dự kiến ~2.5 đến 3.5 giờ cho 45 Epochs):

```powershell
python scripts/train_detect_v6_4_yolo26m.py
```

### 3.2. Chạy Thử Nghiệm Nhanh Trước (Smoke Test - 1 Epoch)
Nếu muốn kiểm tra nhanh luồng chạy, nạp GPU và bộ nhớ VRAM trong 2 phút:

```powershell
python scripts/train_detect_v6_4_yolo26m.py --smoke
```

### 3.3. Tùy Chọn Tùy Biến Thêm (Nếu Cần)
* **Tiếp tục huấn luyện nếu bị gián đoạn:**
  ```powershell
  python scripts/train_detect_v6_4_yolo26m.py --resume
  ```
* **Chỉnh số Epochs hoặc Batch size:**
  ```powershell
  python scripts/train_detect_v6_4_yolo26m.py --epochs 50 --batch 8
  ```

---

## 4. Tự Động Xuất Xưởng & Tích Hợp Vào Live Tool
Sau khi lệnh trên hoàn thành:
1. Trọng số tốt nhất tự động được xuất ra:  
   👉 **`models/detect/yolo26m-detect-v6.4-master.pt`**
2. Live Stream Tool ([`src/live_stream/model_manager.py`](file:///d:/DU_AN_DAT/cow-monitoring/src/live_stream/model_manager.py)) đã được lập trình sẵn để tự động ưu tiên load **v6.4 Master** ngay lập tức và kích hoạt combo:  
   🌟 **`YOLO26 4-in-1 Master v6.4 (Detect v6.4 + Pose v8.8.3 + Seg + Depth)`**.
