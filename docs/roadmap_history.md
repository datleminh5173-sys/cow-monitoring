# TỔNG HỢP LỘ TRÌNH VÀ TIẾN ĐỘ DỰ ÁN (ROADMAP HISTORY)

---

## 📄 Nội dung từ tệp roadmap_chi_tiet.md

# ROADMAP CHI TIẾT — AI COW MONITORING

> Tài liệu thực thi: dùng để biết **cần chuẩn bị gì, làm theo thứ tự nào, đầu ra là gì và khi nào được chuyển bước**. Roadmap này bổ sung cho `roapmap.md` (roadmap tổng quan), không thay thế tài liệu trạng thái.

## 1. Phạm vi và mục tiêu

### 1.1. Mục tiêu phiên bản MVP

Xây dựng hệ thống camera có thể:

1. Phát hiện và đếm bò trong video.
2. Theo dõi từng con trong phạm vi một camera bằng `track_id`.
3. Ước lượng keypoint/tư thế bò.
4. Nhận diện các hành vi cơ bản: đứng, nằm, đi, ăn, uống, không xác định.
5. Tạo chỉ số bất thường và cảnh báo để nhân viên kiểm tra.
6. Thử nghiệm đo thức ăn ở máng bằng RGB-D ở một khu vực cố định.

AI chỉ đưa ra **tín hiệu nguy cơ và bằng chứng video**, không tự chẩn đoán bệnh, kê đơn hoặc thay thế bác sĩ thú y.

### 1.2. Phạm vi chưa đưa vào MVP

- Nhận dạng vĩnh viễn từng con qua nhiều ngày nếu chưa có thẻ tai/RFID.
- Kết luận lâm sàng về bệnh.
- Điều khiển robot trực tiếp khi chưa có mô phỏng và cơ chế an toàn.
- Ước lượng khối lượng thức ăn chỉ bằng RGB; muốn đo thể tích phải có depth/RGB-D.

## 2. Nguyên tắc triển khai

Pipeline chính phải đi theo thứ tự:

```text
Detection → Tracking → Pose → Behavior/Health → Dashboard
```

Nhánh thức ăn chạy riêng:

```text
RGB/RGB-D → Máng/thức ăn → Depth processing → Thể tích/khối lượng
         → Khả năng tiếp cận → Quyết định → Robot (giai đoạn sau)
```

Không chuyển sang bước sau chỉ vì model đã train xong. Mỗi bước phải có video thực tế, báo cáo lỗi và tiêu chí nghiệm thu.

## 3. Trạng thái hiện tại và mốc chuẩn

| Hạng mục | Trạng thái | Bằng chứng / ghi chú |
|---|---|---|
| Stage 1 — Detection | Đã có lần train đầu; cần chốt checkpoint mới | Dataset active khoảng 2.035 ảnh; tiếp tục kiểm tra trên video thực tế |
| Stage 2 — Tracking | Smoke test đã chạy | `scripts/run_stage.py`, dùng BoT-SORT/ByteTrack tùy cấu hình |
| Stage 3 — Pose | Dataset sạch đã sẵn sàng; cần train/retrain | `data/active/stage3_pose`: 888 ảnh, 888 nhãn, không giao source giữa split |
| Stage 4 — Behavior/health | Baseline nghiên cứu | 20 chuỗi, leave-one-video-out accuracy 0.45, MAE 0.75; chưa có giá trị lâm sàng |
| Pipeline tracking + pose | Đã có khung tích hợp | `src/pipeline/track_pose.py` |
| Chuẩn bị dữ liệu Stage 4 | Đã có script | `scripts/prepare_stage4_runtime_dataset.py` |
| RGB-D/feed | Chưa nghiệm thu | Cần camera depth, dữ liệu máng và phép đo chuẩn |
| Dashboard/robot | Chưa triển khai đầy đủ | Chỉ làm sau khi pipeline dữ liệu ổn định |

## 4. Chuẩn bị chung trước khi làm

### 4.1. Chốt bối cảnh thử nghiệm

Ghi rõ trong một file cấu hình:

- Khu chuồng/máng thử nghiệm và số lượng bò.
- `camera_id`, vị trí, chiều cao, góc nhìn, độ phân giải, FPS.
- Vùng quan sát và vùng loại trừ.
- Điều kiện ngày/đêm, ánh sáng, che khuất, rung camera.
- Có hay không có mã bò thật, thẻ tai, RFID.
- Người chịu trách nhiệm quay video, gán nhãn và xác nhận cảnh báo.

### 4.2. Chuẩn hóa dữ liệu

- Tách train/validation/test theo **video hoặc source group**, không tách ngẫu nhiên từng frame.
- Không để cùng một con bò trong cùng một chuỗi xuất hiện ở cả train và test.
- Đóng băng test set; mọi lần thay model phải đánh giá lại trên cùng test set.
- Ghi nguồn, giấy phép, điều kiện quay và phiên bản nhãn.
- Dùng `unknown` khi không đủ bằng chứng, không ép nhãn sai.

### 4.3. Chuẩn hóa đầu ra

Mọi module phải lưu tối thiểu: `timestamp`, `camera_id`, `frame_id`, `track_id`, `model_version`, `confidence` và đường dẫn bằng chứng.

## 5. Kế hoạch thực hiện theo stage

## Stage 0 — Chốt yêu cầu và thiết kế đo lường

### Việc cần làm

1. Chọn một khu chuồng làm pilot.
2. Chốt 5 hành vi MVP: `standing`, `lying`, `walking`, `feeding`, `drinking`.
3. Chốt tín hiệu ưu tiên: giảm ăn, nằm quá lâu, giảm vận động, dáng đi bất thường.
4. Chốt KPI và mẫu báo cáo.
5. Vẽ sơ đồ camera, mạng, lưu trữ và luồng dữ liệu.

### Đầu ra bắt buộc

- `docs/requirements.md`.
- Sơ đồ camera và vùng quan sát.
- Quy ước ID, schema dữ liệu và quy trình gán nhãn.
- Bảng KPI/tiêu chí nghiệm thu.

### Cổng chuyển bước

Không còn câu hỏi chưa quyết định về khu thử nghiệm, camera, hành vi, dữ liệu và người xác nhận.

## Stage 1 — Hoàn thiện Cow Detection

### Chuẩn bị

- Kiểm tra ảnh, nhãn hỏng, ảnh trùng và ảnh không có bò.
- Bổ sung các tình huống: bò sát nhau, che khuất, người đi ngang, ánh sáng yếu, nhiều góc.
- Giữ test set riêng theo video/source.

### Thực hiện

1. Chạy baseline model nhỏ để kiểm tra pipeline.
2. Train/fine-tune model chính khoảng 150 epochs hoặc đến khi validation ổn định.
3. Chọn checkpoint theo validation và kiểm tra độc lập trên video farm.
4. Phân loại false positive/false negative và bổ sung dữ liệu có mục tiêu.

Lệnh chuẩn hiện tại:

```powershell
python scripts\train_stage.py --stage 1 --epochs 150 --device 0
python scripts\move_results.py
```

### Đầu ra

- `runs/detect/train/weights/best.pt`.
- `metrics`, confusion/error report.
- Video demo chưa dùng để train.
- Danh sách ảnh/video lỗi cần gán nhãn lại.

### Tiêu chí chuyển bước

- Recall trên video farm đạt mục tiêu đã chốt, khuyến nghị từ 95% trở lên.
- Không có lỗi nghiêm trọng do người/thiết bị bị nhận thành bò.
- Model chạy đủ nhanh cho tracking.

## Stage 2 — Multi-object Tracking

### Thực hiện

1. Chạy detector đã chốt trên video thực tế.
2. So sánh ByteTrack và BoT-SORT; chỉ thêm ReID nếu thật sự cần.
3. Điều chỉnh confidence, IoU, track buffer và thời gian giữ track.
4. Kiểm tra cảnh bò cắt nhau, che khuất, ra/vào khung và camera rung.

```powershell
python scripts\run_stage.py --stage 2 --device 0
```

### Đầu ra

- Video có bounding box và `track_id`.
- `runs/track/*.csv` với `frame_id, timestamp, camera_id, track_id, x1, y1, x2, y2, confidence`.
- Báo cáo số lần mất track và đổi ID.

### Chỉ số và cổng chuyển bước

Đánh giá IDF1, HOTA/MOTA, số lần ID switch, thời gian giữ track và tỷ lệ mất track. ID phải ổn định trong một đoạn camera đủ dài; `track_id` chưa được xem là mã bò vĩnh viễn.

## Stage 3 — Pose Estimation

### Quyết định kỹ thuật

Chỉ dùng một schema keypoint thống nhất. Schema hiện tại hướng tới 18 điểm, gồm đầu/mũi, vai, hông, sống lưng, khớp chân, móng và gốc đuôi. Không trộn cow16/cow17/cow20 trong cùng pipeline.

### Thực hiện

1. Kiểm tra dataset sạch `data/active/stage3_pose`.
2. Train từ đầu hoặc fine-tune với split theo source/video.
3. Kiểm tra trực quan keypoint trên ảnh và video farm.
4. Đo chất lượng từng keypoint, đặc biệt sống lưng, hông, khớp và móng.
5. Làm mượt chuỗi keypoint theo thời gian sau khi inference, không làm biến dạng nhãn train.

```powershell
python scripts\train_stage.py --stage 3 --epochs 150 --device 0
```

### Đầu ra

- `runs/pose/train*/weights/best.pt`.
- CSV/JSON keypoint theo frame và `track_id`.
- Báo cáo mAP/PCK, tỷ lệ keypoint mất và video overlay.

### Cổng chuyển bước

Keypoint đủ ổn định trên video thực tế để suy ra vận tốc, tư thế và góc cơ thể; không dùng checkpoint cũ có nguy cơ leakage làm bản chính thức.

## Stage 4 — Tích hợp tracking + pose

### Luồng chạy

```text
Detector → Tracker(track_id) → Pose → Ghi CSV/JSON → Video bằng chứng
```

```powershell
python -m src.pipeline.track_pose `
  --detector runs/detect/train/weights/best.pt `
  --pose runs/pose/train*/weights/best.pt `
  --source data/sources/raw/videos `
  --out runs/pipeline/keypoints_tracks `
  --device 0
```

Sau đó tạo tập dữ liệu runtime để chuyên gia gán nhãn:

```powershell
python scripts\prepare_stage4_runtime_dataset.py `
  --pipeline-root runs/pipeline/keypoints_tracks `
  --out data/quarantine/runtime_pose18_collection
```

### Cổng chuyển bước

Mỗi track có chuỗi keypoint đủ dài, timestamp đúng, không trộn ID, có video gốc và có thể truy ngược từ cảnh báo về frame nguồn.

## Stage 5 — Nhận diện hành vi

### MVP baseline

Bắt đầu bằng luật từ bounding box, vận tốc, pose, vùng máng/nước và thời gian duy trì trạng thái. Ví dụ `feeding` cần đầu ở vùng máng, thân đứng tương đối ổn định và kéo dài tối thiểu N giây.

### Học sâu sau đó

Khi có đủ clip đã gán nhãn, thử TCN/GRU/LSTM hoặc Transformer trên chuỗi pose; chia tập theo video và bò, không theo frame.

### Nhãn

```text
cow_id, start_time, end_time, behavior, annotator, confidence
```

### Đầu ra và tiêu chí

Timeline theo bò, thời lượng từng hành vi, tổng hợp theo giờ/ngày, lớp `unknown`. Đánh giá F1 theo từng lớp, độ trễ chuyển trạng thái và số lần nhảy trạng thái liên tục.

## Stage 6 — Lameness và tín hiệu sức khỏe

### Lameness

Không kết luận từ một ảnh. Dùng nhiều chu kỳ bước chân với các đặc trưng: đối xứng chân, thời gian chạm đất, độ dài bước, vận tốc, góc sống lưng, chuyển động đầu và thay đổi so với baseline của chính con bò.

Nhãn phải do người có chuyên môn chấm độc lập: `normal`, `mild`, `moderate`, `severe` hoặc thang locomotion đã thống nhất.

### Baseline hiện tại

`models/stage4/lameness_baseline.json` chỉ là baseline nghiên cứu trên 20 chuỗi, phải gắn cờ `development_only_not_clinically_validated`. Không dùng dự đoán model làm nhãn thật.

```powershell
python scripts\train_stage.py --stage 4
```

### Cảnh báo tổng hợp

Theo dõi giảm thời gian ăn, tăng thời gian nằm, giảm quãng đường, giảm uống, thay đổi vận tốc và lameness score so với lịch sử 7–30 ngày của từng con. Mức cảnh báo: `monitor`, `check_required`, `urgent_check`.

Mỗi cảnh báo phải có: bò/track, thời gian, tín hiệu gây cảnh báo, mức độ tin cậy, ngưỡng đã dùng và clip bằng chứng.

## Stage 7 — Nhận dạng cá thể lâu dài

Chỉ triển khai sau khi tracking một camera ổn định. Ưu tiên: đọc thẻ tai/OCR hoặc RFID kết hợp camera; cow Re-ID bằng ngoại hình là phương án khó và chỉ làm khi có dữ liệu đủ đa dạng.

## 6. Nhánh thức ăn tại máng

## Stage 8 — RGB feed monitoring

Chốt vùng máng, vùng thức ăn và vùng bò tiếp cận. Tạo baseline nhận diện `feed_present`, `empty`, `blocked`, `unknown`. RGB chỉ phù hợp theo dõi trạng thái tương đối, chưa đủ để cam kết kg thức ăn.

## Stage 9 — Thu thập RGB-D

### Chuẩn bị

- Camera depth/RGB-D cố định, chân đế và nguồn điện.
- Thước/điểm chuẩn hình học của máng.
- Cân hoặc phép đo thủ công để tạo ground truth.
- Ghi đồng bộ RGB, depth, timestamp và lượng thức ăn thực tế.

### Quy trình

1. Hiệu chuẩn camera và mặt phẳng đáy máng.
2. Quay nhiều mức đầy, loại thức ăn, ánh sáng và độ ẩm.
3. Đo thủ công từng mẫu.
4. Kiểm tra missing depth, phản xạ, bụi và vật che.

## Stage 10 — Thể tích và khối lượng

Pipeline:

```text
Segment máng/thức ăn → Trừ mặt phẳng nền → Lọc depth
→ Tích phân chiều sâu → Thể tích → Hiệu chuẩn thể tích-khối lượng
```

Đầu ra gồm volume, khối lượng ước tính, confidence, ảnh RGB-D và sai số so với cân. Chỉ công bố kg sau khi có đường cong hiệu chuẩn theo loại thức ăn và điều kiện thực tế.

## Stage 11 — Feed accessibility và decision engine

Tạo bản đồ phần thức ăn nằm trong tầm với của bò, phần bị dồn/khó tiếp cận và phần thừa. Decision engine ban đầu chỉ đề xuất: `add_feed`, `push_feed`, `collect_leftover`, `no_action`; mọi quyết định phải có ngưỡng, cooldown và nút duyệt thủ công.

## 7. Backend, dashboard và lưu trữ

### Backend tối thiểu

- API nhận kết quả inference và sự kiện.
- Database cho `Cow`, `Camera`, `Track`, `BehaviorEvent`, `HealthAlert`, `FeedMeasurement`, `RobotTask`.
- Object storage cho video/ảnh bằng chứng.
- Model registry: version, dataset, metric, checksum, ngày triển khai.
- Logging, retry, health check và phân quyền người dùng.

### Dashboard MVP

1. Tổng quan số bò, camera, sự kiện mới.
2. Live/replay camera có box, ID và hành vi.
3. Timeline từng bò.
4. Trang cảnh báo có clip và nút xác nhận/bác bỏ.
5. Trang máng: mức thức ăn, lịch sử đo và đề xuất hành động.

## 8. Robot và tự động hóa

### Giai đoạn mô phỏng

Robot chỉ nhận task giả lập; kiểm tra idempotency, timeout, hủy lệnh, log và trạng thái `created/running/succeeded/failed/cancelled`.

### Giai đoạn bán tự động

Nhân viên duyệt lệnh trước khi chạy. Có vùng cấm, cảm biến vật cản, nút dừng khẩn cấp, giới hạn tốc độ và cơ chế fail-safe khi camera/API mất kết nối.

### Giai đoạn có giám sát

Chỉ tự động hóa tác vụ ít rủi ro sau pilot; mọi hành động phải lưu input, quyết định, người duyệt (nếu có), kết quả và khả năng hoàn tác.

## 9. Kế hoạch 12 tháng tham khảo

| Thời gian | Trọng tâm | Đầu ra chính |
|---|---|---|
| Tháng 1 | Yêu cầu, camera, dataset, detection | Spec, split sạch, checkpoint detection |
| Tháng 2 | Tracking thực tế | Video/CSV track, báo cáo ID switch |
| Tháng 3 | Pose và tích hợp | Checkpoint pose, pipeline keypoint-track |
| Tháng 4 | Gán nhãn hành vi | Bộ clip hành vi và baseline rule |
| Tháng 5 | Behavior ổn định | Timeline, KPI hành vi |
| Tháng 6–7 | Lameness/sức khỏe | Dataset chuyên gia, baseline cảnh báo |
| Tháng 8 | Backend/dashboard MVP | API, DB, trang camera/cảnh báo |
| Tháng 9 | RGB-D pilot | Dataset depth và ground truth |
| Tháng 10 | Feed estimation | Volume/weight calibration |
| Tháng 11 | Decision engine + mô phỏng robot | Task API, simulator, safety checks |
| Tháng 12 | Pilot có giám sát | Báo cáo nghiệm thu, kế hoạch mở rộng |

Các stage có thể chạy song song ở phần thu thập dữ liệu, nhưng cổng chất lượng vẫn giữ nguyên.

## 10. Thiết bị và nhân lực cần chuẩn bị

### Thiết bị

- Camera RGB cố định, camera RGB-D cho máng, máy tính GPU, mạng nội bộ và lưu trữ.
- Thẻ tai/RFID nếu cần nhận dạng lâu dài.
- Nhiệt kế/thermal chỉ dùng khi có quy trình ghép cặp RGB và người xác nhận.
- Cân và dụng cụ đo thủ công cho feed ground truth.
- Thiết bị an toàn robot: emergency stop, cảm biến vật cản, vùng giới hạn.

### Nhân lực

- ML/computer vision: model, dataset, đánh giá.
- Data annotator: box, pose, behavior.
- Nhân sự trang trại: xác nhận hành vi và điều kiện camera.
- Bác sĩ thú y/chuyên gia locomotion: nhãn sức khỏe.
- Backend/robot: API, dashboard và safety integration.

## 11. KPI nghiệm thu

| Module | KPI cần báo cáo |
|---|---|
| Detection | Precision, recall, mAP, lỗi theo điều kiện |
| Tracking | IDF1/HOTA/MOTA, ID switch, mất track |
| Pose | keypoint mAP/PCK, lỗi từng điểm, tỷ lệ mất |
| Behavior | F1 từng lớp, confusion matrix, độ ổn định timeline |
| Health | sensitivity/specificity/F1, false alerts/cow/day, so với chuyên gia |
| Feed | sai số thể tích/khối lượng, sai số theo loại thức ăn |
| Decision | tỷ lệ đề xuất đúng, false action, thời gian phản hồi |
| Robot | task success, timeout, stop response, audit completeness |

## 12. Việc cần làm ngay

1. Chốt checkpoint Stage 1 và chạy đánh giá trên video farm.
2. Chạy Stage 2, lưu video tracking và CSV lỗi.
3. Train lại Stage 3 từ dataset sạch, không dùng checkpoint cũ bị nghi ngờ leakage.
4. Chạy `track_pose`, tạo runtime collection và bắt đầu gán nhãn hành vi/lameness.
5. Thu thêm video đi bộ có chuyên gia chấm độc lập trước khi nâng cấp Stage 4.
6. Chọn một máng pilot, chuẩn bị camera RGB-D và bắt đầu đo thủ công song song.
7. Chỉ sau khi 1–6 ổn định mới triển khai dashboard hoàn chỉnh và robot.

## 13. Nguyên tắc phát hành

Mỗi model phát hành phải có dataset version, lệnh train/inference, metric, video demo, known limitations, checksum checkpoint và người duyệt. Mỗi cảnh báo sức khỏe phải hiển thị rõ đây là cảnh báo hỗ trợ kiểm tra, không phải chẩn đoán bệnh.


---

## 📄 Nội dung từ tệp roadmap_status.md

# Trạng thái Lộ trình Huấn luyện & Phát triển (Roadmap Status)

Bảng chi tiết trạng thái thực hiện các giai đoạn huấn luyện hệ thống giám sát sức khỏe đàn bò.

---

## 🗓️ Lộ trình thực hiện (Đã cập nhật)

| Bước | Công việc | Trạng thái |
|:---:|:---|:---:|
| 1 | ~~Train Giai đoạn 1 (Detection) lần đầu~~ | ✅ Xong |
| 2 | **Train Giai đoạn 3 (Pose) lần đầu** | 🔄 Đang chạy |
| 3 | Fine-tune Giai đoạn 1 với dữ liệu mới (Codex đang tải) | ⏳ Chờ dữ liệu |
| 4 | Train lại Giai đoạn 3 với mô hình Detection mới tốt hơn | ⏳ Chờ bước 3 |
| 5 | Train Giai đoạn 4 (Chẩn đoán bệnh / Hành vi) | ⏳ Chờ bước 4 |

---

## 📋 Chi tiết các Giai đoạn


### 1. 🟩 Giai đoạn 1: Phát hiện vật thể (Object Detection)
* **Trạng thái**: `[x] ĐÃ HOÀN THÀNH` (Đã hoàn tất huấn luyện 150 epochs thành công).
* **Mục tiêu**: Huấn luyện mô hình nhận diện chuẩn xác con bò (vẽ khung bao - Bounding Box).
* **Tập dữ liệu**: [data/active/stage1_detection](file:///d:/cow-monitoring/data/active/stage1_detection) (chứa 2035 ảnh và nhãn dạng 5 cột tọa độ khung bao).
* **Mã nguồn huấn luyện**: [train_detector.py](file:///d:/cow-monitoring/src/detection/train_detector.py).
* **Lệnh chạy**:
  ```bash
  python -m src.detection.train_detector --epochs 150 --device 0
  ```
* **Kết quả đầu ra**: Đã di chuyển về thư mục gốc dự án tại [runs/detect/train/weights/best.pt](file:///d:/cow-monitoring/runs/detect/train/weights/best.pt).

---

### 2. 🟨 Giai đoạn 2: Theo dõi hành trình (Cattle Tracking)
* **Trạng thái**: `[ ] CHƯA BẮT ĐẦU` (Sẽ chạy kết hợp khi kiểm thử video thực tế).
* **Mục tiêu**: Bám vết và gán mã số (ID cố định) cho từng con bò trong video, đảm bảo không bị nhảy ID khi bò đi qua nhau hoặc bị che khuất.
* **Cách thức hoạt động**: Sử dụng thuật toán bám vết **BoT-SORT / ByteTrack** (tích hợp sẵn trong YOLO, không cần huấn luyện riêng).
* **Mã nguồn chạy**: Chạy thông qua tệp gọi mô hình trên nhánh `main`.

---

### 3. 🟦 Giai đoạn 3: Ước lượng tư thế (Pose Estimation)
* **Trạng thái**: `[/] ĐANG THỰC HIỆN` (Bước huấn luyện tiếp theo).
* **Mục tiêu**: Huấn luyện mô hình xác định **18 điểm khớp** xương chính trên thân bò (mắt, tai, mũi, cổ, lưng, chân...).
* **Tập dữ liệu**: [data/active/stage3_pose](file:///d:/cow-monitoring/data/active/stage3_pose) (Tập dữ liệu tổng hợp đã gộp tất cả các ảnh và chuyển đổi nhãn đồng bộ sang định dạng 59 cột).
* **Mã nguồn huấn luyện**: [train_pose.py](file:///d:/cow-monitoring/src/pose/train_pose.py).
* **Lệnh chạy**:
  ```bash
  python -m src.pose.train_pose --epochs 150 --device 0
  ```
* **Kết quả đầu ra**: Sẽ lưu chính xác tại thư mục dự án `D:\cow-monitoring\runs\pose\` (do đã cấu hình lại hệ thống).

---

### 4. 🟥 Giai đoạn 4: Chẩn đoán sức khỏe & Phân tích hành vi (AI Diagnosis)
* **Trạng thái**: `[ ] CHƯA BẮT ĐẦU` (Giai đoạn ứng dụng nâng cao).
* **Mục tiêu**: Sử dụng kết hợp dữ liệu chuỗi khớp xương (Pose Keypoints) và ảnh nhiệt hồng ngoại (FLIR Thermal) để phát hiện sớm các bệnh lý phổ biến ở đàn bò.
* **Tập dữ liệu kiểm thử**: 
  * Ảnh nhiệt hồng ngoại: [data/stage4_thermal_reference](file:///d:/cow-monitoring/data/stage4_thermal_reference) (đã phân loại cấu trúc).
  * Video thực tế: [data/sources/raw/videos/](file:///d:/cow-monitoring/data/sources/raw/videos/) (chứa các video quay cảnh đàn bò sữa trong trang trại để chạy bám vết thực tế).
* **Mã nguồn phân tích**: [activity.py](file:///d:/cow-monitoring/src/pose/activity.py) (phân tích hành vi đứng, nằm, đi bộ, ăn dựa trên khoảng cách giữa các khớp).

#### 🩺 Các bệnh lý chi tiết cần chẩn đoán:

1. **Bệnh Viêm Vú (Mastitis)**
   * *Triệu chứng*: Bầu vú bị sưng tấy, viêm nhiễm và tỏa nhiệt lượng cao hơn bình thường.
   * *Cách phát hiện bằng AI*: Dùng camera nhiệt hồng ngoại (FLIR) tự động nhận diện vùng bầu vú (udder area). Tính toán độ lệch nhiệt độ (Thermal Anomaly) giữa các núm vú và so với nhiệt độ nền của cơ thể. Nếu lệch > 1.5°C -> Cảnh báo viêm vú.

2. **Bệnh Què Chân / Đau Móng (Lameness)**
   * *Triệu chứng*: Đi lại khập khiễng, nhịp điệu bước chân không đều, lưng bị cong lên khi di chuyển, bò nằm nhiều hơn bình thường.
   * *Cách phát hiện bằng AI*: 
     * Phân tích quỹ đạo chuyển động khớp chân (Limb Keypoints Tracking): So sánh nhịp bước, vận tốc và biên độ dao động giữa các chân trái/phải.
     * Phát hiện góc cong của cột sống: Đo độ thẳng của đường nối khớp vai - lưng - hông (nếu góc bị gập cong lúc đi -> bò đang đau chân).
     * Thống kê thời gian nằm (Lying Time): Cảnh báo nếu thời gian nằm vượt quá 12 - 14 tiếng/ngày.

3. **Sốt & Nhiễm Trùng (Fever / Infection)**
   * *Triệu chứng*: Thân nhiệt toàn thân tăng cao đột ngột do nhiễm trùng hoặc virus.
   * *Cách phát hiện bằng AI*: Đo nhiệt độ tại hốc mắt (orbital region) trên ảnh nhiệt FLIR. Hốc mắt là vùng không có lông che phủ và phản ánh chính xác nhất nhiệt độ cơ thể lõi (core temperature) của bò. Nếu nhiệt độ hốc mắt vượt quá ngưỡng sốt (> 39.5°C) -> Cảnh báo sốt.

4. **Phát hiện Động Dục / Lên Giống (Estrus Detection)**
   * *Triệu chứng*: Bò bồn chồn, đi lại nhiều liên tục, giảm thời gian nằm và ăn, có hành vi nhảy lên lưng con bò khác (mounting).
   * *Cách phát hiện bằng AI*:
     * Tracker đo đạc quãng đường và vận tốc di chuyển trung bình (walking speed) tăng vọt so với ngày thường.
     * Thuật toán phát hiện sự giao thoa khớp (Interaction): Phát hiện hành vi 1 con bò (ID A) chồng lên lưng con bò khác (ID B).

5. **Rối loạn tiêu hóa / Chướng hơi dạ cỏ (Bloat / Digestive Issues)**
   * *Triệu chứng*: Bò bỏ ăn, uể oải, ít cử động nhai lại, cúi đầu gằm xuống đất.
   * *Cách phát hiện bằng AI*: Sử dụng mô hình ước lượng tư thế để giám sát khớp miệng và cổ. Đo tổng thời gian cúi đầu ăn trong ngày. Nếu thời gian ăn giảm mạnh đột ngột (> 50% so với trung bình) -> Cảnh báo rối loạn tiêu hóa.

---

### 📚 Tài liệu & Dataset Tham khảo thêm trên GitHub / Hugging Face

Dưới đây là một số nguồn mã nguồn mở và bộ dữ liệu hữu ích để nâng cấp mô hình cho Giai đoạn 3 và Giai đoạn 4:

#### 1. Bộ dữ liệu tư thế bò (Pose/Keypoint Datasets) - Hỗ trợ Giai đoạn 3:
* **[yww0411/Livestock-keypoint-detection](https://github.com/yww0411/Livestock-keypoint-detection)**:
  * *Nội dung*: Bộ dữ liệu độ phân giải cao gồm 2,229 ảnh động vật chăn nuôi (bò, cừu, ngựa...) với đầy đủ nhãn **18 điểm khớp**. Rất phù hợp để bổ sung dữ liệu train Pose cho bò.
* **[noahcao/animal-pose-dataset](https://github.com/noahcao/animal-pose-dataset)**:
  * *Nội dung*: Bộ dữ liệu phổ biến phục vụ cho việc học chuyển dịch tên miền (domain adaptation), có chứa nhiều ảnh bò kèm tọa độ bounding box và keypoint khớp xương.
* **[AnimalEyeQ/CattleEyeView](https://github.com/AnimalEyeQ/CattleEyeView)**:
  * *Nội dung*: Bộ dữ liệu góc nhìn từ trên xuống (top-down view) chứa hơn 30k frames để theo dõi tư thế và bám vết bò.

#### 2. Bộ dữ liệu và mô hình chẩn đoán bệnh - Hỗ trợ Giai đoạn 4:
* **[eelianafang/MOUNT-Cattle (Hugging Face)](https://huggingface.co/datasets/eelianafang/MOUNT-Cattle)**:
  * *Nội dung*: Bộ dữ liệu định dạng COCO chứa 1,176 ảnh chuyên biệt về **hành vi bò cưỡi nhau (mounting)** - chỉ thị trực tiếp cho giai đoạn động dục của bò sữa.
* **[hrussel/lstm-lameness-detection](https://github.com/hrussel/lstm-lameness-detection)**:
  * *Nội dung*: Dự án mã nguồn mở sử dụng mô hình **LSTM** để phân tích sự thay đổi quỹ đạo khớp xương (keypoint trajectories) theo thời gian nhằm chẩn đoán **bệnh què chân (lameness)** ở bò sữa.

---

### Cập nhật cầu nối Stage 2 → Stage 3 → Stage 4

* Đã có pipeline `src/pipeline/track_pose.py` để ghép `track_id`, bounding box và keypoint theo từng frame.
* Đã có `scripts/prepare_stage4_runtime_dataset.py` để lọc track quá ngắn hoặc thiếu keypoint và tạo mẫu `labels.csv` chờ chuyên gia chấm điểm.
* Bộ `data/active/stage4_lameness_reference` gồm 20 chuỗi keypoint Apache-2.0, chỉ dùng làm baseline phát triển nhị phân (`normal`/`lame`).
* Bộ `data/sources/stage4_behavior/external_cattle_lameness_video_binary_research_only` gồm 50 clip ngoài, chỉ dùng nghiên cứu/đối chứng vì upstream không có LICENSE và không có nhóm ID bò để chia tập chống rò rỉ.
* Model Stage 4 hiện phải được xem là `development_only_not_clinically_validated`; chưa được dùng để tự chẩn đoán hoặc ra quyết định điều trị.
* Điểm còn thiếu bắt buộc: video bò đi bộ tại trang trại được người có chuyên môn chấm locomotion score độc lập. Không được lấy dự đoán của model làm nhãn thật.


---

## 📄 Nội dung từ tệp next_phase_schedule.md

# Next Phase Schedule

Updated: 2026-07-17

## What AI-GOKE suggests

`data/AI-GOKE.odp` is a smart-farm product deck. The useful ideas for this
project are:

- Cow localization can control downstream actions, e.g. sprinkler zones.
- Feeding workflows can use AI vision to decide distribute, push, or collect.
- Behavior monitoring should count activities such as drinking and movement.
- Feed weight estimation uses RGB-D capture, YOLO segmentation/detection,
  trough baseline subtraction, cross-section sampling, depth integration, then
  volume-to-weight conversion.

For this project, that means the pipeline should be ordered like this:

1. Detect cows reliably.
2. Track cow IDs in video.
3. Estimate cow pose/keypoints.
4. Derive behavior and health signals from tracking + pose + thermal/RGB data.
5. Add feed/sprinkler automation only after the animal pipeline is stable.

## Current status

| Stage | Status | Evidence / output |
| --- | --- | --- |
| 1 - Detection | Training in progress | `D:\codelmd\runs\detect\runs\detect\train\results.csv` reached epoch 119. Weights exist in `D:\codelmd\runs\detect\runs\detect\train\weights`. |
| 2 - Tracking | Smoke test passed | `scripts/run_stage.py` uses BoT-SORT and writes tracked video plus CSV to `runs/track`. |
| 3 - Pose | Clean dataset ready | `data/active/stage3_pose` validates: 888 real pose images, 888 labels, 823 source groups, and no cross-split source groups. The old `train-2` metrics are not trusted because the former data leaked across splits. |
| 4 - Behavior/health | Evaluated baseline ready | `models/stage4/lameness_baseline.json` includes leave-one-video-out accuracy 0.45 and MAE 0.75 on 20 videos. More labeled videos are required. |

## Schedule

### Step 1 - Finish stage 1 detection

Wait until detection training completes 150 epochs, then copy results into this
project:

```powershell
python scripts\move_results.py
```

Expected main output:

```text
runs/detect/train/weights/best.pt
```

Decision gate:

- Continue if `metrics/mAP50(B)` is stable and acceptable.
- If mAP is poor, inspect validation predictions before moving to tracking.

### Step 2 - Stage 2 tracking test

No training is needed. Run tracking using the stage 1 detector on a real video.

```powershell
python scripts\run_stage.py --stage 2 --device 0
```

Input model:

```text
runs/detect/train/weights/best.pt
```

Input video:

```text
data/sources/raw/videos/*.mp4
```

Expected output folder:

```text
runs/track/
```

Goal:

- Cow IDs stay stable when cows move, cross, or partially overlap.
- Save a tracked video and a CSV of frame, track_id, bbox.

### Step 3 - Stage 3 pose training

Use the registered stage runner so it validates the dataset before training:

```powershell
python scripts\train_stage.py --stage 3 --epochs 150 --device 0
```

Expected output:

```text
runs/pose/train*/weights/best.pt
```

Decision gate:

- Validate keypoints visually on several cow images/videos.
- Do not use the old `runs/pose/train-2/weights/best.pt` as the final model;
  retrain on `data/active/stage3_pose` because the former split contained duplicates.

### Step 4 - Connect tracking + pose

Build a pipeline that runs:

1. Stage 1 detector/tracker gives `track_id`.
2. Stage 3 pose model gives keypoints.
3. Output one CSV per video with frame, track_id, bbox, keypoints.

Expected output:

```text
runs/pipeline/keypoints_tracks/
```

This is the bridge required before serious stage 4 health analysis.

Implemented command (run only after the clean Stage 3 checkpoint exists):

```powershell
python -m src.pipeline.track_pose `
  --detector runs/detect/runs/detect/cow-detection-v3-yolo26m-2/weights/best.pt `
  --pose runs/pose/train-clean/weights/best.pt `
  --source data/sources/raw/videos `
  --out runs/pipeline/keypoints_tracks `
  --device 0
```

Then build the quality-filtered, still-unlabeled farm collection:

```powershell
python scripts/prepare_stage4_runtime_dataset.py `
  --pipeline-root runs/pipeline/keypoints_tracks `
  --out data/quarantine/runtime_pose18_collection
```

### Step 5 - Stage 4 behavior/health baseline

Run the registered stage 4 baseline:

```powershell
python scripts\train_stage.py --stage 4
```

Expected output:

```text
models/stage4/lameness_binary_reference17.json
```

The registered baseline is intentionally binary because the licensed reference
set has only 20 sequences and only one score-3 sample. Its output remains marked
`development_only_not_clinically_validated`. Production use requires farm
walking clips labeled independently by a trained locomotion scorer.

Next stage 4 tasks:

- Lameness: use gait symmetry, hoof timing, spine angle, walking speed.
- Activity: standing, lying, walking, drinking, feeding.
- Thermal: use `data/stage4_thermal_reference/thermal` + RGB pairing for fever/anomaly checks.

### Step 6 - AI-GOKE-inspired expansion

After stages 1-4 work on local videos, add the extra AI-GOKE style modules:

- Feed remaining/weight estimation: needs RGB-D or depth data, not just RGB.
- Sprinkler automation: use cow position + heat/humidity sensor input.
- Feed scheduling: classify feed status, then trigger push/distribute/collect.

These should be separate modules, not mixed into stage 1-4 training.

## Immediate next actions

1. Let stage 1 finish to 150 epochs.
2. Run `python scripts\move_results.py`.
3. Run the complete stage 2 video with `python scripts\run_stage.py --stage 2 --device 0`.
4. Train stage 3 from pretrained with
   `python scripts\train_stage.py --stage 3 --epochs 150 --device 0`.
5. Collect more labeled per-cow videos before upgrading stage 4 beyond its baseline.



