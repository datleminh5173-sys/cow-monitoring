# 📚 COW-MONITORING DOCUMENTATION HUB

Thư mục tài liệu dự án hệ thống giám sát và phân tích hành vi đàn bò (**Cow Monitoring System**). Toàn bộ tài liệu được phân loại và quản lý theo các nhóm chuyên biệt bên dưới.

---

## 🗂️ Sơ Đồ Cấu Trúc Thư Mục

```text
docs/
├── README.md                           # Trang mục lục & hướng dẫn tài liệu (File này)
├── roadmap_history.md                  # Tổng hợp lộ trình phát triển và tiến độ dự án
├── so_do_ket_noi_thiet_bi.png          # Ảnh sơ đồ kết nối thiết bị hệ thống
│
├── training/                           # Hướng dẫn & lệnh huấn luyện các Model AI
│   ├── commands_training_v8.md         # Lệnh train Pose v8.3, v8.4 & Ear Tag Detection v1
│   ├── train_cows_obb.md               # Hướng dẫn train mô hình Oriented Bounding Box (OBB)
│   ├── train_v6_4_yolo26m_detect.md    # Tài liệu train Master Cow Detection v6.4 (YOLO26m)
│   ├── train_v8_4_yolo26l_pose_1024.md # Tài liệu train Pose v8.4 (YOLO26L - 1024x1024)
│   ├── train_v8_5_2_yolo26l_pose_hard_cases.md # Train Pose v8.5.2 xử lý che khuất & đàn đông
│   ├── train_v8_7_2_yolo26x_pose_fresh.md      # Train Pose v8.7.2 (YOLO26x fresh train)
│   ├── train_v8_8_2_yolo26m_pose.md    # Train Pose v8.8.2 (YOLO26m tối ưu 28-35 FPS)
│   └── train_v8_8_3_yolo26m_pose.md    # Train Pose v8.8.3 (YOLO26m tích hợp Web Annotator)
│
├── hardware_and_deployment/            # Kế hoạch thiết bị, Sơ đồ hệ thống & Báo giá đề xuất
│   ├── reports/                        # Báo cáo kỹ thuật Word (.docx)
│   │   ├── Bao_Cao_Ke_Hoach_Setup_Camera_ver5.docx # Báo cáo hoàn thiện mới nhất (v5)
│   │   └── archive/                    # Bản nháp cũ (v1, v2, v3, v4)
│   ├── presentations/                  # Slide kế hoạch & đề xuất thiết bị (.pptx)
│   │   ├── Ke_Hoach_Setup_Camera_Thu_Thap_Data_Bo_v3.pptx # Slide kế hoạch tổng thể (v3)
│   │   ├── De_Xuat_Bo_Kit_Camera_Hikvision_TH_True_Milk.pptx
│   │   ├── De_Xuat_Bo_Kit_Camera_Chinh_Hang_Uy_Tin.pptx
│   │   ├── De_Xuat_Bo_Kit_Camera_Gia_Re_Shopee.pptx
│   │   ├── De_Xuat_Mua_Camera_Hikvision_TH_True_Milk.pptx
│   │   └── archive/                    # Slide nháp các phiên bản trước (v1, v2)
│   └── diagrams/                       # Bản vẽ kỹ thuật & Sơ đồ đấu nối
│       ├── He_Thong_Camera_AI_GOKE_Setup.drawio     # Bản vẽ thiết kế gốc trên Draw.io
│       ├── He_Thong_Camera_AI_GOKE_Khach_Hang_A3.pdf # Bản in A3 gửi Khách hàng
│       ├── He_Thong_Camera_AI_GOKE_NCC_HIK_A3.pdf    # Bản in A3 gửi Nhà cung cấp Hikvision
│       └── so_do_ket_noi_thiet_bi.png                # Ảnh sơ đồ kết nối phần cứng
│
├── images/                             # Thư viện ảnh chụp thiết bị phần cứng thực tế
│   ├── camera_hikvision.png, colorvu_bullet.jpg, varifocal_bullet.png
│   ├── router_teltonika_rut200.png, switch_poe_tplink.png, pc_workstation.png
│   ├── ssd_hiksemi_wave.png, thermal_concept_diagram.png, connection_diagram.png
│   └── switch_poe.jpg
│
├── images_clean/                       # Ảnh thiết bị đã tách nền trong suốt dùng cho sơ đồ
│   └── cam_depth_aigoke.png, cam_hikvision.png, cap_cat6.png, pc_workstation.png...
│
└── references/                         # Tài liệu tham khảo giải pháp bên ngoài
    └── ai_goke/                        # Hồ sơ giải pháp AI-GOKE Agriculture (China)
        ├── AI-GOKE.pptx / AI-GOKE.odp  # File slide gốc giới thiệu giải pháp AI-GOKE
        ├── odp_extracted.txt           # Nội dung text trích xuất từ slide
        └── media/                      # 63 hình ảnh & video trích xuất từ slide AI-GOKE
```

---

## 📖 Chi Tiết Các Mục Tài Liệu

### 1. 🤖 Huấn Luyện Mô Hình AI (`training/`)
- [**`commands_training_v8.md`**](file:///d:/DU_AN_DAT/cow-monitoring/docs/training/commands_training_v8.md): Bảng lệnh PowerShell/Bash chạy huấn luyện Pose v8.3, v8.4 và phát hiện thẻ tai bò v1 (Ear Tag Detection).
- [**`train_cows_obb.md`**](file:///d:/DU_AN_DAT/cow-monitoring/docs/training/train_cows_obb.md): Hướng dẫn cài đặt và huấn luyện mô hình YOLO-OBB (Oriented Bounding Box) cho đàn bò.
- [**`train_v6_4_yolo26m_detect.md`**](file:///d:/DU_AN_DAT/cow-monitoring/docs/training/train_v6_4_yolo26m_detect.md): Huấn luyện Master Cow Detection v6.4 với YOLO26m trên 53,076 ảnh.
- [**`train_v8_4_yolo26l_pose_1024.md`**](file:///d:/DU_AN_DAT/cow-monitoring/docs/training/train_v8_4_yolo26l_pose_1024.md): Huấn luyện Pose v8.4 với kiến trúc YOLO26L ở độ phân giải cao 1024x1024 (16 keypoints).
- [**`train_v8_5_2_yolo26l_pose_hard_cases.md`**](file:///d:/DU_AN_DAT/cow-monitoring/docs/training/train_v8_5_2_yolo26l_pose_hard_cases.md): Chiến lược nâng cấp Pose v8.5.2 xử lý các ca khó: bò bị hàng rào che khuất, bò ở xa và mật độ dày.
- [**`train_v8_7_2_yolo26x_pose_fresh.md`**](file:///d:/DU_AN_DAT/cow-monitoring/docs/training/train_v8_7_2_yolo26x_pose_fresh.md): Huấn luyện Pose v8.7.2 với YOLO26X từ đầu (fresh run) trên tập dữ liệu tăng cường chuyên sâu.
- [**`train_v8_8_2_yolo26m_pose.md`**](file:///d:/DU_AN_DAT/cow-monitoring/docs/training/train_v8_8_2_yolo26m_pose.md): Huấn luyện Pose v8.8.2 cân bằng giữa độ chính xác khung xương và tốc độ xử lý thời gian thực (28-35 FPS).
- [**`train_v8_8_3_yolo26m_pose.md`**](file:///d:/DU_AN_DAT/cow-monitoring/docs/training/train_v8_8_3_yolo26m_pose.md): Phiên bản Pose v8.8.3 kế thừa từ v8.8.2, bổ sung nhãn chất lượng cao từ công cụ gán nhãn Web Annotator.

---

### 2. 📹 Kế Hoạch Thiết Bị & Triển Khai (`hardware_and_deployment/`)
- **Báo Cáo Kế Hoạch Kỹ Thuật (`reports/`):**
  - [**`Bao_Cao_Ke_Hoach_Setup_Camera_ver5.docx`**](file:///d:/DU_AN_DAT/cow-monitoring/docs/hardware_and_deployment/reports/Bao_Cao_Ke_Hoach_Setup_Camera_ver5.docx): Tài liệu đặc tả kỹ thuật hoàn thiện nhất (v5) về mô hình lắp đặt camera chuồng bò, đường truyền mạng, PoE và máy trạm xử lý AI.
  - Các bản nháp cũ hơn từ v1 đến v4 được lưu trữ tại thư mục [`reports/archive/`](file:///d:/DU_AN_DAT/cow-monitoring/docs/hardware_and_deployment/reports/archive).
- **Slide Thuyết Trình & Đề Xuất Thiết Bị (`presentations/`):**
  - [**`Ke_Hoach_Setup_Camera_Thu_Thap_Data_Bo_v3.pptx`**](file:///d:/DU_AN_DAT/cow-monitoring/docs/hardware_and_deployment/presentations/Ke_Hoach_Setup_Camera_Thu_Thap_Data_Bo_v3.pptx): Slide trình bày kế hoạch tổng thể (v3).
  - Các phương án đề xuất cấu hình: Bộ kit Hikvision chuẩn TH True Milk, phương án phân phối chính hãng uy tín, và phương án tiết kiệm chi phí.
- **Bản Vẽ Kỹ Thuật & Sơ Đồ Hệ Thống (`diagrams/`):**
  - [**`He_Thong_Camera_AI_GOKE_Setup.drawio`**](file:///d:/DU_AN_DAT/cow-monitoring/docs/hardware_and_deployment/diagrams/He_Thong_Camera_AI_GOKE_Setup.drawio): Bản vẽ thiết kế chi tiết trên Draw.io.
  - [**`He_Thong_Camera_AI_GOKE_Khach_Hang_A3.pdf`**](file:///d:/DU_AN_DAT/cow-monitoring/docs/hardware_and_deployment/diagrams/He_Thong_Camera_AI_GOKE_Khach_Hang_A3.pdf): File PDF in khổ A3 gửi Khách hàng.
  - [**`He_Thong_Camera_AI_GOKE_NCC_HIK_A3.pdf`**](file:///d:/DU_AN_DAT/cow-monitoring/docs/hardware_and_deployment/diagrams/He_Thong_Camera_AI_GOKE_NCC_HIK_A3.pdf): File PDF in khổ A3 gửi Nhà cung cấp Hikvision.

---

### 3. 🌐 Tài Liệu Tham Khảo Kỹ Thuật (`references/`)
- Thư mục [`references/ai_goke/`](file:///d:/DU_AN_DAT/cow-monitoring/docs/references/ai_goke): Tài liệu giới thiệu giải pháp AI trang trại thông minh của Beijing Goke Agriculture Co., Ltd., bao gồm phân tích khối lượng cỏ (Bunk score / Residual feed volume), nhận diện hành vi và định danh đàn bò. Toàn bộ hình ảnh & video minh họa được trích xuất tại thư mục [`media/`](file:///d:/DU_AN_DAT/cow-monitoring/docs/references/ai_goke/media).

---

### 4. 📈 Lộ Trình Phát Triển (`roadmap_history.md`)
- [**`roadmap_history.md`**](file:///d:/DU_AN_DAT/cow-monitoring/docs/roadmap_history.md): Nhật ký theo dõi quá trình phát triển dự án từ Stage 1 (Phát hiện cá thể bò), Stage 2 (Phân đoạn cơ thể & máng cỏ), Stage 3 (Ước lượng khung xương khớp 16 keypoints) đến Stage 4 (Đo dáng đi tật nguyền Lameness & Hành vi nhai lại).
