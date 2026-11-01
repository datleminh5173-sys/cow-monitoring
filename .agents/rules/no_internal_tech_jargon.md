# Quy Tắc Bảo Mật & Chuẩn Mực Thuật Ngữ Giao Diện Khách Hàng (Client-Facing Terminology Rule)

## 1. Nghiêm Cấm Hiển Thị Tên Công Nghệ & Mô Hình AI Nội Bộ
- **Tuyệt đối KHÔNG hiển thị** các từ ngữ kỹ thuật công nghệ lõi, tên thư viện, framework hay tên mô hình máy học trên giao diện người dùng (UI), bao gồm nhưng không giới hạn ở:
  - `YOLO`, `YOLOv8`, `YOLO26`, `YOLO-Pose`, `YOLO-Behavior`
  - `CRNN`, `OCR Engine`
  - `PyTorch`, `TensorRT`, `CUDA`, `ByteTrack`, `OpenVINO`, `Deep Learning`
- **Lý do**:
  1. Tránh để lộ bí mật kiến trúc công nghệ và giải pháp kỹ thuật của đội ngũ phát triển.
  2. Giao diện thương mại hướng đến chủ trang trại, giám đốc kỹ thuật, bác sĩ thú y và công nhân chăn nuôi cần tính chuyên nghiệp, tập trung vào nghiệp vụ quản lý đàn thay vì các thuật ngữ lập trình.

## 2. Bắt Buộc Sử Dụng Thuật Ngữ Chuyên Ngành Chăn Nuôi & Thú Y
Thay thế toàn bộ bằng thuật ngữ chuyên ngành chuẩn xác:
- **Dáng đi / Tật móng**:
  - *Thay vì:* `YOLO-Pose: Khảo sát dáng đi`
  - *Sử dụng:* `Khảo Sát Dáng Đi & Tật Móng`, `Phân Tích 18 Điểm Vận Động Khớp Xương`, `Thang Điểm Sprecher 1-5`.
- **Tư thế đàn & Tiêu thụ thức ăn**:
  - *Thay vì:* `YOLO-Behavior: Tư thế đàn`
  - *Sử dụng:* `Phân Bổ Tư Thế & Vận Động`, `Giám Sát Thời Gian Nằm Nhai Lại (Tiêu Chuẩn ≥ 60%)`, `Thời Gian Tiếp Cận Máng TMR`.
- **Động dục & Nhận dạng thẻ tai**:
  - *Thay vì:* `CRNN OCR Thẻ tai`, `AI Động dục YOLO`
  - *Sử dụng:* `Chu Kỳ Động Dục & Phối Tinh`, `Giờ Vàng Phối Giống AM-PM`, `Nhận Diện Thẻ Tai Tự Động`.
- **Khung nhận diện & Bounding Box**:
  - *Thay vì:* `YOLO Detect Bounding Box`
  - *Sử dụng:* `Định Danh Cá Thể Đàn`, `Định Vị Tọa Độ Không Gian Chuồng`.

## 3. Quy Chuẩn Diễn Giải Biểu Đồ & Thẻ Chỉ Số
- Tất cả các biểu đồ, đồ thị và thẻ KPI thống kê phải có **biểu tượng trợ giúp/chấm than `(!)`**.
- Khi người dùng nhấp vào, hệ thống phải hiển thị bảng giải thích chi tiết:
  1. **Ý nghĩa thú y & Sinh học**: Chỉ số phản ánh điều gì về sức khỏe đàn bò.
  2. **Cách tính & Chuẩn khoa học**: Công thức hoặc thang đo quốc tế (VD: Sprecher Lameness Scoring, tỷ lệ nhai lại 450-500 phút/ngày, quy tắc 12 giờ phối giống).
  3. **Ngưỡng bình thường / Cảnh báo**: Mức độ an toàn và mức cần can thiệp.
  4. **Hành động khuyến nghị**: Công việc cụ thể cho bác sĩ thú y hoặc công nhân phụ trách.
