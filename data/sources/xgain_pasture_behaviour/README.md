# XGain / ILVO pasture cattle behaviour dataset

Nguồn mới tải ngày 2026-08-18, không trùng các nguồn hiện có trong repo.

- Nguồn: [Zenodo record 15688349](https://zenodo.org/records/15688349)
- Dự án: XGain / ILVO
- Bản tải: `WP5_T5.7_Livestock images_and labels_EVILVO_dataset.zip`
- Nội dung sau giải nén: **1.657 ảnh RGB ngoài đồng** và annotation YOLOv8 tương ứng
- Nhãn hiện có: bounding box + hành vi (grazing, lying, standing và các lớp trong README nguồn)
- Giấy phép: CC BY-NC 4.0
- MD5 file ZIP: `41c3643a4e9d0b19a88ea1b70d2d8175`

## Vị trí

```text
data/sources/xgain_pasture_behaviour/
  WP5_T5.7_Livestock_images_and_labels_EVILVO_dataset.zip
  WP5_T5.7_Livestock images_and labels_EVILVO_dataset/
    images/
    labels/
```

Đây chưa phải nhãn 16 keypoint. Dùng nguồn này để bổ sung cảnh ngoài đồng cho detector/hard-case; các ảnh được chọn để train pose phải được gán lại đủ 16 keypoint và chuyển sang YOLO pose 53 cột trước khi nhập vào `data/active/stage3_v8_5_2_pose`.

