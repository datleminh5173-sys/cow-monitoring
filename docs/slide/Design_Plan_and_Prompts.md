# KẾ HOẠCH THIẾT KẾ, BỘ PROMPTS & KỊCH BẢN THUYẾT TRÌNH MASTER (18 SLIDES)
**Dự án:** Cow Monitoring & Intelligent Feed Management Platform  
**Khách hàng mục tiêu:** Tập đoàn TH True Milk (Cụm Đại trang trại Nghĩa Đàn, Nghệ An)  
**Đơn vị thực hiện:** Sumo AI & Robotics Team  
**Định dạng:** PowerPoint (`TH_TrueMilk_Cow_Monitoring.pptx`) + Web App Scrollytelling (`presentation-app`)

---

## I. CẤU TRÚC CHI TIẾT 18 SLIDE MASTER

```text
SLIDE 01: Bìa Điều Hành (Executive Pitch - TH True Milk × Sumo AI)
SLIDE 02: Bối Cảnh & Thách Thức Vận Hành Tại Đại Trang Trại Nghĩa Đàn
SLIDE 03: Tầm Nhìn Chuyển Đổi Số: Quản Trị Trang Trại Bằng AI Thời Gian Thực
────────────────────────────────────────────────────────────────────────
PHẦN 1: NHỮNG GÌ DỰ ÁN ĐÃ LÀM ĐƯỢC (ACHIEVEMENTS)
SLIDE 04: [Đã Làm Được] Dữ Liệu Huấn Luyện Độc Quyền & Tiêu Chuẩn Khắt Khe (22.258 ảnh, 947 video)
SLIDE 05: [Đã Làm Được] Năng Lực Mô Hình & Kiến Trúc Pipeline AI Đa Tầng (Edge Computing)
SLIDE 06: [Đã Làm Được] Kết Quả Thực Nghiệm Thuật Toán Quang Học 3D AI-GOKE (85.44 kg/m³)
────────────────────────────────────────────────────────────────────────
PHẦN 2: DANH MỤC 8 CHỨC NĂNG NHẬN DIỆN HIỆN HỮU (CURRENT FEATURES)
SLIDE 07: [Chức Năng Hiện Hữu] Danh Mục 8 Chức Năng Nhận Diện Thị Giác Cốt Lõi (Tổng quan)
SLIDE 08: [Chức Năng 1 & 2] Phát Hiện Cá Thể Bò & Đọc Mã Số Thẻ Tai Tự Động (Video Demo)
SLIDE 09: [Chức Năng 3 & 4] Khung Xương Tư Thế (Pose) & Phân Tích Hành Vi Sinh Học (Video Demo)
SLIDE 10: [Chức Năng 5] Chẩn Đoán Què Chân & Độ Cong Lưng Sớm - Lameness (Video Demo)
SLIDE 11: [Chức Năng 6, 7 & 8] Giám Sát Máng Cỏ, Phân Đoạn TMR & Báo Cạn Cỏ (Video Demo)
SLIDE 12: Hệ Thống Tự Động Hóa: AI Sprinkler & Điều Phối Robot Cào Cỏ
SLIDE 13: Bộ Điều Khiển Trung Tâm (Dashboard Giám Sát 1.000+ Chuồng Real-Time)
────────────────────────────────────────────────────────────────────────
PHẦN 3: LỘ TRÌNH PHÁT TRIỂN CÁC CHỨC NĂNG TIẾP THEO (FUTURE ROADMAP)
SLIDE 14: [Lộ Trình Tiếp Theo] Chiến Lược Nâng Cấp Nền Tảng Mega-Smart Farm
SLIDE 15: [Chức Năng Tiếp Theo 1 & 2] Nhận Diện Bò Động Dục & Camera Nhiệt Viêm Vú
SLIDE 16: [Chức Năng Tiếp Theo 3, 4 & 5] Dự Báo Sữa AI, Chấm Điểm Phân & Kết Nối ERP AfiFarm/SAP
────────────────────────────────────────────────────────────────────────
PHẦN 4: HIỆU QUẢ KINH TẾ & HÀNH ĐỘNG
SLIDE 17: Hiệu Quả Kinh Tế (ROI > 18 Tỷ/Năm) & Kế Hoạch Triển Khai 3 Giai Đoạn
SLIDE 18: Kết Luận & Đề Xuất Khởi Động Dự Án Thí Điểm (Pilot Package)
```

---

## II. KỊCH BẢN NÓI CHI TIẾT TỪNG SLIDE (SPEAKER NOTES)

### Slide 1: Bìa Điều Hành
> *"Kính thưa Ban Lãnh Đạo Tập đoàn TH True Milk! Hôm nay, Sumo AI & Robotics Team trân trọng báo cáo toàn diện dự án Hệ thống giám sát đàn bò và quản lý máng ăn thông minh bằng AI thời gian thực. Bài báo cáo sẽ trả lời trọn vẹn 3 câu hỏi lớn: Dự án đã làm được những gì, hệ thống hiện có những chức năng gì, và tiếp theo sẽ mở rộng những chức năng gì để đưa Nghĩa Đàn trở thành trang trại thông minh hàng đầu khu vực."*

### Slide 2: Bối Cảnh & Thách Thức Vận Hành Nghĩa Đàn
> *"Với quy mô trên 70.000 con bò và hơn 1.000 chuồng, thách thức lớn nhất của TH là: Thức ăn TMR chiếm tới 65-70% tổng chi phí nhưng việc phân bố hiện chưa đều, gây lãng phí hàng trăm triệu đồng mỗi ngày; đồng thời bệnh què chân (Lameness) làm giảm 15-25% sản lượng sữa nếu phát hiện trễ. Giám sát thủ công bằng mắt thường đã không còn đủ sức bao quát."*

### Slide 3: Tầm Nhìn Chuyển Đổi Số
> *"Chúng tôi xây dựng một lộ trình chuyển đổi số rõ ràng gồm 3 phần: Phần 1 là nền tảng dữ liệu và thuật toán chúng tôi ĐÃ LÀM ĐƯỢC; Phần 2 là 8 CHỨC NĂNG NHẬN DIỆN CỐT LÕI ĐÃ HOÀN THIỆN; và Phần 3 là LỘ TRÌNH CÁC TÍNH NĂNG MỞ RỘNG TIẾP THEO giúp khép kín chu trình quản trị đàn bò."*

### Slide 4: [Đã Làm Được] Dữ Liệu Huấn Luyện Độc Quyền
> *"Sức mạnh của mô hình đến từ bộ dữ liệu thực địa độc quyền: 22.258 ảnh active, 213.842 bounding box nhãn 'cow' chuẩn xác, và 947 video từ chính chuồng trại thực tế. Toàn bộ dữ liệu được chia tách theo nguyên tắc Zero Data Leakage (không rò rỉ dữ liệu) để mô hình có khả năng khái quát hóa bền bỉ nhất."*

### Slide 5: [Đã Làm Được] Năng Lực Mô Hình & Pipeline Đa Tầng
> *"Hệ thống kết hợp 4 tầng xử lý: Phát hiện cá thể $\rightarrow$ Bám vết liên tục $\rightarrow$ Ước lượng khung xương $\rightarrow$ Chẩn đoán bệnh và đo đạc máng cỏ. Toàn bộ pipeline chạy với tốc độ trên 30 khung hình/giây trực tiếp trên vi xử lý biên Nvidia Jetson Orin tại chuồng mà không cần đường truyền Internet ra ngoài."*

### Slide 6: [Đã Làm Được] Kết Quả Thực Nghiệm Thuật Toán 3D AI-GOKE
> *"Tham chiếu thuật toán quốc tế AI-GOKE V6: Cảm biến độ sâu RGB-D di động quét mặt cắt lòng máng, lấy tích phân chiều cao so với đáy chuẩn. Kết quả đo thực nghiệm đạt độ chính xác ấn tượng: Tỷ trọng 85.44 kg/m³ tại khoảng cách 1.5–2m và 31.32 kg/m³ tại 1m, sai số thực tế dưới 3%."*

### Slide 7: [Chức Năng Hiện Hữu] Danh Mục 8 Chức Năng Cốt Lõi
> *"Hệ thống của chúng tôi hiện đã sở hữu trọn vẹn 8 mô-đun nhận diện thị giác máy tính khép kín: (1) Nhận diện con bò, (2) Đọc thẻ tai OCR, (3) Bắt khung xương 16-20 khớp, (4) Phân tích hành vi ăn/nằm, (5) Chẩn đoán què chân cong lưng, (6) Định vị lòng máng ăn, (7) Phân đoạn lớp cỏ TMR, và (8) Nhận diện vùng cạn cỏ."*

### Slide 8: [Chức Năng 1 & 2] Phát Hiện Bò & Đọc Thẻ Tai OCR
> *(Bấm chạy video demo_box.mp4)*: *"Mời quý vị quan sát video: Hộp nhận diện màu xanh bám dính lấy từng con bò kể cả khi bò cúi đầu hay đứng khuất sau rào sắt. Đồng thời, mô-đun OCR zoom phát hiện thẻ tai màu vàng trên tai bò để đọc mã số định danh tự động."*

### Slide 9: [Chức Năng 3 & 4] Khung Xương Pose & Hành Vi Sinh Học
> *(Bấm chạy video demo_pose.mp4)*: *"Mô hình Pose trích xuất 16 đến 20 điểm mốc laser trên cơ thể bò: sống lưng, 4 khớp chân, cổ, đầu, hông. Từ đó, AI phân loại chính xác 4 hành vi: Đứng ăn, Uống nước, Nằm nhai lại và Đứng bất động. Tự động thống kê biểu đồ 24h xem bò có đạt chuẩn trên 8 tiếng nhai lại mỗi ngày hay không."*

### Slide 10: [Chức Năng 5] Chẩn Đoán Què Chân & Độ Cong Lưng (Lameness)
> *(Bấm chạy video demo_tracking.mp4)*: *"Khi bò bị đau móng hoặc viêm chân, góc sống lưng sẽ bị gù lên (Back Arch Index). Hệ thống đo độ cong lưng kết hợp với độ bất đối xứng của sải chân để chấm điểm dáng đi, phát hiện sớm bò đau móng từ Bậc 2 trước 7–10 ngày, giúp cứu vãn 1.5 - 2 lít sữa/con/ngày."*

### Slide 11: [Chức Năng 6, 7 & 8] Máng Cỏ, Phân Đoạn TMR & Báo Cạn Cỏ
> *(Bấm chạy video demo_seg.mp4)*: *"Camera AI quét mặt cắt lòng máng ở tốc độ 50 FPS, phân đoạn chính xác lớp cỏ TMR thực tế, tính toán thể tích và phát hiện ngay những ô chuồng bò đã ăn hết cỏ để kích hoạt robot cào cỏ."*

### Slide 12: Hệ Thống Tự Động Hóa: AI Sprinkler & Robot Cào Cỏ
> *"Thay vì phun sương tràn lan làm ướt thức ăn, hệ thống AI chỉ mở van làm mát tại những vị trí có bò đứng, tiết kiệm 40% nước sạch. Đồng thời, Robot cào cỏ được điều phối tự hành theo nhu cầu thực tế, kích thích bò ăn thêm 5-8%."*

### Slide 13: Bộ Điều Khiển Trung Tâm (1.000+ Chuồng Bò)
> *"Toàn bộ dữ liệu của hơn 1.000 chuồng và 72.000 cá thể được gom về một màn hình Dashboard duy nhất. Ban Giám Đốc và Quản đốc chuồng có thể theo dõi ma trận camera trực tiếp, duyệt các cảnh báo đỏ và xuất báo cáo tự động."*

### Slide 14: [Lộ Trình Tiếp Theo] Chiến Lược Nâng Cấp Mega-Smart Farm
> *"Để đồng hành lâu dài cùng TH True Milk, chúng tôi đã chuẩn bị sẵn sàng lộ trình mở rộng thêm 5 chức năng chiến lược: Nhận diện động dục rụng trứng, Camera nhiệt phát hiện viêm vú, AI dự báo sản lượng sữa cá thể, Đánh giá phân bò tự động và Tích hợp 2 chiều với hệ thống AfiFarm/SAP của TH."*

### Slide 15: [Chức Năng Tiếp Theo 1 & 2] Nhận Diện Động Dục & Camera Nhiệt Viêm Vú
> *"Chức năng mới 1: AI nhận diện hành vi bò nhảy chồm (Mounting) và đứng yên (Standing heat) để báo giờ phối giống vàng, tăng tỷ lệ đậu thai thêm 10-15%. Chức năng mới 2: Camera hồng ngoại nhiệt tại cổng vắt sữa phát hiện bầu vú sưng nóng để phát hiện viêm vú tiềm ẩn trước khi sữa bị vón cục."*

### Slide 16: [Chức Năng Tiếp Theo 3, 4 & 5] Dự Báo Sữa AI, Phân Bò & AfiFarm
> *"Chức năng mới 3: AI kết hợp thời gian nhai lại và lượng cỏ ăn vào để dự báo trước sản lượng sữa ca kế tiếp. Chức năng mới 4: Phân loại cấu trúc phân bò (Manure score 1-5) để tinh chỉnh mẻ trộn TMR. Chức năng mới 5: Kết nối trực tiếp vào cổng lùa tự động (Sorting Gate) để lùa bò bệnh vào khu thú y riêng sau ca vắt sữa."*

### Slide 17: Hiệu Quả Kinh Tế (ROI) & Lộ Trình Triển Khai 3 Giai Đoạn
> *"Tính toán định lượng cho thấy hệ thống giúp TH tiết kiệm trên 18 tỷ VNĐ chi phí thức ăn mỗi năm, nâng cao năng suất sữa và hoàn vốn chỉ sau 8 đến 11 tháng. Chúng tôi đề xuất lộ trình 3 giai đoạn: Giai đoạn 1 Pilot 50 chuồng trong 2 tháng; Giai đoạn 2 mở rộng 300 chuồng; và Giai đoạn 3 phủ sóng toàn bộ 1.000 chuồng trại."*

### Slide 18: Kết Luận & Đề Xuất Khởi Động Dự Án Thí Điểm
> *"Sumo AI cam kết sẵn sàng toàn bộ công nghệ, thiết bị và nhân sự để khởi động ngay Gói Pilot 50 chuồng tiêu biểu tại Nghĩa Đàn trong Quý này. Xin trân trọng cảm ơn Ban Lãnh Đạo Tập đoàn TH True Milk!"*
