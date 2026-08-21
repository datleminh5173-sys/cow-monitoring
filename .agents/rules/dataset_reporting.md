# Quy Chuẩn Báo Cáo Dữ Liệu Huấn Luyện (Dataset Reporting Rule)

Khi người dùng hỏi về dữ liệu huấn luyện (Dataset / Data breakdown / Thống kê dữ liệu), luôn audit trực tiếp trên đĩa cứng bằng Python script và báo cáo chi tiết theo cấu trúc chuẩn sau:

1. **Tổng số ảnh độc bản (Unique Content)**:
   - Tổng số ảnh thực tế sau khi đã lọc theo SHA256 hash.
   - Tỷ lệ phân bổ giữa các tập `Train`, `Val`, `Test` (số lượng và %).

2. **Bảng phân bổ chi tiết nguồn gốc (Sources Breakdown Table)**:
   - Bảng Markdown gồm: Nguồn dữ liệu | Số lượng ảnh | Tỷ lệ % | Mô tả chi tiết.

3. **Kiểm tra chất lượng nhãn (Annotation Integrity Audit)**:
   - Số ảnh đã được chấm đầy đủ keypoints/bboxes chuẩn.
   - Kiểm tra xem có ảnh nào chưa chấm, file nhãn rỗng hoặc lỗi 0 keypoints hay không.

4. **Kiểm tra trùng lặp (Duplicate Check Status)**:
   - Xác nhận tỷ lệ trùng lặp SHA256 (0% trùng lặp).
   - Giải thích kỹ thuật nếu số lượng file trên đĩa khác với số lượng ảnh unique.

