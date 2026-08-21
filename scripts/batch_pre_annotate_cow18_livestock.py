"""Batch pre-annotate cow18_livestock train dataset using YOLO Pose v8.0 model."""
import os
import sys
import time
from pathlib import Path
import numpy as np
from ultralytics import YOLO

def main():
    model_path = Path("runs/pose/runs/pose/cow-pose-v8.0/weights/best.pt")
    if not model_path.exists():
        print(f"❌ Model weights not found at: {model_path}")
        return

    images_dir = Path("data/active/stage3/cow18_livestock/images/train")
    labels_dir = Path("data/active/stage3/cow18_livestock/labels/train")
    labels_dir.mkdir(parents=True, exist_ok=True)

    image_files = sorted([
        f for f in images_dir.iterdir()
        if f.is_file() and f.suffix.lower() in ('.jpg', '.jpeg', '.png')
    ])

    total_images = len(image_files)
    print(f"🚀 BẮT ĐẦU CHẤM ĐIỂM TỰ ĐỘNG BẰNG POSE V8 CHO {total_images} ẢNH TRAIN")
    print(f"🔹 Model: {model_path}")
    print(f"🔹 Images dir: {images_dir}")
    print(f"🔹 Labels dir: {labels_dir}\n")

    print(f"Loading YOLO Pose V8 model onto GPU...")
    model = YOLO(str(model_path))

    batch_size = 16
    conf_threshold = 0.20
    iou_threshold = 0.50
    imgsz = 640

    t_start = time.time()
    annotated_count = 0
    total_cows_detected = 0

    for i in range(0, total_images, batch_size):
        batch_paths = image_files[i:i + batch_size]
        batch_paths_str = [str(p) for p in batch_paths]

        results = model.predict(
            batch_paths_str,
            imgsz=imgsz,
            conf=conf_threshold,
            iou=iou_threshold,
            device=0,
            verbose=False
        )

        for img_path, res in zip(batch_paths, results):
            lbl_file = labels_dir / f"{img_path.stem}.txt"
            rows = []

            if res.keypoints is not None and len(res.keypoints) > 0 and res.boxes is not None and len(res.boxes) > 0:
                kpts_tensor = res.keypoints.xyn.cpu().numpy()  # (N, 16, 2)
                kpt_confs = res.keypoints.conf.cpu().numpy() if res.keypoints.conf is not None else None
                boxes_tensor = res.boxes.xywhn.cpu().numpy()   # (N, 4)

                num_cows = len(boxes_tensor)
                total_cows_detected += num_cows

                for c in range(num_cows):
                    box = boxes_tensor[c]
                    kpts = kpts_tensor[c]
                    confs = kpt_confs[c] if kpt_confs is not None else None

                    row = ["0"] + [f"{v:.6f}" for v in box]

                    for k_idx in range(16):
                        kx = float(kpts[k_idx][0])
                        ky = float(kpts[k_idx][1])
                        # Check visibility
                        if confs is not None:
                            k_conf = float(confs[k_idx])
                            v = 2 if k_conf >= 0.30 else (1 if k_conf >= 0.10 else 0)
                        else:
                            v = 2 if (kx > 0.001 or ky > 0.001) else 0

                        row.extend([f"{kx:.6f}", f"{ky:.6f}", str(v)])

                    rows.append(" ".join(row))

            if rows:
                footer = (
                    "# AI_PREANNOTATED_V8_POSE\n"
                    "# REVIEW_STATUS: NEEDS_HUMAN_REVIEW\n"
                    f"# MODEL: {model_path.as_posix()}\n"
                )
                lbl_file.write_text("\n".join(rows) + "\n" + footer, encoding="utf-8")
                annotated_count += 1
            else:
                # Keep bounding box only if existing
                pass

        processed = min(i + batch_size, total_images)
        elapsed = time.time() - t_start
        fps = processed / (elapsed + 1e-6)
        print(f"⏳ Đã xử lý {processed}/{total_images} ảnh ({processed/total_images:.1%}) - Tốc độ: {fps:.1f} FPS")

    total_time = time.time() - t_start
    print("\n" + "="*65)
    print("🎉 HOÀN THÀNH CHẤM ĐIỂM TỰ ĐỘNG BẰNG POSE V8 CHO COW18_LIVESTOCK!")
    print(f"• Tổng số ảnh đã chấm 16 điểm khớp: {annotated_count}/{total_images} ảnh")
    print(f"• Tổng số cá thể bò phát hiện & gán nhãn: {total_cows_detected} con bò")
    print(f"• Thời gian xử lý: {total_time:.2f} giây ({total_images / total_time:.1f} FPS)")
    print(f"• Thư mục nhãn đã cập nhật: {labels_dir}")
    print("="*65)

if __name__ == "__main__":
    main()

