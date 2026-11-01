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

## 3. Quy Chuẩn Thuật Ngữ Thương Mại & Biểu Đồ (Client-Facing Terminology & Charts)
- **Cấm tiệt lộ công nghệ nội bộ**: Không hiển thị các từ YOLO, CRNN, PyTorch, TensorRT, ByteTrack lên giao diện người dùng. Thay bằng thuật ngữ thú y/chăn nuôi (Khảo sát Dáng Đi & Tật Móng, Phân Bổ Tư Thế & Vận Động, Chu Kỳ Động Dục & Phối Tinh, Nhận diện thẻ tai tự động).
- **Trợ giúp & Giải thích biểu đồ**: Tất cả biểu đồ và thẻ chỉ số KPI đều phải có nút chấm than `(!)` để người dùng nhấp vào xem giải thích chi tiết về ý nghĩa thú y, cách tính, ngưỡng cảnh báo và hành động khuyến nghị.

