# Cow Monitoring

He thong YOLO nhieu giai doan cho bo: phat hien, theo doi, pose va phan tich
hanh vi/suc khoe.

## Du lieu duoc phep train

Nguon chuan duy nhat la `data/training_sources.yaml`. Khong glob toan bo
`data/**` de train. Lenh `scripts/train_stage.py` tu dong chon dung bo ACTIVE
va kiem tra nhan truoc khi train.

```powershell
# Kiem tra, chua train
python scripts/train_stage.py --stage 1 --dry-run
python scripts/train_stage.py --stage 3 --dry-run

# Train model moi
python scripts/train_stage.py --stage 1 --epochs 150 --batch 4 --device 0
python scripts/run_stage.py --stage 2 --device 0
python scripts/train_stage.py --stage 3 --epochs 150 --batch 4 --device 0
python scripts/train_stage.py --stage 4
```

Hướng dẫn cài đặt và train bộ bò OBB riêng: `docs/training/train_cows_obb.md`.

Bo ACTIVE hien tai:

- Stage 1: `data/active/stage1_full` - 22,258 anh, 213,842 box, mot lop `cow`.
- Stage 3: `data/active/stage3/` - ba schema pose rieng: cow16 (4,266 anh),
  cow17 (200 anh), cow20 (199 anh).
- Stage 4: `data/active/stage4/lameness_reference` va
  `data/active/stage4/weight`.

Toan bo 947 video duy nhat nam tai `data/sources/videos/all`. Stage 1 da lay
mau tren toan bo timeline cua 897 video du dieu kien, khong chi cat phan dau.

V5 cu va toan bo build legacy da bi xoa khoi `data` vi sai schema, co du lieu
ngoai tap muc tieu hoac co nguy co tai su dung nham. Registry khong tham chieu
bat ky weight hay dataset V5 nao.

Xem `data/README.md` va `data/reports/STAGE1_FULL_BUILD_20260719.md` de biet
chi tiet nguon, bo loc va ket qua kiem tra.

## Pipeline Stage 2 + Stage 3

```powershell
python -m src.pipeline.track_pose `
  --detector DETECTOR_BEST_PT `
  --pose POSE_BEST_PT `
  --source data/sources/videos/all `
  --out runs/pipeline/keypoints_tracks `
  --device 0
```

## Quy tac du lieu

- Khong glob toan bo `data/**` de train.
- Khong gop detection box vao pose label.
- Khong dung du lieu trong `legacy` hoac `quarantine` de train.
- Moi anh ACTIVE co dung mot file nhan va cac video/nhom nguon khong bi ro ri
  giua train, val va test.
