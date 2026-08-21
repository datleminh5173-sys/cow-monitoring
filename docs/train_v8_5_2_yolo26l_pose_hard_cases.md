# Train Pose v8.5.2 - bò bị che, bò xa và đàn bò đông

Tài liệu này mô tả cách nâng model `YOLO26L-Pose` v8.5 lên v8.5.2, tập trung vào
các lỗi thực tế sau:

- nhiều bò đứng thành hàng ngang, thân chồng lên nhau;
- bò chỉ lộ đầu và lưng;
- bò nằm hoặc giấu chân dưới thân;
- chân bị cột, thanh rào hoặc bò khác che;
- bò ở xa, kích thước nhỏ;
- bò chạy gây nhòe chuyển động;
- bò quay đầu, nhìn thẳng camera hoặc quay mông về camera.

v8.5 hiện được train ở `imgsz=640`. Đây là một nguyên nhân làm mất chi tiết ở bò
xa dù tên run có chữ `master`. v8.5.2 dùng hai giai đoạn: học hard-case ở 1024,
sau đó tinh chỉnh chi tiết ở 1280.

## 1. Giới hạn cần hiểu đúng

Model không thể biết chính xác vị trí một chân hoàn toàn không xuất hiện trong ảnh.
Với chân bị rào che một phần và vẫn suy ra được vị trí, có thể gán keypoint
`visibility=1`. Nếu chân nằm ngoài ảnh hoặc không có đủ bằng chứng để xác định,
phải dùng `visibility=0`; không đặt điểm đoán bừa để tạo một bộ xương trông đầy đủ.

Mục tiêu đúng là:

1. không bỏ sót từng cá thể bò;
2. giữ đúng các keypoint nhìn thấy được;
3. dự đoán hợp lý điểm bị che khi nhãn huấn luyện có đủ thông tin;
4. không kéo chân sang con bò bên cạnh.

## 2. Chuẩn dữ liệu bắt buộc

Dataset đích:

```text
data/active/stage3_v8_5_2_pose/
  data.yaml
  images/train
  images/val
  images/test
  labels/train
  labels/val
  labels/test
```

Mỗi dòng label phải có đúng 53 giá trị:

```text
class cx cy width height (x y visibility) x 16 keypoint
```

`data.yaml` phải chứa đúng ánh xạ trái/phải:

```yaml
path: D:/cow-monitoring/data/active/stage3_v8_5_2_pose
train: images/train
val: images/val
test: images/test
names:
  0: cow
kpt_shape: [16, 3]
flip_idx: [0, 1, 2, 6, 7, 8, 3, 4, 5, 9, 13, 14, 15, 10, 11, 12]
```

### Blocker đã phát hiện trong v8.5

Dataset `stage3_v8_5_pose` có các dòng `# HUMAN_REVIEWED` bên trong file label.
YOLO pose không hỗ trợ comment trong label. Ultralytics sẽ coi cả file là corrupt
và bỏ toàn bộ ảnh, không chỉ bỏ dòng comment. Audit hiện đếm được 1.913 comment ở
train, 185 ở val và 75 ở test. Đây có thể chính là các ảnh khó đã được người sửa.

Không train v8.5.2 trực tiếp trên dataset này. Tạo bản base sạch, không sửa dataset
gốc:

```powershell
.\.venv\Scripts\python.exe scripts/prepare_stage3_v8_5_2_base.py
```

Script không ghi đè nếu thư mục đích đã tồn tại. Sau khi tạo base sạch, bổ sung
hard-case đã duyệt vào v8.5.2 rồi mới chạy validator và audit.

### Quy tắc gán nhãn cho cảnh khó

- Hàng bò ngang: tạo một object riêng cho từng con, kể cả khi các box chồng nhau.
- Chỉ lộ đầu/lưng: vẫn tạo box cho từng con nếu phân biệt được cá thể. Chỉ gán
  keypoint nhìn thấy hoặc xác định được.
- Bị cột/rào che: box vẫn bao quanh cá thể nhất quán như các ảnh khác. Điểm nằm
  ngay sau vật che dùng `v=1` nếu người gán nhãn xác định được vị trí.
- Bò nằm: không dùng quy tắc hình học của bò đứng để ép vị trí đầu gối/móng.
- Chính diện/quay mông: kiểm tra đặc biệt thứ tự chân trái/phải theo giải phẫu của
  con bò, không theo bên trái/phải của màn hình.
- Bò xa: không gán điểm với độ chính xác giả. Phóng to ảnh khi gán; nếu không xác
  định được thì đặt `v=0`.
- Motion blur: lấy cả frame trước và sau chuyển động, nhưng không đưa hàng chục
  frame gần như giống nhau vào dataset.

Không đưa nhãn AI chưa sửa vào train. Một lỗi trái/phải lặp lại nguy hiểm hơn việc
thiếu một ảnh.

### Nguồn dữ liệu đã có trong repo

Có thể lấy `stage3_v8_5_pose` làm dữ liệu nền. Các ảnh trong
`v8_6_hard_cases_review` và `framcai_tien` có thể được tái sử dụng cho v8.5.2,
nhưng phải xem overlay và duyệt nhãn trước khi nhập. Tên thư mục v8.6 chỉ là tên
nguồn thu thập, không bắt buộc phải đổi tên model đích.

Không lấy thẳng toàn bộ `stage3_v8_6_pose` làm v8.5.2 nếu chưa kiểm tra nguồn gốc
split. Ảnh tổng hợp rào/cột và ảnh gốc của nó không được nằm ở hai split khác nhau;
augmentation tổng hợp chỉ nên tạo trong train, không dùng trong val/test.

## 3. Cân bằng hard-case

Giữ dữ liệu bò bình thường làm dữ liệu neo, nhưng hard-case nên chiếm khoảng
30-40% tập train. Một ảnh có thể thuộc nhiều nhóm. Mức tối thiểu nên hướng tới:

| Nhóm | Số ảnh đã kiểm tra thủ công |
|---|---:|
| Hàng bò đông, chồng box | 600 |
| Chỉ lộ đầu/lưng | 400 |
| Bò nằm/giấu chân | 400 |
| Cột, rào và bò khác che chân | 600 |
| Bò xa, kích thước nhỏ | 500 |
| Chạy nhanh/motion blur | 300 |
| Quay đầu, chính diện, quay mông | 500 |

Nếu chưa đủ số lượng trên vẫn có thể train thử, nhưng phải xem đó là vòng active
learning, chưa phải model hoàn thiện.

### Chống rò rỉ train/val

Chia dữ liệu theo `video_id`, camera và phiên quay, không chia ngẫu nhiên từng
frame. Các frame liền nhau của cùng video chỉ được thuộc một split. Ảnh tổng hợp
từ một ảnh gốc phải nằm cùng split với ảnh gốc.

Tạo thêm một hard-test cố định, không dùng để chỉnh nhãn sau khi đã xem kết quả:

- ít nhất 100 ảnh cho mỗi nhóm quan trọng;
- có camera, ngày quay và chuồng chưa xuất hiện trong train nếu có thể;
- giữ cả ảnh không có bò để đo false positive.

## 4. Kiểm tra trước khi train

Thứ tự bắt buộc trước run dài:

1. tạo base sạch và nhập hard-case;
2. khóa split theo video/camera;
3. chạy validator;
4. chạy imbalance analysis và preflight audit;
5. xem overlay thủ công;
6. benchmark v8.5 trên hard-test để có baseline;
7. smoke test một epoch;
8. mới chạy pha hard 80 epoch.

```powershell
.\.venv\Scripts\python.exe scripts/validate_yolo_dataset.py `
  --data-root data/active/stage3_v8_5_2_pose `
  --pose-kpts 16
```

Chỉ train khi kết thúc bằng:

```text
Dataset validation passed.
```

Sau đó kiểm tra mất cân bằng:

```powershell
.\.venv\Scripts\python.exe scripts/analyze_pose_imbalance.py `
  --data-root data/active/stage3_v8_5_2_pose
```

Chạy thêm preflight audit cho đúng các cảnh trong chuồng:

```powershell
.\.venv\Scripts\python.exe scripts/audit_pose_v8_5_2.py `
  --data-root data/active/stage3_v8_5_2_pose
```

Audit sẽ báo tỷ lệ ảnh có từ 5/10 bò, bò nhỏ, box sát mép ảnh, bò nằm ước lượng,
object chỉ có ít keypoint và các nhãn đáng nghi. Các ngưỡng này dùng để chọn ảnh
xem lại, không tự động kết luận nhãn sai.

Ngoài validator tự động, phải xem overlay ngẫu nhiên ít nhất 200 ảnh và xem toàn
bộ ảnh hard-test. Validator không phát hiện được nhãn chân trái/phải bị đảo nhưng
vẫn nằm trong khoảng hợp lệ.

## 5. Train giai đoạn 1 - học hard-case ở 1024

Script tự lấy checkpoint v8.5:

```text
runs/pose/runs/pose/train-stage3-v8.5-yolo26l-pose-master/weights/best.pt
```

Chạy:

```powershell
.\.venv\Scripts\python.exe scripts/train_stage3_v8_5_2_pose.py --phase hard
```

Cấu hình chính:

- `imgsz=1024`, `batch=8`, `epochs=80`;
- augmentation vừa phải: `mosaic=0.25`, `degrees=15`;
- `mixup=0` vì trộn hai ảnh làm biên cơ thể và vị trí keypoint khó diễn giải;
- `pose=15`, `kobj=1.5`;
- learning rate thấp hơn train mới vì đây là fine-tune từ v8.5.

Không resume từ `last.pt` của v8.5 với optimizer cũ. Đây là run mới, dùng
`best.pt` v8.5 làm trọng số khởi tạo.

Trong Ultralytics đang cài ở repo, `erasing` chỉ được nối vào pipeline
classification, không tạo che khuất cho YOLO Pose. Vì vậy v8.5.2 không dựa vào
tham số này. Muốn học cột/rào phải dùng ảnh thật hoặc tạo ảnh che offline trong
train split và cập nhật visibility của keypoint tương ứng.

Trước run dài, smoke test một epoch để bắt lỗi VRAM và dataset:

```powershell
.\.venv\Scripts\python.exe scripts/train_stage3_v8_5_2_pose.py `
  --phase hard --epochs 1 --batch 2 --name smoke-v8.5.2
```

## 6. Train giai đoạn 2 - giữ chi tiết ở 1280

Sau khi giai đoạn 1 hoàn tất:

```powershell
.\.venv\Scripts\python.exe scripts/train_stage3_v8_5_2_pose.py --phase detail
```

Giai đoạn này tự lấy:

```text
runs/pose/train-stage3-v8.5.2-yolo26l-pose-hard/weights/best.pt
```

và fine-tune 35 epoch ở `imgsz=1280`, `batch=4`. Mosaic được tắt để model học
tọa độ keypoint chính xác trên ảnh thật. Nếu thiếu VRAM, chạy `--batch 2`; không
hạ `imgsz` vì mục tiêu của pha này là bò xa và các chi tiết nhỏ.

## 7. Resume đúng cách

Chỉ resume checkpoint của chính run đang dừng:

```powershell
.\.venv\Scripts\yolo.exe pose train `
  resume="D:/cow-monitoring/runs/pose/train-stage3-v8.5.2-yolo26l-pose-hard/weights/last.pt"
```

hoặc cho pha detail:

```powershell
.\.venv\Scripts\yolo.exe pose train `
  resume="D:/cow-monitoring/runs/pose/train-stage3-v8.5.2-yolo26l-pose-detail-1280/weights/last.pt"
```

Không dùng `--phase detail` để resume optimizer; lệnh đó tạo một lượt fine-tune
mới từ checkpoint tốt nhất.

## 8. Đánh giá model

Không chọn model chỉ bằng mAP chung. Cần lưu kết quả riêng cho từng nhóm:

| Nhóm | Chỉ số cần xem |
|---|---|
| Hàng bò đông | recall box, số bò bị bỏ sót, box trùng |
| Chỉ lộ đầu/lưng | recall box, recall head/neck/spine |
| Bò nằm | pose mAP và lỗi từng keypoint |
| Cột/rào che | recall keypoint nhìn thấy, số chân nhảy sang bò khác |
| Bò xa | recall theo kích thước box nhỏ, lỗi pixel keypoint |
| Chạy nhanh | recall theo frame và độ rung keypoint theo track |
| Trước/sau/quay đầu | tỷ lệ đảo chân trái/phải |

Điều kiện nhận v8.5.2 nên là:

- recall box hard-test tăng rõ so với v8.5;
- số bò bị sót giảm ít nhất 20% trên cùng bộ video;
- pose mAP hard-test tăng ít nhất 3 điểm phần trăm;
- tập normal-test không giảm quá 1 điểm phần trăm;
- không tăng lỗi kéo keypoint sang bò bên cạnh.

Luôn so sánh `best.pt` v8.5, pha hard và pha detail trên cùng video, cùng `imgsz`,
`conf` và `iou`.

## 9. Cấu hình inference để không làm mất lợi ích train

Model train 1024/1280 nhưng suy luận crop ở 512 sẽ tiếp tục làm mất móng và đầu
gối. Với realtime top-down:

- detector toàn cảnh nên chạy 1024 hoặc 1280;
- pose crop nên dùng 768-1024;
- nới box 10-20% trước khi crop để không cắt chân/đầu;
- giảm `conf` phát hiện vừa phải để ưu tiên recall, sau đó dùng tracking loại nhiễu;
- dùng tracking/OKS để giữ ID và tránh đổi chân giữa hai bò đứng sát nhau.

Trong pipeline hiện tại, lựa chọn `1024px` trên giao diện chỉ đổi kích thước
detector toàn cảnh. Crop pose trong `src/live_stream/pipeline.py` vẫn đang cố định
ở 384px. Phải benchmark crop 384, 512, 640 và 768; với cảnh trong ảnh minh họa,
ưu tiên 640 hoặc 768 nếu GPU chịu được. Nên chia crop thành batch nhỏ thay vì đưa
toàn bộ hơn 20 con vào GPU cùng lúc.

Bộ lọc anti-duplicate hiện loại box khi `IoS >= 0.60`. Trong đàn dày, một con bò
thật bị che có thể nằm phần lớn trong box của con phía trước và bị xóa nhầm. Trước
khi kết luận detector bỏ sót, chạy A/B cùng video với anti-duplicate bật và tắt.
Nếu tắt lọc làm xuất hiện lại đúng các con bị thiếu, cần nới ngưỡng hoặc chỉ xóa
box khi cả overlap cao và tâm hai box rất gần.

### Detector và pose phải được đánh giá tách riêng

Nếu detector không tạo box cho một con, pose không có cơ hội phục hồi bộ xương.
Vì vậy:

1. chấm recall detector trước, không bật anti-duplicate;
2. chấm pose trên crop lấy từ ground-truth box để biết lỗi thật của pose;
3. cuối cùng mới chấm pipeline detector -> crop -> pose -> tracking.

Đối với mục tiêu "đỡ sót bò", nên bổ sung chính các ảnh hàng ngang/chỉ lộ đầu-lưng
vào dataset detector, không chỉ dataset pose.

Nếu một con chỉ lộ đầu và lưng, hệ thống nên hiển thị bộ xương từng phần thay vì
vẽ các chân không có bằng chứng. Đây là kết quả đáng tin cậy hơn cho giám sát và
phân tích dáng đi.

## 10. Vòng active learning sau v8.5.2

1. Chạy model trên video thật chưa dùng để train.
2. Lưu frame có box confidence thấp, keypoint confidence thấp, mất track hoặc hai
   bộ xương chồng nhau.
3. Gom theo nhóm lỗi, loại frame gần trùng.
4. Người kiểm tra sửa toàn bộ box và 16 keypoint.
5. Bổ sung vào train nhưng giữ nguyên hard-test.
6. Fine-tune lại từ checkpoint tốt nhất và so sánh theo từng nhóm.

Chất lượng hard-case chủ yếu tăng nhờ vòng dữ liệu này, không phải chỉ tăng epoch
hoặc tăng trọng số pose loss.

