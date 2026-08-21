# BÁO CÁO TỔNG QUAN DỰ ÁN AI COW MONITORING

**Phiên bản rà soát: 19/07/2026**  
**Tài liệu tham chiếu chính:** `AI-GOKE.odp`

## 1. Mục tiêu dự án

Dự án tập trung vào đúng hai mục tiêu vận hành:

1. **AI giám sát sức khỏe và cảnh báo sớm bò có dấu hiệu bất thường/bệnh:** phát hiện bò, theo dõi từng cá thể, phân tích tư thế, dáng đi và hành vi để nhận biết sớm các dấu hiệu như đi khập khiễng, giảm ăn, nằm quá lâu hoặc thay đổi hoạt động bất thường.
2. **AI giám sát lượng và sự phân bố thức ăn tại máng:** xác định máng còn bao nhiêu thức ăn và thức ăn có còn nằm trong tầm với của bò hay không; từ đó đề xuất hoặc kích hoạt một trong các tác vụ **bổ sung/phân phối thêm**, **đẩy thức ăn sát vào cho bò ăn**, hoặc **thu gom**.

Các chức năng nhận diện bò, tracking, pose và camera RGB-D là các thành phần kỹ thuật phục vụ hai mục tiêu trên, không phải các mục tiêu kinh doanh độc lập.

## 2. Phạm vi và giới hạn

### Trong phạm vi

- Camera RGB/video để phát hiện, theo dõi và phân tích hoạt động của bò.
- Pose/keypoints và chuỗi thời gian để đánh giá dáng đi, tư thế và hành vi.
- Camera RGB-D gắn trên thiết bị di chuyển dọc máng để đo hình học bề mặt thức ăn.
- Cảnh báo cho nhân viên và giao tiếp với robot đẩy thức ăn khi hệ thống đạt điều kiện an toàn triển khai.
- Dashboard/lịch sử sự kiện để người vận hành kiểm tra trước khi xử lý.

### Ngoài phạm vi hiện tại

- Hệ thống phun sương/làm mát trong slide GOKE là hướng tham khảo, không thuộc hai mục tiêu chính của phiên bản này.
- AI không tự kết luận bệnh và không tự đưa ra quyết định điều trị. Kết quả chỉ là **cảnh báo nguy cơ** để nhân viên hoặc bác sĩ thú y kiểm tra.
- Chưa coi robot là tự vận hành hoàn toàn cho đến khi các ngưỡng, vùng an toàn và cơ chế dừng khẩn cấp được nghiệm thu tại trang trại.

## 3. Kiến trúc chức năng

```text
Camera chuồng bò
  -> Phát hiện bò
  -> Theo dõi ID từng cá thể
  -> Pose + hành vi theo thời gian
  -> Điểm bất thường sức khỏe
  -> Cảnh báo và yêu cầu kiểm tra

Camera RGB-D chạy dọc máng
  -> Nhận diện vùng máng/thức ăn
  -> So sánh với mặt phẳng máng trống
  -> Tính thể tích và ước lượng khối lượng
  -> Đánh giá lượng + vị trí/phân bố thức ăn
  -> Bổ sung | Đẩy sát vào | Thu gom | Không hành động
```

Hai nhánh có thể chia sẻ thời gian, vị trí chuồng, dashboard và hệ thống ghi log, nhưng phải có bộ chỉ số đánh giá riêng.

## 4. Mục tiêu 1 — Cảnh báo sớm bò có dấu hiệu bệnh

### 4.1 Luồng xử lý

1. Phát hiện tất cả bò trong khung hình.
2. Theo dõi ID để tạo lịch sử theo từng cá thể.
3. Trích xuất pose/keypoints và trạng thái: đi, đứng, nằm, ăn, uống.
4. Tổng hợp theo cửa sổ thời gian thay vì kết luận từ một ảnh đơn.
5. Phát hiện độ lệch so với mức bình thường của chính cá thể và của đàn.
6. Sinh cảnh báo có ID bò, thời gian, vị trí, dấu hiệu, mức tin cậy và đoạn video bằng chứng.

### 4.2 Dấu hiệu ưu tiên

- **Đi khập khiễng (lameness):** bất đối xứng bước chân, thay đổi nhịp bước hoặc tư thế lưng.
- **Giảm/bỏ ăn:** thời gian ở máng hoặc thời gian ăn giảm đáng kể.
- **Nằm quá lâu/ít vận động:** thay đổi bất thường so với lịch sử cá thể.
- **Hành vi bất thường khác:** đứng, uống nước hoặc di chuyển khác rõ rệt so với nền bình thường.

### 4.3 Đầu ra vận hành

- Mức `Theo dõi`, `Cần kiểm tra`, `Khẩn` theo ngưỡng đã hiệu chuẩn.
- Không dùng nhãn “bị bệnh” như một chẩn đoán chắc chắn.
- Nhân viên xác nhận cảnh báo đúng/sai để tạo dữ liệu cải thiện mô hình.

### 4.4 Hiện trạng

- Dữ liệu phát hiện bò đã được chuẩn hóa để xây dựng tầng định vị.
- Pipeline tracking và pose là cầu nối cần thiết để tạo chuỗi theo từng con.
- Baseline lameness hiện có chỉ ở mức phát triển, dựa trên 20 video tham chiếu; kết quả leave-one-video-out accuracy `0,45`, MAE `0,75` chưa đủ cho vận hành hoặc giá trị lâm sàng.
- Vì vậy, trạng thái đúng của mục tiêu 1 là **đang xây dựng và cần thêm video trang trại có nhãn chuyên gia**, không phải “đã chẩn đoán được bệnh”.

## 5. Mục tiêu 2 — Giám sát và phân bổ thức ăn

### 5.1 Yêu cầu nghiệp vụ

Hệ thống phải trả lời đồng thời hai câu hỏi:

1. **Còn bao nhiêu thức ăn?** — thể tích/khối lượng ước lượng theo toàn máng và từng đoạn máng.
2. **Thức ăn có ở đúng vị trí để bò tiếp cận không?** — lượng thức ăn nằm sát hàng rào ăn so với lượng bị văng/đẩy ra xa.

Chỉ đo tổng khối lượng là chưa đủ: máng có thể còn thức ăn nhưng bò không với tới, khi đó hành động đúng là **đẩy sát vào**, không phải đổ thêm.

### 5.2 Logic quyết định đề xuất

| Trạng thái quan sát | Hành động |
|---|---|
| Tổng lượng thấp hơn ngưỡng | Bổ sung/phân phối thêm thức ăn |
| Tổng lượng còn đủ nhưng phần tiếp cận thấp hoặc thức ăn nằm xa | Đẩy thức ăn sát vào cho bò ăn |
| Thức ăn tồn lâu, dư thừa hoặc đến lịch vệ sinh | Thu gom |
| Lượng và vị trí đều đạt | Không hành động, tiếp tục theo dõi |

Ngưỡng phải được cấu hình theo khu chuồng, khẩu phần, số bò, thời điểm trong ngày và sai số mô hình; không dùng một ngưỡng cố định cho mọi trang trại.

### 5.3 Phương pháp từ tài liệu GOKE

Thiết bị là camera RGB-D nhìn từ trên xuống, đặt trên bệ di động chạy đều dọc máng. Quy trình:

1. Ghi mặt phẳng tham chiếu khi máng trống.
2. YOLO nhận diện vùng máng.
3. Khớp hướng/đường trung tâm của máng.
4. Lấy các mặt cắt vuông góc theo chiều di chuyển.
5. Trừ độ sâu nền máng trống và tích phân để tính thể tích.
6. Nhân thể tích với khối lượng riêng đã hiệu chuẩn để ước lượng kg.
7. Lập bản đồ lượng thức ăn theo từng đoạn để quyết định bổ sung, đẩy sát hoặc thu gom.

### 5.4 Kết quả tham chiếu trong `AI-GOKE.odp`

Đây là **kết quả GOKE trình bày**, chưa phải kết quả đã tái lập trong repository này:

| Kịch bản | Số lần thử | Khối lượng thực | Ước lượng trung bình | MAE | Sai số tương đối |
|---|---:|---:|---:|---:|---:|
| 1,5 m trong nhà | 6 | 32,45 kg | 28,53 kg | 3,92 kg | 12,1% |
| 1,5 m ngoài trời | 2 | 32,45 kg | 36,28 kg | 3,83 kg | 11,8% |
| 2 m trong nhà | 3 | 32,45 kg | 35,87 kg | 3,42 kg | 10,5% |
| 2 m ngoài trời | 2 | 32,45 kg | 32,83 kg | 0,58 kg | 1,8% |
| 1 m | 7 | 11,10 kg | 11,04 kg | 0,89 kg | 8,0% |

Slide dùng khối lượng riêng `85,44 kg/m³` cho kịch bản 1,5/2 m và `31,32 kg/m³` cho kịch bản 1 m. Sự khác biệt này cho thấy mật độ phải được hiệu chuẩn theo loại thức ăn và điều kiện thử; không nên tự suy ra chỉ từ tên file hoặc độ cao camera.

## 6. Những gì dự án đã làm được

### 6.1 Dữ liệu và quản trị dữ liệu

- Đã xây dựng bộ Stage 1 chính tại `data/active/stage1_full`: **22.258 ảnh, 22.258 file nhãn và 213.842 bounding box**, chỉ gồm lớp `cow`.
- Đã chia train/val/test theo nhóm nguồn: **17.989 / 2.070 / 2.199 ảnh**, hạn chế rò rỉ các frame cùng video giữa các tập.
- Đã xử lý 947 video duy nhất; 897 video đủ điều kiện được lấy mẫu trên toàn timeline.
- Đã loại dữ liệu sai schema, dữ liệu nghi có động vật ngoài mục tiêu và các build cũ có nguy cơ bị dùng nhầm.
- Đã có registry `data/training_sources.yaml` và script kiểm tra bộ ACTIVE trước khi train.
- Đã chuẩn bị ba schema pose riêng: cow16 (172 ảnh), cow17 (200 ảnh), cow20 (199 ảnh). Không trộn các schema keypoint với nhau.

### 6.2 Model và pipeline

- Đã có code train/đánh giá detection và các checkpoint `best.pt`, `last.pt`.
- Đã chạy tracking trên nhiều video và xuất cả `tracked.mp4` lẫn `tracks.csv` trong `runs/track`.
- Đã có pipeline nối detection/tracking với pose để tạo chuỗi keypoint theo `track_id`.
- Đã có code train và predict baseline lameness cùng file model trong `models/stage4`.
- Đã đọc và hệ thống hóa phương pháp ước lượng thức ăn RGB-D của GOKE, gồm baseline máng trống, mặt cắt, tích phân thể tích và quy đổi sang kg.

### 6.3 Kết quả nào có thể và chưa thể công bố

| Hạng mục | Có thể khẳng định | Chưa nên khẳng định |
|---|---|---|
| Detection | Dữ liệu chính đã sạch, có pipeline và checkpoint | Model cuối đã đạt chuẩn trên trại |
| Tracking | Đã chạy và sinh video/CSV | ID ổn định ở mọi tình huống che khuất |
| Pose | Có dữ liệu và checkpoint thử nghiệm | Pose cuối đã đáng tin trên dữ liệu sạch |
| Sức khỏe | Có baseline lameness phát triển | AI đã chẩn đoán chính xác bò bị bệnh |
| Thức ăn | Có phương pháp và kết quả tham chiếu từ GOKE | Repository đã đo kg thức ăn hoặc điều khiển robot hoàn chỉnh |

Lưu ý về detection: lần `train-clean-4` trước đây đã chạy 150 epoch và ghi nhận mAP50 khoảng `0,973`, mAP50–95 khoảng `0,845` ở epoch cuối. Tuy nhiên bộ Stage 1 chính hiện tại là build mới 22.258 ảnh; run `train-stage1-full-v1` đang chỉ có kết quả epoch 1 (mAP50 `0,799`, mAP50–95 `0,542`). Vì vậy phải hoàn tất và đánh giá run trên bộ chính trước khi chọn số liệu chính thức.

## 7. Những gì còn thiếu để hệ thống tốt hơn

### 7.1 Nhánh sức khỏe

- Video thật tại trang trại có ID bò và nhãn theo thời gian từ người chấm locomotion/bác sĩ thú y.
- Nhiều mẫu bò bình thường và bò có lameness ở các mức độ khác nhau; 20 chuỗi hiện tại quá ít.
- Nhãn hành vi ăn, uống, đứng, nằm, đi; thời điểm bắt đầu/kết thúc của từng hành vi.
- Đánh giá tracking bằng IDF1/HOTA hoặc ít nhất số lần đổi ID, thay vì chỉ xem video bằng mắt.
- Train lại pose trên split sạch và đánh giá PCK/mAP keypoint theo từng góc camera.
- Mô hình chuỗi thời gian theo cá thể và cơ chế lấy baseline riêng cho từng bò.
- Quy trình để nhân viên xác nhận cảnh báo đúng/sai và lưu đoạn video bằng chứng.

### 7.2 Nhánh thức ăn

- Camera RGB-D thực tế, cơ cấu giữ camera ổn định và encoder/định vị dọc máng.
- Dữ liệu máng trống và máng có thức ăn trong nhà/ngoài trời, nhiều độ cao và nhiều điều kiện ánh sáng.
- Cân thực tế đồng bộ cho từng lượt ghi; mẫu mật độ theo loại thức ăn, độ ẩm và độ nén.
- Nhãn vùng máng, vùng thức ăn và ranh giới “trong tầm với/ngoài tầm với của bò”.
- Thuật toán ghép các frame depth thành bản đồ theo mét dài của máng.
- Bộ luật quyết định được quản lý trang trại duyệt: khi nào bổ sung, khi nào đẩy sát, khi nào thu gom.
- Giao tiếp robot, vùng an toàn, phát hiện vật cản/người/bò và nút dừng khẩn cấp.

### 7.3 Hạ tầng chung

- Theo dõi phiên bản dữ liệu, cấu hình, checkpoint và metric của từng run.
- Bộ test cố định từ camera trang trại, không dùng lại để train.
- Dashboard, log sự kiện, lưu clip bằng chứng và giám sát lỗi camera/model.
- Cơ chế chạy offline khi mất mạng và đồng bộ lại dữ liệu sau đó.

## 8. Roadmap đầy đủ

Thời gian bên dưới là ước lượng theo thứ tự phụ thuộc, không phải cam kết lịch. Hai nhánh sức khỏe và thức ăn có thể thực hiện song song sau khi yêu cầu phần cứng/dữ liệu được chốt.

| Pha | Thời lượng gợi ý | Công việc | Đầu ra bắt buộc | Cổng nghiệm thu |
|---|---:|---|---|---|
| 0. Chốt bài toán | 1–2 tuần | Chọn chuồng, camera, bệnh/dấu hiệu ưu tiên, khẩu phần và luật thức ăn | Tài liệu yêu cầu + sơ đồ lắp đặt + KPI | Chủ trại và kỹ thuật cùng duyệt |
| 1. Detection chính thức | 1–2 tuần | Hoàn tất train Stage 1 full, validate test và video trại | `best.pt`, metric, ảnh/video lỗi | Metric ổn định; lỗi được phân loại |
| 2. Tracking | 2–3 tuần | Tinh chỉnh tracker theo camera và mật độ đàn | Track CSV, video, báo cáo đổi ID | ID đủ ổn định cho lịch sử cá thể |
| 3. Pose sạch | 3–6 tuần | Bổ sung nhãn, train từng schema/góc phù hợp | Pose checkpoint + báo cáo keypoint | Chân/lưng đủ chính xác để phân tích dáng đi |
| 4. Thu thập sức khỏe | 6–12 tuần | Ghi video và nhãn chuyên gia theo ID bò | Dataset có consent/license và split theo cá thể | Đủ mẫu cho từng nhóm bình thường/bất thường |
| 5. Health MVP | 4–8 tuần | Feature dáng đi + mô hình chuỗi + ngưỡng cảnh báo | Risk score, clip bằng chứng, dashboard | Đạt độ nhạy/đặc hiệu và mức cảnh báo giả đã chốt |
| 6. Feed data MVP | 4–8 tuần | Lắp RGB-D, ghi baseline/cân thật, nhãn phân bố | Dataset RGB-D đồng bộ cân | Dữ liệu lặp lại được ở các điều kiện chính |
| 7. Feed estimation | 4–8 tuần | Segment, depth cleanup, tích phân, hiệu chuẩn mật độ | Kg và bản đồ thức ăn theo đoạn máng | MAE/RMSE đạt ngưỡng theo từng loại thức ăn |
| 8. Feed decision | 2–4 tuần | Luật bổ sung/đẩy/thu gom và mô phỏng phát lại | API/sự kiện hành động + log lý do | Precision/recall hành động đạt yêu cầu |
| 9. Thí điểm giám sát | 4–6 tuần | Cảnh báo cho người, robot chưa tự chạy | Dashboard + SOP + phản hồi người dùng | Vận hành ổn định, không bỏ sót lỗi nghiêm trọng |
| 10. Robot bán tự động | 4–8 tuần | Người duyệt lệnh, giới hạn vùng/tốc độ, dừng khẩn | Tích hợp robot an toàn | Nghiệm thu an toàn tại trại |
| 11. Sản xuất và cải tiến | Liên tục | Theo dõi drift, retrain, bảo trì camera và cảm biến | Báo cáo định kỳ + phiên bản model | KPI duy trì qua mùa/chuồng khác nhau |

### Thứ tự ưu tiên ngay từ hiện tại

1. Hoàn tất Stage 1 full và đóng băng một test set video trang trại.
2. Đo chất lượng tracking định lượng.
3. Train lại pose trên dữ liệu sạch, đồng thời bắt đầu thu video có nhãn sức khỏe.
4. Mua/mượn camera RGB-D và thực hiện thí nghiệm máng nhỏ có cân thật.
5. Chỉ phát triển dashboard/robot sau khi hai pipeline tạo đầu ra đo được và ổn định.

## 9. Phần cứng train và triển khai

### 9.1 Máy hiện tại

Máy đang nhận diện được **NVIDIA GeForce RTX 4050 Laptop GPU, 6 GB VRAM**. Cấu hình này:

- Đủ để phát triển, kiểm tra pipeline và train YOLO bản nano/small với batch nhỏ.
- Có thể train bộ 22.258 ảnh nhưng thời gian dài; model lớn, ảnh độ phân giải cao hoặc pose/video sequence dễ hết VRAM.
- Nút thắt chính là **6 GB VRAM** và giới hạn nhiệt/công suất của GPU laptop, không chỉ là tốc độ GPU.

Khi tiếp tục dùng máy hiện tại nên dùng mixed precision, batch phù hợp VRAM, cache có kiểm soát, đóng ứng dụng dùng GPU và theo dõi nhiệt độ. Gradient accumulation có thể mô phỏng batch lớn hơn nhưng không làm giảm thời gian train.

### 9.2 Cấu hình khuyến nghị

| Mức | GPU/VRAM | RAM | Lưu trữ | Phù hợp |
|---|---|---:|---:|---|
| Tận dụng hiện tại | RTX 4050 Laptop 6 GB | 16 GB tối thiểu, 32 GB tốt hơn | SSD NVMe còn trống ≥ 500 GB | YOLO n/s, thử nghiệm và inference |
| Workstation cân bằng | NVIDIA GPU 16 GB VRAM | 64 GB | NVMe 2 TB + ổ lưu dữ liệu 4 TB | Detection/pose cỡ vừa, batch tốt hơn |
| Khuyến nghị lâu dài | NVIDIA GPU 24 GB VRAM | 64–128 GB | NVMe 2–4 TB + NAS/backup | Model lớn, ảnh cao, nhiều thử nghiệm và video |
| Server nhóm | 1–2 GPU 24–48 GB mỗi GPU | 128 GB+ | NVMe scratch + NAS 10 TB+ | Train song song, mô hình chuỗi/video và nhiều người dùng |

Ưu tiên nâng cấp theo thứ tự: **VRAM GPU → RAM hệ thống → SSD/NVMe → CPU**. Với dự án này, một GPU 24 GB thường hữu ích hơn hai GPU nhỏ vì dễ chạy model/ảnh lớn và không phải cấu hình distributed training. Nguồn điện, tản nhiệt và khả năng tương thích của case/mainboard phải được kiểm tra trước khi mua.

### 9.3 Phần cứng thu thập và chạy tại trang trại

- Camera RGB cố định, ưu tiên 1080p/4MP, góc nhìn ổn định, hỗ trợ ban đêm và vỏ chống bụi/nước phù hợp môi trường chuồng.
- Mạng PoE, switch, UPS và lưu trữ video cục bộ.
- Camera RGB-D cho máng; phải thử ngoài trời trước khi chọn vì một số cảm biến depth bị ảnh hưởng mạnh bởi ánh sáng mặt trời.
- Khung di động chắc chắn, giữ đúng độ cao/góc; encoder hoặc phương án định vị dọc máng.
- Cân chuẩn để tạo ground truth khối lượng thức ăn và thiết bị đo độ ẩm nếu khẩu phần biến động.
- Máy edge NVIDIA/Jetson hoặc PC GPU tại trại được chọn sau khi benchmark FPS thực tế; không chốt model phần cứng chỉ từ thông số quảng cáo.
- PLC/relay/gateway cho robot, cảm biến vật cản, E-stop, còi/đèn cảnh báo và chế độ điều khiển tay.

### 9.4 Có cần nâng cấp ngay không?

**Chưa bắt buộc nâng cấp ngay** để hoàn tất detection nano/small, tracking và proof-of-concept. Nên nâng cấp hoặc thuê GPU khi bắt đầu train pose/model lớn, chạy nhiều thí nghiệm, tăng độ phân giải hoặc cần rút ngắn vòng lặp phát triển. Trước khi mua, nên benchmark một run chuẩn và ghi thời gian/epoch, VRAM, nhiệt độ và batch tối đa; từ đó mới tính lợi ích chi phí.

## 10. Chỉ số nghiệm thu

### Sức khỏe bò

- Độ nhạy và độ đặc hiệu theo từng dấu hiệu, đặc biệt lameness.
- Số cảnh báo giả trên mỗi bò mỗi ngày.
- Thời gian phát hiện sớm so với xác nhận của nhân viên/thú y.
- Tỷ lệ cảnh báo có đủ ID, video và nguyên nhân giải thích.

### Thức ăn

- MAE/RMSE khối lượng (kg) theo từng điều kiện và loại thức ăn.
- Sai số bản đồ phân bố theo đoạn máng.
- Precision/recall cho ba quyết định: bổ sung, đẩy sát, thu gom.
- Giảm thời gian máng thiếu thức ăn hoặc thức ăn nằm ngoài tầm với.
- Số lần robot chạy không cần thiết và số lần bỏ sót tác vụ.

## 11. Rủi ro và yêu cầu dữ liệu

- Che khuất và đổi ID có thể làm sai lịch sử sức khỏe cá thể.
- Góc camera, ánh sáng, nền chuồng và giống bò có thể làm giảm độ chính xác.
- Dữ liệu bệnh hiếm và mất cân bằng; cần nhãn của chuyên gia thú y và chia tập theo cá thể/trang trại để tránh rò rỉ.
- Độ sâu RGB-D bị ảnh hưởng bởi ánh sáng ngoài trời, bụi, rung và tốc độ di chuyển.
- Khối lượng riêng thay đổi theo độ ẩm, độ nén và loại khẩu phần; phải cân mẫu thực tế định kỳ.
- Mọi tự động hóa robot cần vùng cấm, phát hiện người/bò, giới hạn tốc độ và dừng khẩn cấp.

## 12. Kết luận

Phiên bản dự án này không xây dựng một hệ sinh thái trang trại dàn trải. Toàn bộ dữ liệu, mô hình và phần cứng phải phục vụ hai kết quả đo được: **cảnh báo sớm bò có dấu hiệu bệnh để con người kiểm tra**, và **biết lượng/vị trí thức ăn để bổ sung hoặc đẩy sát vào đúng lúc**. Các tuyên bố hoàn thành chỉ được đưa ra sau khi đã đánh giá trên dữ liệu thực tế của trang trại và có tiêu chí nghiệm thu rõ ràng.

