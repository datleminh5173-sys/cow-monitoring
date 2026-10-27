# Quy Chuẩn Phạm Vi Dự Án & Thiết Kế Giao Diện (Project Scope & Design System)

## 1. Phạm Vi Dự Án (Strict Project Scope)
- **Bản chất dự án**: Hệ thống **Camera AI theo dõi sức khỏe và hành vi của đàn bò** bằng Computer Vision (phát hiện, nhận diện, theo dõi dáng đi, hành vi, phát hiện bất thường về sức khỏe).
- **Tuyệt đối KHÔNG chế thêm / KHÔNG mở rộng lan man sang**:
  - **KHÔNG PLC** (Programmable Logic Controller).
  - **KHÔNG xe bồn / vận tải sữa / cơ giới**.
  - **KHÔNG hệ thống loa / âm thanh phát thanh**.
  - **KHÔNG thiết bị SCADA / van điện từ / tự động hóa công nghiệp ngoài lề**.
  - Mọi luồng xử lý và dữ liệu chỉ xoay quanh: Luồng video/camera -> AI Computer Vision -> Phân tích sức khỏe bò -> Dashboard hiển thị dữ liệu & cảnh báo.

## 2. Quy Chuẩn Thiết Kế & Giao Diện (Design & UI/UX Standards)
- **Bảng màu (Color Palette)**:
  - Tối giản hoàn toàn: **Trắng - Xám - Đen** (Monochrome / Grayscale / Minimalist contrast).
  - Nghiêm cấm phối màu lòe loẹt, sặc sỡ, gradient lòe loẹt.
- **Phong cách thị giác (Visual Style & Icons)**:
  - **Tuyệt đối KHÔNG dùng icon hoạt hình, trẻ con, ngộ nghĩnh, sticker hoạt họa**.
  - Sử dụng icon kỹ thuật tối giản (minimalist technical icons như Lucide, Feather dạng nét mỏng monotone).
  - Typography chuyên nghiệp, sắc nét, bố cục thông tin mật độ cao và chuẩn xác (Enterprise / Technical / Industrial monitoring grade).
