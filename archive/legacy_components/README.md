# Lưu Trữ Các Component Cũ (Legacy Dead Code Archive)

Thư mục này lưu trữ các component mẫu thử nghiệm từ giai đoạn đầu phát triển hệ thống Cow Monitoring.

## Lý do lưu trữ & tách rời khỏi thư mục sản xuất:
1. **Tinh gọn cấu trúc thư mục sản xuất**: Giữ cho `web/src/components/` chỉ chứa 100% các component đang chạy thực tế trên giao diện.
2. **Quy chuẩn phạm vi dự án (Project Scope Rule)**:
   - Hệ thống được định vị chuẩn xác là: **AI Computer Vision giám sát sức khỏe đàn bò**.
   - Các tính năng ngoài lề như PLC, SCADA, van điện từ, xe bồn TMR, trạm vắt sữa cơ giới... không thuộc phạm vi sản phẩm thương mại.
3. **Thay thế bằng các phân hệ chuyên dụng hiện đại**:
   - `CowProfileView.tsx` & `VetCommandView.tsx` -> Được thay thế và nâng cấp hoàn chỉnh bằng `CowHealthView.tsx`.
   - `DeviceManagerView.tsx` -> Được thay thế bởi `CameraSetupView.tsx`.
   - `Sidebar.tsx` -> Được thay thế bởi `SidebarDrawer.tsx` (hỗ trợ Light/Dark mode, responsive).

## Danh sách 20 component đã lưu trữ:
- `BulkMilkTankView.tsx`: Bồn gom sữa lạnh.
- `ClosedLoopProcessView.tsx`: Quy trình đóng xung PLC.
- `DraftingGateView.tsx`: Cổng tách đàn PLC.
- `FeedingCommandView.tsx`: Điều hành xe bồn TMR.
- `MultiBarnView.tsx`: Giao diện SCADA đa chuồng cũ.
- `PlcTicker.tsx`: Dải tin tức PLC.
- `FeedingAGVView.tsx`: Robot đẩy thức ăn cũ.
- `SmartCoolingView.tsx`: Làm mát SCADA & quạt phun sương.
- `CalfBarnView.tsx`: Giao diện chuồng bê cũ.
- `ClinicalVideoReviewer.tsx`: Trình xem video cũ.
- `CommandPalette.tsx`: Hộp thoại phím tắt cũ.
- `CowProfileView.tsx`: Hồ sơ bò phiên bản 1.
- `DeviceManagerView.tsx`: Quản trị thiết bị phiên bản 1.
- `DeviceTopologyDiagram.tsx`: Sơ đồ mạng PLC/SCADA cũ.
- `EmergencyDrillModal.tsx`: Diễn tập khẩn cấp cũ.
- `FooterTelemetry.tsx`: Chân trang cũ.
- `MinimalDashboard.tsx`: Bảng điều khiển tối giản cũ.
- `Sidebar.tsx`: Thanh điều hướng cũ.
- `StandardCameraView.tsx`: Màn hình camera thường cũ.
- `VetCommandView.tsx`: Bảng lệnh thú y cũ.
