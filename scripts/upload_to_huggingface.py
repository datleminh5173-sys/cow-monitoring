"""
Script tải các mô hình quan trọng của hệ thống Cow Monitoring lên Hugging Face (Private Repository).
Tự động thiết lập repo Private, hỗ trợ truyền token qua argument --token hoặc biến môi trường HF_TOKEN.
"""

import argparse
import os
import sys
from pathlib import Path

# Đảm bảo in tiếng Việt trên console Windows không bị lỗi Unicode
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

try:
    from huggingface_hub import HfApi, create_repo
except ImportError:
    print("Vui lòng cài đặt huggingface_hub: pip install huggingface_hub")
    sys.exit(1)

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent

# Danh sách các model quan trọng cốt lõi cần tải lên
CORE_MODELS = [
    # 1. Thẻ tai (Ear Tag Detect & OCR)
    {
        "local_path": WORKSPACE_ROOT / "models" / "detect" / "yolo26s-eartag-v1.pt",
        "fallback_path": WORKSPACE_ROOT / "runs" / "detect" / "train-ear-tag-v1-yolo26s" / "weights" / "best.pt",
        "path_in_repo": "ear_tag/ear_tag_v1_yolo26s_best.pt",
        "desc": "YOLO26s Ear Tag Detection v1",
    },
    {
        "local_path": WORKSPACE_ROOT / "models" / "ocr" / "crnn_eartag_ocr_best.pt",
        "fallback_path": WORKSPACE_ROOT / "runs" / "ocr" / "train-eartag-ocr-crnn-v1" / "weights" / "best.pt",
        "path_in_repo": "ocr/eartag_ocr_crnn_v1_best.pt",
        "desc": "CRNN Ear Tag Number OCR v1",
    },
    {
        "local_path": WORKSPACE_ROOT / "runs" / "ocr" / "train-eartag-ocr-crnn-v1" / "vocab.json",
        "fallback_path": WORKSPACE_ROOT / "data" / "processed" / "eartag_ocr" / "vocab.json",
        "path_in_repo": "ocr/vocab.json",
        "desc": "Ear Tag OCR Vocabulary",
    },
    # 2. Phát hiện bò (Detection Master v6.3 & v6.4)
    {
        "local_path": WORKSPACE_ROOT / "runs" / "detect" / "runs" / "detect" / "train-detect-v6.4-yolo26m" / "weights" / "best.pt",
        "fallback_path": WORKSPACE_ROOT / "models" / "detect" / "yolo26m-detect-v6.4.pt",
        "path_in_repo": "detection/cow_detect_v6_4_yolo26m_best.pt",
        "desc": "YOLO26m Cow Detection v6.4",
    },
    {
        "local_path": WORKSPACE_ROOT / "models" / "detect" / "yolo26m-detect-v6.3-master.pt",
        "fallback_path": WORKSPACE_ROOT / "runs" / "detect" / "train-detect-v6.3-yolo26m-master" / "weights" / "best.pt",
        "path_in_repo": "detection/cow_detect_v6_3_yolo26m_best.pt",
        "desc": "YOLO26m Cow Detection v6.3 Master",
    },
    {
        "local_path": WORKSPACE_ROOT / "models" / "detect" / "yolo26m-detect-v6.3.3.pt",
        "path_in_repo": "detection/cow_detect_v6_3_3_yolo26m.pt",
        "desc": "YOLO26m Cow Detection v6.3.3",
    },
    # 3. Viêm vú (Mastitis Detect & Health)
    {
        "local_path": WORKSPACE_ROOT / "models" / "mastitis" / "mastitis_yolo26m_best.pt",
        "path_in_repo": "mastitis/mastitis_yolo26m_best.pt",
        "desc": "YOLO26m Mastitis Detection Best",
    },
    {
        "local_path": WORKSPACE_ROOT / "models" / "mastitis" / "mastitis_yolov8n_best.pt",
        "path_in_repo": "mastitis/mastitis_yolov8n_best.pt",
        "desc": "YOLOv8n Mastitis Detection Best",
    },
    # 4. Hành vi bò (Behavior)
    {
        "local_path": WORKSPACE_ROOT / "models" / "stage4" / "behavior_best.pt",
        "fallback_path": WORKSPACE_ROOT / "runs" / "behavior" / "train-cow-behavior-v1-yolo26s-2" / "weights" / "best.pt",
        "path_in_repo": "behavior/cow_behavior_v1_best.pt",
        "desc": "Cow Behavior YOLO26s Best",
    },
    # 5. Pose v8.8.3 & v8.8.2 Master (Ước lượng dáng điệu 16 điểm)
    {
        "local_path": WORKSPACE_ROOT / "models" / "pose" / "yolo26m-pose-v8.8.3-master.pt",
        "fallback_path": WORKSPACE_ROOT / "runs" / "pose" / "train-stage3-v8.8.3-yolo26m-pose-master" / "weights" / "best.pt",
        "path_in_repo": "pose/stage3_v8_8_3_yolo26m_pose_best.pt",
        "desc": "YOLO26m Cow Pose 16-kpt v8.8.3 Master",
    },
    {
        "local_path": WORKSPACE_ROOT / "models" / "pose" / "yolo26m-pose-v8.8.2-master.pt",
        "fallback_path": WORKSPACE_ROOT / "runs" / "pose" / "train-stage3-v8.8.2-yolo26m-pose-master" / "weights" / "best.pt",
        "path_in_repo": "pose/stage3_v8_8_2_yolo26m_pose_best.pt",
        "desc": "YOLO26m Cow Pose 16-kpt v8.8.2 Master",
    },
    {
        "local_path": WORKSPACE_ROOT / "models" / "pose" / "yolo26x-pose-v8.8-ultra-640.pt",
        "fallback_path": WORKSPACE_ROOT / "runs" / "pose" / "runs" / "pose" / "train-stage3-v8.8-yolo26x-pose-master-s1-640" / "weights" / "best.pt",
        "path_in_repo": "pose/stage3_v8_8_yolo26x_pose_best.pt",
        "desc": "YOLO26x Cow Pose v8.8 Master",
    },
    # 6. Phân tích sức khỏe & Dáng đi (Stage 4 Reference)
    {
        "local_path": WORKSPACE_ROOT / "models" / "stage4" / "lameness_baseline.json",
        "path_in_repo": "health/lameness_baseline.json",
        "desc": "Lameness Baseline Reference JSON",
    },
    {
        "local_path": WORKSPACE_ROOT / "models" / "stage4" / "lameness_binary_reference17.json",
        "path_in_repo": "health/lameness_binary_reference17.json",
        "desc": "Lameness Binary Reference JSON",
    },
    {
        "local_path": WORKSPACE_ROOT / "models" / "stage4" / "lameness_ordinal_reference17.json",
        "path_in_repo": "health/lameness_ordinal_reference17.json",
        "desc": "Lameness Ordinal Reference JSON",
    },
    # 7. Pretrained Models
    {
        "local_path": WORKSPACE_ROOT / "models" / "pretrained" / "yolo26n-seg.pt",
        "path_in_repo": "pretrained/yolo26n-seg.pt",
        "desc": "YOLO26n Segmentation Pretrained",
    },
    {
        "local_path": WORKSPACE_ROOT / "models" / "pretrained" / "yolo26s-seg.pt",
        "path_in_repo": "pretrained/yolo26s-seg.pt",
        "desc": "YOLO26s Segmentation Pretrained",
    },
    {
        "local_path": WORKSPACE_ROOT / "models" / "pretrained" / "yolo26m-seg.pt",
        "path_in_repo": "pretrained/yolo26m-seg.pt",
        "desc": "YOLO26m Segmentation Pretrained",
    },
    # 8. TensorRT Engines
    {
        "local_path": WORKSPACE_ROOT / "models" / "pretrained" / "yolo26n-seg.engine",
        "path_in_repo": "tensorrt/yolo26n-seg.engine",
        "desc": "TensorRT YOLO26n Segmentation Engine",
    },
    {
        "local_path": WORKSPACE_ROOT / "models" / "pretrained" / "yolo26s-seg.engine",
        "path_in_repo": "tensorrt/yolo26s-seg.engine",
        "desc": "TensorRT YOLO26s Segmentation Engine",
    },
    {
        "local_path": WORKSPACE_ROOT / "models" / "pretrained" / "yolo26m-seg.engine",
        "path_in_repo": "tensorrt/yolo26m-seg.engine",
        "desc": "TensorRT YOLO26m Segmentation Engine",
    },
]


def main():
    parser = argparse.ArgumentParser(description="Upload Cow Monitoring Models to Hugging Face Private Repo")
    parser.add_argument("--repo-id", type=str, default="voliber/cow-monitoring-models", help="Tên repo trên Hugging Face (ví dụ: voliber/cow-monitoring-models)")
    parser.add_argument("--token", type=str, default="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", help="Hugging Face User Access Token (quyền write)")
    parser.add_argument("--include-all-runs", action="store_true", help="Nếu bật, sẽ tải toàn bộ thư mục runs/ (~14GB)")
    parser.add_argument("--public", action="store_true", help="Để repo công khai (mặc định luôn luôn là Private)")

    args = parser.parse_args()

    token = args.token or os.environ.get("HF_TOKEN")
    api = HfApi(token=token)

    # Đảm bảo repo tồn tại ở chế độ Private
    is_private = not args.public
    print(f"[*] Kiểm tra / Khởi tạo repository: {args.repo_id} (Chế độ Private: {is_private})...")
    try:
        create_repo(
            repo_id=args.repo_id,
            repo_type="model",
            private=is_private,
            exist_ok=True,
            token=token,
        )
        print(f"[+] Repository '{args.repo_id}' đã sẵn sàng (Private: {is_private}).\n")
    except Exception as e:
        print(f"[!] Lỗi khi khởi tạo repo: {e}")
        print("Gợi ý: Kiểm tra xem Token có quyền 'write' không, hoặc tài khoản đã đăng nhập đúng chưa.")
        sys.exit(1)

    # 1. Tải danh sách các model cốt lõi
    print("=" * 70)
    print("🚀 BẮT ĐẦU TẢI CÁC MODEL CHÍNH (CORE MODELS) LÊN HUGGING FACE")
    print("=" * 70)

    uploaded_count = 0
    for item in CORE_MODELS:
        local_file = item["local_path"]
        if not local_file.exists() and "fallback_path" in item:
            local_file = item["fallback_path"]

        if not local_file.exists():
            print(f"[-] Bỏ qua (không tìm thấy file): {item['desc']} -> {local_file.name}")
            continue

        size_mb = local_file.stat().st_size / (1024 * 1024)
        print(f"[*] Đang tải lên: {item['desc']} ({size_mb:.2f} MB)")
        print(f"    File nguồn: {local_file}")
        print(f"    Vị trí repo: {item['path_in_repo']}")

        try:
            api.upload_file(
                path_or_fileobj=str(local_file),
                path_in_repo=item["path_in_repo"],
                repo_id=args.repo_id,
                repo_type="model",
                commit_message=f"feat: Upload {item['desc']}",
            )
            print(f"    -> [THÀNH CÔNG] Đã tải lên '{item['path_in_repo']}'.\n")
            uploaded_count += 1
        except Exception as err:
            print(f"    -> [LỖI]: {err}\n")

    # 2. Nếu người dùng yêu cầu tải toàn bộ thư mục runs/
    if args.include_all_runs:
        runs_dir = WORKSPACE_ROOT / "runs"
        if runs_dir.exists():
            print("=" * 70)
            print("🚀 TẢI TOÀN BỘ THƯ MỤC RUNS/ LÊN HUGGING FACE (KHOẢNG 14GB)")
            print("=" * 70)
            try:
                api.upload_folder(
                    folder_path=str(runs_dir),
                    path_in_repo="runs",
                    repo_id=args.repo_id,
                    repo_type="model",
                    commit_message="feat: Upload full training runs and intermediate checkpoints",
                )
                print("[+] Đã tải toàn bộ thư mục runs/ thành công!")
            except Exception as err:
                print(f"[!] Lỗi khi tải thư mục runs/: {err}")

    print("=" * 70)
    print(f"🎉 HOÀN TẤT! Đã đồng bộ {uploaded_count} model quan trọng lên Hugging Face.")
    print(f"🔗 Link Repo của anh/chị: https://huggingface.co/{args.repo_id}")
    print("=" * 70)


if __name__ == "__main__":
    main()
