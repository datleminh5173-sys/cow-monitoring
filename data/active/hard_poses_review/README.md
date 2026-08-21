# BỘ DỮ LIỆU CÁC TƯ THẾ BÒ KHÓ (DÙNG ĐỂ TỰ CHẤM ĐIỂM KEYPOINT)

## 📌 Tổng quan:
Bộ dữ liệu này được tự động lọc ra từ **5,115** ảnh pose bò nhằm tách riêng các trường hợp tư thế khó giải quyết trong bài toán nhận diện điểm khớp (Keypoint Estimation / Pose Monitoring):

- **📁 `images/bo_dung_doc`** (563 ảnh): Bò đứng theo chiều dọc camera (góc nhìn chính diện / từ sau lưng), tỷ lệ pixel khung $W/H \le 0.80$.
- **📁 `images/bo_nam`** (653 ảnh): Bò đang nằm nghỉ (tỷ lệ $W/H \ge 1.60$ hoặc móng/khớp chân bị gấp ẩn dưới bụng).
- **📁 `images/tu_the_phuc_tap_occluded`** (636 ảnh): Bò bị che khuất nhiều (<=10 keypoints nhìn thấy), góc quay nghiêng dị thường, các khớp chân đè lên nhau.

---

## 🔍 Thư mục kiểm tra thị giác nhanh (Visual Review):
Vào thư mục **`visual_review/`** để xem ảnh đã vẽ sẵn:
- **Khung màu vàng/cam/tím**: Bounding box phân loại.
- **Điểm Xanh Lá**: Keypoint hiển thị rõ ($v=2$).
- **Điểm Vàng**: Keypoint bị che khuất nhẹ ($v=1$).
- **Điểm Đỏ**: Keypoint bị vắng mặt / không gán ($v=0$).
- **Đường nối màu vàng**: Bộ khung xương (Skeleton) 16 điểm khớp.

---

## 📊 File danh sách chi tiết:
Vào file **`manifest.csv`** để tra cứu từng ảnh, tỷ lệ khung hình Pixel Aspect Ratio, lý do được chọn và số lượng keypoints hiển thị.

---

## 🛠️ Hướng dẫn tự gán lại / chấm điểm Keypoint:
1. Mở công cụ gán nhãn tùy chọn (**CVAT**, **Label Studio**, **Roboflow**, hoặc **YOLO Annotator**).
2. Trỏ đường dẫn dữ liệu tới `images/` và `labels/` tương ứng.
3. Chỉnh sửa / gán lại chuẩn xác 16 keypoints theo thứ tự schema:
   `0: head_top`, `1: neck`, `2: spine`, `3: right_front_root`, `4: right_front_knee`, `5: right_front_hoof`,
   `6: left_front_root`, `7: left_front_knee`, `8: left_front_hoof`, `9: coccyx`, `10: right_hind_root`,
   `11: right_hind_knee`, `12: right_hind_hoof`, `13: left_hind_root`, `14: left_hind_knee`, `15: left_hind_hoof`.

