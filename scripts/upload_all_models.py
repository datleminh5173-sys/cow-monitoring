"""
Script đồng bộ TOÀN BỘ mô hình (models/ và runs/) lên Hugging Face Private Repository.
Hỗ trợ:
- Tải toàn bộ thư mục models/ (pretrained, onnx, engine, pt, json, yaml)
- Tải toàn bộ các checkpoint (best.pt, last.pt) từ tất cả các lần huấn luyện trong runs/
- Tùy chọn tải cả các epoch trung gian (epoch0.pt, epoch5.pt, ...)
"""

import argparse
import os
import sys
from pathlib import Path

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


def get_all_model_files(include_epochs=False):
    """Tìm tất cả các file mô hình cần tải lên."""
    files_to_upload = []

    # 1. Toàn bộ file trong models/
    models_dir = WORKSPACE_ROOT / "models"
    if models_dir.exists():
        for p in models_dir.rglob("*"):
            if p.is_file() and p.suffix.lower() in [".pt", ".onnx", ".engine", ".json", ".yaml", ".yml", ".pkl"]:
                rel_path = p.relative_to(WORKSPACE_ROOT)
                files_to_upload.append({
                    "local_path": p,
                    "repo_path": str(rel_path).replace("\\", "/"),
                    "size_mb": p.stat().st_size / (1024 * 1024),
                    "category": "models"
                })

    # 2. Toàn bộ file trong runs/ (best.pt, last.pt, onnx, engine, json...)
    runs_dir = WORKSPACE_ROOT / "runs"
    if runs_dir.exists():
        for p in runs_dir.rglob("*"):
            if p.is_file() and p.suffix.lower() in [".pt", ".onnx", ".engine", ".json"]:
                is_epoch = "epoch" in p.name.lower()
                if is_epoch and not include_epochs:
                    continue

                rel_path = p.relative_to(WORKSPACE_ROOT)
                files_to_upload.append({
                    "local_path": p,
                    "repo_path": str(rel_path).replace("\\", "/"),
                    "size_mb": p.stat().st_size / (1024 * 1024),
                    "category": "runs"
                })

    # 3. File mô hình ở thư mục gốc (nếu có)
    for p in WORKSPACE_ROOT.glob("*.pt"):
        if p.is_file():
            rel_path = p.name
            files_to_upload.append({
                "local_path": p,
                "repo_path": str(rel_path).replace("\\", "/"),
                "size_mb": p.stat().st_size / (1024 * 1024),
                "category": "root"
            })

    return files_to_upload


def main():
    parser = argparse.ArgumentParser(description="Upload ALL models to Hugging Face Private Repository")
    parser.add_argument("--repo-id", type=str, default="voliber/cow-monitoring-models", help="Tên repo trên Hugging Face")
    parser.add_argument("--token", type=str, default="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", help="HF Access Token")
    parser.add_argument("--include-epochs", action="store_true", help="Tải cả các checkpoint trung gian (epoch0.pt, epoch5.pt...)")
    parser.add_argument("--public", action="store_true", help="Để repo public (mặc định luôn luôn Private)")

    args = parser.parse_args()
    token = args.token or os.environ.get("HF_TOKEN")
    api = HfApi(token=token)

    is_private = not args.public
    print(f"[*] Kiểm tra / Khởi tạo repository: {args.repo_id} (Private: {is_private})...")
    create_repo(
        repo_id=args.repo_id,
        repo_type="model",
        private=is_private,
        exist_ok=True,
        token=token,
    )

    print("[*] Đang kiểm tra danh sách file hiện có trên repo để tránh tải lại...")
    try:
        existing_files = set(api.list_repo_files(repo_id=args.repo_id, repo_type="model"))
    except Exception as e:
        print(f"[!] Không thể lấy danh sách file: {e}")
        existing_files = set()

    files = get_all_model_files(include_epochs=args.include_epochs)
    total_size_mb = sum(f["size_mb"] for f in files)
    total_size_gb = total_size_mb / 1024

    print("=" * 75)
    print(f"📦 TỔNG SỐ FILE CẦN ĐỒNG BỘ: {len(files)} files (~{total_size_gb:.2f} GB)")
    print(f"   - Thư mục models/: {sum(1 for f in files if f['category'] == 'models')} files")
    print(f"   - Thư mục runs/  : {sum(1 for f in files if f['category'] == 'runs')} files")
    print("=" * 75)

    success_count = 0
    skipped_count = 0

    for idx, item in enumerate(files, 1):
        local_p = item["local_path"]
        repo_p = item["repo_path"]
        size_mb = item["size_mb"]

        if repo_p in existing_files:
            print(f"[{idx}/{len(files)}] [ĐÃ CÓ] Bỏ qua: {repo_p} ({size_mb:.2f} MB)")
            skipped_count += 1
            continue

        print(f"[{idx}/{len(files)}] [TẢI LÊN] {repo_p} ({size_mb:.2f} MB)...")
        try:
            api.upload_file(
                path_or_fileobj=str(local_p),
                path_in_repo=repo_p,
                repo_id=args.repo_id,
                repo_type="model",
                commit_message=f"feat: Upload {repo_p}",
            )
            print(f"    -> [THÀNH CÔNG]")
            success_count += 1
        except Exception as err:
            print(f"    -> [LỖI]: {err}")

    print("=" * 75)
    print(f"🎉 HOÀN TẤT ĐỒNG BỘ TOÀN BỘ MODEL!")
    print(f"   - Đã tải mới: {success_count} files")
    print(f"   - Đã có sẵn : {skipped_count} files")
    print(f"🔗 Link Repo: https://huggingface.co/{args.repo_id}")
    print("=" * 75)


if __name__ == "__main__":
    main()
