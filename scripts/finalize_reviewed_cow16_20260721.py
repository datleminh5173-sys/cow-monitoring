"""Promote the visually reviewed, nonduplicate cow16 additions into Stage 3."""

from __future__ import annotations

import hashlib
import json
import shutil
from pathlib import Path

import imagehash
from PIL import Image


WORKSPACE = Path(__file__).resolve().parents[1]
OUTPUT = WORKSPACE / "scratch/rejected_auto_pose_cow16_new_verified_20260722"
ACTIVE_EXISTING = WORKSPACE / "data/active/stage3_expanded/images"

VIDEO_ROOT = WORKSPACE / "data/sources/stage3_pose_external/cow16_video_verified_new"
WEB_ROOT = WORKSPACE / "data/sources/stage3_pose_external/cow16_afnanamin_new/verified"
CBVD_ROOT = WORKSPACE / "data/sources/stage3_pose_external/cow16_cbvd5_verified_new"

VIDEO_KEEP = [
    "cow16vid_external_lame_005_00000046_a1f259b6f8.jpg",
    "cow16vid_external_lame_013_00000150_9236eb3cd8.jpg",
    "cow16vid_external_lame_019_00000034_f341f1a193.jpg",
    "cow16vid_external_lame_019_00000062_6b1f0855d9.jpg",
    "cow16vid_external_lame_019_00000089_412547d64f.jpg",
    "cow16vid_external_lame_021_00000128_92392aa328.jpg",
    "cow16vid_external_lame_021_00000164_4b355356df.jpg",
    "cow16vid_external_lame_021_00000237_0cdd4cd25d.jpg",
    "cow16vid_external_normal_003_00000019_e37dfd88fd.jpg",
    "cow16vid_external_normal_004_00000066_7f0a839679.jpg",
    "cow16vid_external_normal_004_00000111_3d4958bbba.jpg",
    "cow16vid_external_normal_006_00000085_3bb9edb0e5.jpg",
    "cow16vid_external_normal_012_00000018_fa1dea8121.jpg",
    "cow16vid_external_normal_012_00000078_111e1b7544.jpg",
    "cow16vid_external_normal_012_00000102_283271d617.jpg",
]

WEB_KEEP = [
    "cow16web_afnanamin_left_00000056_8ff30f47e2dd.jpg",
    "cow16web_afnanamin_left_00000217_3a4105929baf.jpg",
    "cow16web_afnanamin_left_00000248_5fac8da50b5a.jpg",
    "cow16web_afnanamin_right_00000019_cba8bc036afe.jpg",
    "cow16web_afnanamin_right_00000132_d05d64b35753.jpg",
    "cow16web_afnanamin_right_00000196_d3a4b234eb26.jpg",
]

CBVD_KEEP = [
    "cow16vid_cbvd5_base__191__f63b79dfaf92_00000125_d00_3ce2bc2798.jpg",
    "cow16vid_cbvd5_base__234__c6c26ced2989_00000125_d00_e77a86738c.jpg",
    "cow16vid_cbvd5_base__244__9fb6ba0f0880_00000125_d00_db6285c749.jpg",
    "cow16vid_cbvd5_base__341__7a9dc0344934_00000125_d00_b737659508.jpg",
    "cow16vid_cbvd5_base__342__1e2765228c1c_00000125_d00_911c626039.jpg",
    "cow16vid_cbvd5_base__351__13f145a7ddc7_00000125_d00_b25c75bf7a.jpg",
    "cow16vid_cbvd5_base__356__9aa439b54018_00000125_d00_0e4710eb72.jpg",
    "cow16vid_cbvd5_base__535__d61c18ae91d7_00000125_d00_1929a8d26f.jpg",
    "cow16vid_cbvd5_base__570__88d8823c238a_00000125_d00_690556f9e6.jpg",
    "cow16vid_cbvd5_base__580__ddf9d919b0ca_00000125_d00_12c1bb4755.jpg",
    "cow16vid_cbvd5_base__587__9eccd7002269_00000125_d00_e471655e81.jpg",
    "cow16vid_cbvd5_base__596__2853c6e4ea10_00000125_d00_fe93f56b87.jpg",
    "cow16vid_cbvd5_base__615__292502f49f5a_00000125_d00_95b3d19f69.jpg",
    "cow16vid_cbvd5_base__643__a138e7895f50_00000125_d01_2cbef66b0b.jpg",
    "cow16vid_cbvd5_base__661__b3c5e93335d0_00000125_d00_c8da0c55e2.jpg",
    "cow16vid_cbvd5_base__666__3db17567ac33_00000125_d00_608c6a9d9d.jpg",
    "cow16vid_cbvd5_base__667__0191deda725e_00000125_d00_ee717c4602.jpg",
    "cow16vid_cbvd5_base__674__17600c290c32_00000125_d00_b28020538e.jpg",
    "cow16vid_cbvd5_base__689__b2f08964084d_00000125_d00_352274ef86.jpg",
]


def validate_label(path: Path) -> None:
    lines = [line for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    if len(lines) != 1:
        raise ValueError(f"Expected one cow label in {path}, got {len(lines)}")
    values = lines[0].split()
    if len(values) != 53:
        raise ValueError(f"Expected 53 YOLO-pose columns (16 keypoints) in {path}, got {len(values)}")
    if values[0] != "0":
        raise ValueError(f"Unexpected class in {path}")
    numbers = [float(value) for value in values[1:]]
    if any(value < 0 or value > 1 for value in numbers[:4]):
        raise ValueError(f"Invalid bounding box in {path}")
    for index in range(16):
        x, y, visibility = numbers[4 + index * 3 : 7 + index * 3]
        if visibility not in (0, 1, 2):
            raise ValueError(f"Invalid visibility in {path}")
        if visibility and not (0 <= x <= 1 and 0 <= y <= 1):
            raise ValueError(f"Invalid keypoint coordinate in {path}")


def load_hashes(root: Path) -> list[imagehash.ImageHash]:
    hashes = []
    for path in root.rglob("*"):
        if path.suffix.lower() not in {".jpg", ".jpeg", ".png"}:
            continue
        with Image.open(path) as image:
            hashes.append(imagehash.phash(image.convert("RGB")))
    return hashes


def main() -> None:
    if OUTPUT.exists():
        resolved, workspace = OUTPUT.resolve(), WORKSPACE.resolve()
        if workspace not in resolved.parents:
            raise RuntimeError(f"Refusing to replace output outside workspace: {resolved}")
        shutil.rmtree(resolved)
    for split in ("train", "val"):
        (OUTPUT / "images" / split).mkdir(parents=True)
        (OUTPUT / "labels" / split).mkdir(parents=True)

    existing_hashes = load_hashes(ACTIVE_EXISTING)
    promoted_hashes: list[imagehash.ImageHash] = []
    selected = [(VIDEO_ROOT, name, "cattle_lameness_video") for name in VIDEO_KEEP]
    selected += [(WEB_ROOT, name, "afnanamin_cow_images") for name in WEB_KEEP]
    selected += [(CBVD_ROOT, name, "cbvd5") for name in CBVD_KEEP]
    records = []
    for index, (root, name, source) in enumerate(selected):
        image_path = root / "images" / name
        label_path = root / "labels" / f"{Path(name).stem}.txt"
        if not image_path.exists() or not label_path.exists():
            raise FileNotFoundError(image_path if not image_path.exists() else label_path)
        validate_label(label_path)
        with Image.open(image_path) as image:
            value = imagehash.phash(image.convert("RGB"))
        closest_existing = int(min(value - known for known in existing_hashes))
        closest_new = int(min((value - known for known in promoted_hashes), default=64))
        if closest_existing <= 4 or closest_new <= 4:
            raise ValueError(f"Near duplicate rejected: {name}, existing={closest_existing}, new={closest_new}")
        promoted_hashes.append(value)
        # Stable 80/20 split independent of filesystem order.
        bucket = int(hashlib.sha256(name.encode()).hexdigest()[:8], 16) % 5
        split = "val" if bucket == 0 else "train"
        shutil.copy2(image_path, OUTPUT / "images" / split / name)
        shutil.copy2(label_path, OUTPUT / "labels" / split / label_path.name)
        records.append(
            {
                "file": name,
                "split": split,
                "source": source,
                "phash": str(value),
                "min_phash_distance_to_existing": closest_existing,
                "min_phash_distance_to_new": closest_new,
                "review": "visual overlay reviewed; all 16 indexed points inspected",
            }
        )

    (OUTPUT / "data.yaml").write_text(
        "path: " + OUTPUT.as_posix() + "\n"
        "train: images/train\n"
        "val: images/val\n"
        "kpt_shape: [16, 3]\n"
        "flip_idx: [0, 1, 2, 6, 7, 8, 3, 4, 5, 9, 13, 14, 15, 10, 11, 12]\n"
        "names:\n  0: cow\n",
        encoding="utf-8",
    )
    summary = {
        "dataset": "cow16_new_verified_20260721",
        "stage": 3,
        "net_new_images": len(records),
        "net_new_instances": len(records),
        "train_images": sum(record["split"] == "train" for record in records),
        "val_images": sum(record["split"] == "val" for record in records),
        "label_format": "YOLO pose, exactly 16 keypoints / 53 columns per instance",
        "dedup": "SHA-256 source dedup plus pHash distance >= 5 against cow16_mount and within additions",
        "annotation": "cow16 model-assisted prelabel followed by visual overlay review; ambiguous/occluded/watermarked/multi-cow candidates rejected",
        "sources": [
            {
                "name": "CattleLameness",
                "url": "https://github.com/fahimsohan/CattleLameness",
                "usage_note": "Upstream states research/education use; derived from public YouTube clips.",
            },
            {
                "name": "Cow Images",
                "url": "https://www.kaggle.com/datasets/afnanamin/cow-images",
                "usage_note": "Kaggle dataset license is unspecified; watermarked candidates were excluded.",
            },
            {
                "name": "CBVD-5",
                "url": "https://www.kaggle.com/datasets/fandaoerji/cbvd-5cow-behavior-video-dataset",
                "usage_note": "Kaggle source is CC0; isolated single-cow crops only.",
            },
        ],
        "items": records,
    }
    (OUTPUT / "source.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps({key: value for key, value in summary.items() if key != "items"}, indent=2))


if __name__ == "__main__":
    main()

