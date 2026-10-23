"""
Web-based 17-Keypoint Manual & AI-Assisted Annotator Server for Stage 1 Dataset.
Serves an interactive HTML5 Canvas web application at http://127.0.0.1:8000.
"""

import os
import json
import time
import urllib.parse
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
import sys

# Windows UTF-8 console output
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

_file_path = Path(__file__).resolve()
WORKSPACE = _file_path.parent
for _p in _file_path.parents:
    if (_p / "scripts/annotation_tool_web_static").exists() or (_p / "pyproject.toml").exists():
        WORKSPACE = _p
        break

STATIC_DIR = WORKSPACE / "scripts/annotation_tool_web_static"
def find_best_pose_model():
    env_model = os.environ.get("COW_POSE_MODEL")
    if env_model and Path(env_model).exists():
        return Path(env_model)
    
    # 1. Dynamically scan all trained pose runs, picking the newest by file modification time
    discovered = []
    pose_root = WORKSPACE / "runs/pose"
    if pose_root.exists():
        for p in pose_root.rglob("*.pt"):
            if p.is_file() and p.name in ("best.pt", "last.pt"):
                try:
                    discovered.append((p.stat().st_mtime, p))
                except Exception:
                    pass
    
    if discovered:
        # Sort newest modified first
        discovered.sort(key=lambda x: x[0], reverse=True)
        # Prefer best.pt if multiple from latest run
        for _, path in discovered:
            if path.name == "best.pt":
                return path
        return discovered[0][1]

    # Fallbacks
    for fb in [WORKSPACE / "yolo26l-pose.pt", WORKSPACE / "models/pretrained/yolo26m-pose.pt"]:
        if fb.exists():
            return fb
            
    return WORKSPACE / "yolo26l-pose.pt"

MODEL_WEIGHTS = find_best_pose_model()
AI_SOURCE = "ai_pose"

DATASETS = {
    "hard_poses_review": {
        "name": "Hard Poses Review",
        "root": WORKSPACE / "data/active/hard_poses_review",
        "splits": ["bo_dung_doc", "bo_nam", "tu_the_phuc_tap_occluded"],
        "display_names": {
            "bo_dung_doc": "BÒ ĐỨNG DỌC",
            "bo_nam": "BÒ NẰM",
            "tu_the_phuc_tap_occluded": "TƯ THẾ PHỨC TẠP"
        }
    },
    "healthycows": {
        "name": "Healthy Cows (515 ảnh)",
        "root": Path(r"C:\Users\ADMIN\Downloads\archive\healthycows"),
        "splits": ["all"],
        "display_names": {
            "all": "TẤT CẢ (515 ảnh)"
        }
    },
    "cow_v1i_yolo26": {
        "name": "Cow YOLO26 v1i (130 ảnh)",
        "root": Path(r"C:\Users\ADMIN\Downloads\cow.v1i.yolo26"),
        "splits": ["train", "valid", "test"],
        "display_names": {
            "train": "TRAIN (91 ảnh)",
            "valid": "VALID (26 ảnh)",
            "test": "TEST (13 ảnh)"
        }
    },
    "bovinos": {
        "name": "Bovinos Cattle (4,972 ảnh)",
        "root": WORKSPACE / "data/sources/bovinos",
        "splits": ["train", "valid", "test"],
        "display_names": {
            "train": "TRAIN (3,948 ảnh)",
            "valid": "VALID (680 ảnh)",
            "test": "TEST (344 ảnh)"
        }
    },
    "stage1_v7": {
        "name": "Stage 1 v7",
        "root": WORKSPACE / "data/active/stage1_v7",
        "splits": ["train", "val", "test"],
        "display_names": {
            "train": "TRAIN",
            "val": "VAL",
            "test": "TEST"
        }
    },
    "zenodo_5min_frames": {
        "name": "Zenodo Barn - 5 phút (72 ảnh cần chấm)",
        "root": WORKSPACE / "data/active/zenodo_5min_frames",
        "splits": ["train"],
        "display_names": {
            "train": "ZENODO 5 PHÚT"
        }
    },
    "stage3_livestock18": {
        "name": "Stage 3 - Livestock 18 (888 ảnh)",
        "root": WORKSPACE / "data/active/stage3/cow18_livestock",
        "splits": ["train", "val", "test"],
        "display_names": {
            "train": "TRAIN",
            "val": "VAL",
            "test": "TEST"
        }
    },
    "stage3_ap10k": {
        "name": "Stage 3 - AP-10K (200 ảnh)",
        "root": WORKSPACE / "data/active/stage3/cow17_ap10k",
        "splits": ["train", "val", "test"],
        "display_names": {
            "train": "TRAIN",
            "val": "VAL",
            "test": "TEST"
        }
    },
    "stage3_animalpose": {
        "name": "Stage 3 - AnimalPose (199 ảnh)",
        "root": WORKSPACE / "data/active/stage3/cow20_animalpose",
        "splits": ["train", "val", "test"],
        "display_names": {
            "train": "TRAIN",
            "val": "VAL",
            "test": "TEST"
        }
    },
    "stage3_8calves_pm": {
        "name": "Stage 3 - 8 Calves PMFeed (365 ảnh)",
        "root": WORKSPACE / "data/sources/8_calves",
        "splits": ["pmfeed"],
        "display_names": {
            "pmfeed": "PMFEED"
        }
    },
    "stage3_8calves_am": {
        "name": "Stage 3 - 8 Calves AMFeed (500 ảnh)",
        "root": WORKSPACE / "data/sources/8_calves",
        "splits": ["amfeed"],
        "display_names": {
            "amfeed": "AMFEED"
        }
    },
    "xgain_pasture": {
        "name": "X-Gain Pasture Livestock (1,662 ảnh)",
        "root": WORKSPACE / "data/sources/xgain_pasture_behaviour/WP5_T5.7_Livestock images_and labels_EVILVO_dataset",
        "splits": [
            "0336cc60-6e86-11ee-adf1-1d25dc60b44f",
            "2351d4a0-4c89-11ee-8857-1583b5f727b2",
            "35248710-7176-11ee-94b0-d5eb00945fca",
            "47252320-743c-11ee-82cf-8984dd374f4a",
            "a2792500-6e88-11ee-b0e3-d74618e11eb9",
            "cc5473d0-53ca-11ee-b7d8-c52a03155fa6",
            "d3415010-6e86-11ee-8447-6fefd69b8dcb",
            "d492a7e0-6e89-11ee-b0e3-d74618e11eb9",
            "e1d978d0-7275-11ee-b5a6-d3e47629944e",
            "fb117020-53c9-11ee-ab81-6dbbe3791c0b"
        ],
        "display_names": {
            "0336cc60-6e86-11ee-adf1-1d25dc60b44f": "Cam 01 (13 ảnh)",
            "2351d4a0-4c89-11ee-8857-1583b5f727b2": "Cam 02 (60 ảnh)",
            "35248710-7176-11ee-94b0-d5eb00945fca": "Cam 03 (80 ảnh)",
            "47252320-743c-11ee-82cf-8984dd374f4a": "Cam 04 (524 ảnh)",
            "a2792500-6e88-11ee-b0e3-d74618e11eb9": "Cam 05 (51 ảnh)",
            "cc5473d0-53ca-11ee-b7d8-c52a03155fa6": "Cam 06 (153 ảnh)",
            "d3415010-6e86-11ee-8447-6fefd69b8dcb": "Cam 07 (48 ảnh)",
            "d492a7e0-6e89-11ee-b0e3-d74618e11eb9": "Cam 08 (176 ảnh)",
            "e1d978d0-7275-11ee-b5a6-d3e47629944e": "Cam 09 (211 ảnh)",
            "fb117020-53c9-11ee-ab81-6dbbe3791c0b": "Cam 10 (346 ảnh)"
        }
    }
}

def get_dataset_config(dataset_key):
    if dataset_key in DATASETS:
        return DATASETS[dataset_key]
    return DATASETS["hard_poses_review"]


def resolve_image_path(ds_root: Path, rel_path: str) -> Path:
    """Find the full absolute Path of an image given dataset root and relative path."""
    p_rel = Path(rel_path)
    parts = p_rel.parts

    # 1. Direct path
    candidates = [
        ds_root / rel_path,
        ds_root / "images" / rel_path,
    ]
    # 2. If rel_path is "train/xyz.jpg" -> "train/images/xyz.jpg"
    if len(parts) >= 2:
        candidates.append(ds_root / parts[0] / "images" / Path(*parts[1:]))
        candidates.append(ds_root / "images" / parts[0] / Path(*parts[1:]))
    # 3. If rel_path is flat "xyz.jpg" -> check root or images/
    elif len(parts) == 1:
        candidates.append(ds_root / parts[0])
        candidates.append(ds_root / "images" / parts[0])

    for c in candidates:
        if c.exists() and c.is_file():
            return c

    # Fallback to WORKSPACE / rel_path
    if (WORKSPACE / rel_path).exists():
        return WORKSPACE / rel_path

    return candidates[0]


def resolve_label_path(ds_root: Path, rel_path: str, for_write: bool = False) -> Path:
    """Find or create the full Path of a label file corresponding to an image."""
    img_path = Path(rel_path)
    stem = img_path.stem
    parts = img_path.parts

    # If reading, check all existing candidates
    if not for_write:
        candidates = [
            ds_root / "labels" / img_path.parent / f"{stem}.txt",
            ds_root / img_path.parent / "labels" / f"{stem}.txt",
            ds_root / img_path.parent / f"{stem}.txt",
            ds_root / "labels" / f"{stem}.txt",
            ds_root / f"{stem}.txt"
        ]
        if len(parts) >= 2:
            candidates.append(ds_root / parts[0] / "labels" / f"{stem}.txt")

        for c in candidates:
            if c.exists() and c.is_file():
                return c

    # If writing or creating
    if len(parts) >= 2 and (ds_root / parts[0] / "labels").exists():
        target_dir = ds_root / parts[0] / "labels"
    elif (ds_root / "labels").exists():
        if img_path.parent != Path("."):
            target_dir = ds_root / "labels" / img_path.parent
        else:
            target_dir = ds_root / "labels"
    elif (ds_root / img_path.parent).exists() and img_path.parent != Path("."):
        target_dir = ds_root / img_path.parent / "labels" if (ds_root / img_path.parent / "images").exists() else ds_root / img_path.parent
    else:
        target_dir = ds_root / "labels"

    target_dir.mkdir(parents=True, exist_ok=True)
    return target_dir / f"{stem}.txt"


def resolve_detect_label_path(ds_root: Path, rel_path: str, for_write: bool = False) -> Path:
    """Find or create the full Path of a detect label file corresponding to an image."""
    img_path = Path(rel_path)
    stem = img_path.stem
    parts = img_path.parts

    # If reading, check all existing candidates
    if not for_write:
        candidates = [
            ds_root / "labels_detect" / img_path.parent / f"{stem}.txt",
            ds_root / img_path.parent / "labels_detect" / f"{stem}.txt",
            ds_root / "labels_detect" / f"{stem}.txt",
        ]
        if len(parts) >= 2:
            candidates.append(ds_root / parts[0] / "labels_detect" / f"{stem}.txt")

        for c in candidates:
            if c.exists() and c.is_file():
                return c

    # If writing or creating
    if len(parts) >= 2 and (ds_root / parts[0] / "labels_detect").exists():
        target_dir = ds_root / parts[0] / "labels_detect"
    elif len(parts) >= 2 and (ds_root / parts[0] / "labels").exists():
        target_dir = ds_root / parts[0] / "labels_detect"
    elif (ds_root / "labels_detect").exists():
        if img_path.parent != Path("."):
            target_dir = ds_root / "labels_detect" / img_path.parent
        else:
            target_dir = ds_root / "labels_detect"
    elif (ds_root / "labels").exists():
        if img_path.parent != Path("."):
            target_dir = ds_root / "labels_detect" / img_path.parent
        else:
            target_dir = ds_root / "labels_detect"
    elif (ds_root / img_path.parent).exists() and img_path.parent != Path("."):
        target_dir = ds_root / img_path.parent / "labels_detect"
    else:
        target_dir = ds_root / "labels_detect"

    target_dir.mkdir(parents=True, exist_ok=True)
    return target_dir / f"{stem}.txt"


def box_iou(box1, box2):
    x1_a, y1_a = box1[0] - box1[2] / 2.0, box1[1] - box1[3] / 2.0
    x2_a, y2_a = box1[0] + box1[2] / 2.0, box1[1] + box1[3] / 2.0
    
    x1_b, y1_b = box2[0] - box2[2] / 2.0, box2[1] - box2[3] / 2.0
    x2_b, y2_b = box2[0] + box2[2] / 2.0, box2[1] + box2[3] / 2.0
    
    inter_x1 = max(x1_a, x1_b)
    inter_y1 = max(y1_a, y1_b)
    inter_x2 = min(x2_a, x2_b)
    inter_y2 = min(y2_a, y2_b)
    
    inter_w = max(0.0, inter_x2 - inter_x1)
    inter_h = max(0.0, inter_y2 - inter_y1)
    inter_area = inter_w * inter_h
    
    area_a = box1[2] * box1[3]
    area_b = box2[2] * box2[3]
    union_area = area_a + area_b - inter_area
    if union_area <= 0: return 0.0
    return inter_area / union_area

def deduplicate_instances(instances, iou_thresh=0.65):
    if len(instances) <= 1:
        return instances
    sorted_insts = sorted(instances, key=lambda inst: inst['bbox'][2] * inst['bbox'][3], reverse=True)
    kept = []
    for inst in sorted_insts:
        box = inst['bbox']
        if not any(box_iou(box, k['bbox']) >= iou_thresh for k in kept):
            kept.append(inst)
    return kept

# Lazy-loaded YOLO Pose Model
POSE_MODEL = None

def get_pose_model():
    global POSE_MODEL
    if POSE_MODEL is None and MODEL_WEIGHTS.exists():
        try:
            from ultralytics import YOLO
            print(f"[AI Model] Loading weights from {MODEL_WEIGHTS}...")
            POSE_MODEL = YOLO(str(MODEL_WEIGHTS))
            print("[AI Model] Model loaded successfully!")
        except Exception as e:
            print(f"[AI Model Error] Could not load model: {e}")
    return POSE_MODEL

STATUS_CACHE = {}

def get_annotation_status(lbl_file: Path) -> dict:
    if not lbl_file.exists():
        return {"annotated": False, "reviewed": False, "source": "none"}
    try:
        st = lbl_file.stat()
        if st.st_size == 0:
            return {"annotated": False, "reviewed": False, "source": "none"}

        cache_key = (str(lbl_file), st.st_mtime)
        if cache_key in STATUS_CACHE:
            return STATUS_CACHE[cache_key]

        content = lbl_file.read_text(encoding='utf-8', errors='ignore')
        if "# HUMAN_REVIEWED" in content:
            if "# REVISED_FROM" in content:
                res = {"annotated": True, "reviewed": True, "source": "human_revised"}
            else:
                res = {"annotated": True, "reviewed": True, "source": "human"}
        elif "# AI_PREANNOTATED" in content:
            res = {"annotated": True, "reviewed": False, "source": AI_SOURCE}
        else:
            lines = [l.strip() for l in content.splitlines() if l.strip() and not l.startswith('#')]
            has_kpts = any(len(l.split()) in (53, 56) for l in lines)
            if has_kpts:
                res = {"annotated": True, "reviewed": False, "source": "legacy"}
            else:
                res = {"annotated": False, "reviewed": False, "source": "none"}

        STATUS_CACHE[cache_key] = res
        return res
    except Exception:
        return {"annotated": False, "reviewed": False, "source": "none"}


def get_detect_annotation_status(lbl_file: Path) -> dict:
    if not lbl_file.exists():
        return {"annotated": False, "reviewed": False, "source": "none"}
    try:
        st = lbl_file.stat()
        if st.st_size == 0:
            return {"annotated": False, "reviewed": False, "source": "none"}

        cache_key = ("detect_" + str(lbl_file), st.st_mtime)
        if cache_key in STATUS_CACHE:
            return STATUS_CACHE[cache_key]

        content = lbl_file.read_text(encoding='utf-8', errors='ignore')
        lines = [l.strip() for l in content.splitlines() if l.strip() and not l.startswith('#')]
        has_boxes = any(len(l.split()) in (5, 6, 9) for l in lines)
        if has_boxes:
            res = {"annotated": True, "reviewed": True, "source": "detect"}
        else:
            res = {"annotated": False, "reviewed": False, "source": "none"}

        STATUS_CACHE[cache_key] = res
        return res
    except Exception:
        return {"annotated": False, "reviewed": False, "source": "none"}


def is_keypoint_annotated(lbl_file):
    return get_annotation_status(lbl_file)["annotated"]

def interleave_by_video(images):
    """Group images by video prefix/hash and interleave them (round-robin)
    so that consecutive images come from different video clips / camera angles.
    """
    if not images:
        return images

    from collections import defaultdict
    import re

    video_groups = defaultdict(list)
    for img in images:
        fn = img.get("filename", img["name"])
        fn_lower = fn.lower()
        if ".mp4" in fn_lower:
            prefix = fn_lower.split(".mp4")[0]
        elif ".avi" in fn_lower:
            prefix = fn_lower.split(".avi")[0]
        elif ".mov" in fn_lower:
            prefix = fn_lower.split(".mov")[0]
        else:
            # Group by 6-char hash prefix (e.g. "cow_00", "cow_01", "cow_02"...) for diverse interleaving
            prefix = fn[:6] if len(fn) >= 6 else fn

        video_groups[prefix].append(img)

    interleaved = []
    group_lists = list(video_groups.values())
    max_len = max(len(g) for g in group_lists) if group_lists else 0

    for i in range(max_len):
        for g in group_lists:
            if i < len(g):
                interleaved.append(g[i])

    return interleaved


DAILY_STATS_CACHE = {"timestamp": 0, "data": None}

def invalidate_daily_stats_cache():
    global DAILY_STATS_CACHE
    DAILY_STATS_CACHE = {"timestamp": 0, "data": None}

def get_all_datasets_daily_stats():
    now = time.time()
    if DAILY_STATS_CACHE["data"] is not None and (now - DAILY_STATS_CACHE["timestamp"]) < 30:
        return DAILY_STATS_CACHE["data"]

    search_dirs = set()
    for ds_key, ds in DATASETS.items():
        ds_root = ds["root"]
        if ds_root.exists():
            lbl_dir = ds_root / "labels"
            if lbl_dir.exists():
                search_dirs.add(lbl_dir)
            lbl_det_dir = ds_root / "labels_detect"
            if lbl_det_dir.exists():
                search_dirs.add(lbl_det_dir)
            if not lbl_dir.exists() and not lbl_det_dir.exists():
                search_dirs.add(ds_root)

    from collections import defaultdict
    daily_stats = defaultdict(lambda: {
        "date": "",
        "files": 0,
        "pose_files": 0,
        "detect_files": 0,
        "cows": 0,
        "pose_cows": 0,
        "detect_cows": 0,
        "keypoints": 0,
        "machines": defaultdict(lambda: {
            "files": 0,
            "pose_files": 0,
            "detect_files": 0,
            "cows": 0,
            "pose_cows": 0,
            "detect_cows": 0,
            "keypoints": 0
        })
    })

    machine_grand_totals = defaultdict(lambda: {
        "name": "",
        "files": 0,
        "pose_files": 0,
        "detect_files": 0,
        "cows": 0,
        "pose_cows": 0,
        "detect_cows": 0,
        "keypoints": 0,
        "last_active": "",
        "active_days": set()
    })

    seen_paths = set()

    for folder_path in search_dirs:
        if not folder_path.exists():
            continue

        for root, dirs, files in os.walk(folder_path):
            # Prune non-label subdirectories for massive speedup
            dirs[:] = [d for d in dirs if d.lower() not in ('images', '.git', '__pycache__', 'runs', 'models', 'videos', 'extracted')]
            for f in files:
                if not f.endswith('.txt') or f in ['dataset.yaml', 'classes.txt', 'readme.txt']:
                    continue
                tf_path = os.path.realpath(os.path.join(root, f))
                if tf_path in seen_paths:
                    continue
                seen_paths.add(tf_path)

                try:
                    st = os.stat(tf_path)
                    if st.st_size == 0:
                        continue

                    with open(tf_path, 'r', encoding='utf-8', errors='ignore') as fp:
                        content = fp.read()

                    if '# HUMAN_REVIEWED' not in content:
                        continue

                    date_key = time.strftime("%Y-%m-%d", time.localtime(st.st_mtime))

                    # Parse Machine / Annotator
                    annotator_name = "🖥️ Máy Chủ (Chính)"
                    for l in content.splitlines():
                        ls = l.strip()
                        if ls.startswith('# ANNOTATOR:'):
                            val = ls[len('# ANNOTATOR:'):].strip()
                            if val:
                                annotator_name = val
                        elif ls.startswith('# CLIENT_IP:') and annotator_name == "🖥️ Máy Chủ (Chính)":
                            val = ls[len('# CLIENT_IP:'):].strip()
                            if val and val not in ('127.0.0.1', '::1', 'localhost'):
                                annotator_name = f"💻 Máy ({val})"

                    cows = 0
                    pose_cows = 0
                    detect_cows = 0
                    kpts = 0
                    file_has_pose = False
                    file_has_detect = False

                    for l in content.splitlines():
                        l = l.strip()
                        if not l or l.startswith('#'):
                            continue
                        parts = l.split()
                        if len(parts) >= 53:
                            cows += 1
                            pose_cows += 1
                            file_has_pose = True
                            for k_idx in range(5, len(parts), 3):
                                if k_idx + 2 < len(parts) and float(parts[k_idx + 2]) > 0:
                                    kpts += 1
                        elif len(parts) in (5, 6):
                            cows += 1
                            detect_cows += 1
                            file_has_detect = True

                    # Classify file type
                    if file_has_pose:
                        is_pose_file = True
                        is_detect_file = False
                    elif file_has_detect or ('# DETECT_ANNOTATION_OBB' in content) or ('labels_detect' in tf_path):
                        is_pose_file = False
                        is_detect_file = True
                    else:
                        is_pose_file = True
                        is_detect_file = False

                    # Daily Aggregates
                    st_obj = daily_stats[date_key]
                    st_obj["date"] = date_key
                    st_obj["files"] += 1
                    if is_pose_file:
                        st_obj["pose_files"] += 1
                    if is_detect_file:
                        st_obj["detect_files"] += 1
                    st_obj["cows"] += cows
                    st_obj["pose_cows"] += pose_cows
                    st_obj["detect_cows"] += detect_cows
                    st_obj["keypoints"] += kpts

                    # Machine in Day
                    m_day = st_obj["machines"][annotator_name]
                    m_day["files"] += 1
                    if is_pose_file:
                        m_day["pose_files"] += 1
                    if is_detect_file:
                        m_day["detect_files"] += 1
                    m_day["cows"] += cows
                    m_day["pose_cows"] += pose_cows
                    m_day["detect_cows"] += detect_cows
                    m_day["keypoints"] += kpts

                    # Machine Grand Totals
                    m_tot = machine_grand_totals[annotator_name]
                    m_tot["name"] = annotator_name
                    m_tot["files"] += 1
                    if is_pose_file:
                        m_tot["pose_files"] += 1
                    if is_detect_file:
                        m_tot["detect_files"] += 1
                    m_tot["cows"] += cows
                    m_tot["pose_cows"] += pose_cows
                    m_tot["detect_cows"] += detect_cows
                    m_tot["keypoints"] += kpts
                    m_tot["active_days"].add(date_key)
                    if not m_tot["last_active"] or date_key > m_tot["last_active"]:
                        m_tot["last_active"] = date_key

                except Exception:
                    pass

    # Convert inner defaultdicts to regular dicts for JSON serialization
    sorted_daily = []
    for date_k in sorted(daily_stats.keys(), reverse=True):
        d_val = daily_stats[date_k]
        d_val["machines"] = dict(d_val["machines"])
        sorted_daily.append(d_val)

    # Machine Totals List sorted by files annotated descending
    sorted_machines = []
    for m_k in sorted(machine_grand_totals.keys(), key=lambda k: machine_grand_totals[k]["files"], reverse=True):
        m_obj = machine_grand_totals[m_k]
        sorted_machines.append({
            "name": m_k,
            "files": m_obj["files"],
            "pose_files": m_obj["pose_files"],
            "detect_files": m_obj["detect_files"],
            "cows": m_obj["cows"],
            "pose_cows": m_obj["pose_cows"],
            "detect_cows": m_obj["detect_cows"],
            "keypoints": m_obj["keypoints"],
            "active_days_count": len(m_obj["active_days"]),
            "last_active": m_obj["last_active"]
        })

    grand_files = sum(x["files"] for x in sorted_daily)
    grand_pose_files = sum(x["pose_files"] for x in sorted_daily)
    grand_detect_files = sum(x["detect_files"] for x in sorted_daily)
    grand_cows = sum(x["cows"] for x in sorted_daily)
    grand_pose_cows = sum(x["pose_cows"] for x in sorted_daily)
    grand_detect_cows = sum(x["detect_cows"] for x in sorted_daily)
    grand_kpts = sum(x["keypoints"] for x in sorted_daily)

    res = {
        "daily": sorted_daily,
        "machines": sorted_machines,
        "totals": {
            "files": grand_files,
            "pose_files": grand_pose_files,
            "detect_files": grand_detect_files,
            "cows": grand_cows,
            "pose_cows": grand_pose_cows,
            "detect_cows": grand_detect_cows,
            "keypoints": grand_kpts,
            "machines_count": len(sorted_machines)
        }
    }
    DAILY_STATS_CACHE["timestamp"] = now
    DAILY_STATS_CACHE["data"] = res
    return res


class AnnotationRequestHandler(BaseHTTPRequestHandler):

    def log_message(self, format, *args):
        # Suppress noisy HTTP request logging in console
        pass

    def send_json(self, data, status=200):
        try:
            body = json.dumps(data, ensure_ascii=False).encode('utf-8')
            self.send_response(status)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
            self.send_header('Pragma', 'no-cache')
            self.send_header('Expires', '0')
            self.end_headers()
            self.wfile.write(body)
        except Exception:
            pass

    def send_file_content(self, file_path, content_type):
        if not file_path.exists():
            try:
                self.send_error(404, "File Not Found")
            except Exception:
                pass
            return
        
        try:
            with open(file_path, 'rb') as f:
                data = f.read()

            self.send_response(200)
            self.send_header('Content-Type', content_type)
            self.send_header('Content-Length', str(len(data)))
            self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
            self.send_header('Pragma', 'no-cache')
            self.send_header('Expires', '0')
            self.end_headers()
            self.wfile.write(data)
        except Exception:
            pass

    def do_GET(self):
        parsed_url = urllib.parse.urlparse(self.path)
        path = parsed_url.path
        params = urllib.parse.parse_qs(parsed_url.query)

        # 1. Serve Root /
        if path == "/" or path == "/index.html":
            self.send_file_content(STATIC_DIR / "index.html", "text/html; charset=utf-8")
            return

        # 2. Serve Static Files
        if path.startswith("/static/"):
            file_name = path[len("/static/"):]
            file_path = STATIC_DIR / file_name
            ext = file_path.suffix.lower()
            content_types = {
                ".html": "text/html; charset=utf-8",
                ".css": "text/css; charset=utf-8",
                ".js": "application/javascript; charset=utf-8",
                ".json": "application/json; charset=utf-8",
                ".png": "image/png",
                ".jpg": "image/jpeg",
                ".svg": "image/svg+xml",
                ".ico": "image/x-icon"
            }
            self.send_file_content(file_path, content_types.get(ext, "application/octet-stream"))
            return

        # 3. API: List Images (Fast Optimized Scan via os.scandir & mtime Cache)
        if path == "/api/images":
            dataset_key = params.get('dataset', ['hard_poses_review'])[0]
            mode = params.get('mode', ['pose'])[0]
            ds = get_dataset_config(dataset_key)
            ds_root = ds["root"]

            split = params.get('split', ['all'])[0]
            sort_mode = params.get('sort', ['interleaved'])[0]
            all_splits = ds["splits"]
            splits_to_scan = all_splits if split == 'all' else [s for s in [split] if s in all_splits]

            images = []
            for s in splits_to_scan:
                img_dirs_to_try = [
                    ds_root / "images" / s,
                    ds_root / s / "images",
                    ds_root / s,
                ]
                if s in ("all", "default"):
                    img_dirs_to_try.extend([ds_root / "images", ds_root])

                img_dir = None
                for d in img_dirs_to_try:
                    if d.exists() and d.is_dir():
                        has_imgs = any(f.suffix.lower() in ('.jpg', '.jpeg', '.png', '.bmp', '.webp') for f in d.glob("*") if f.is_file())
                        if has_imgs:
                            img_dir = d
                            break

                if img_dir and img_dir.exists():
                    try:
                        with os.scandir(img_dir) as entries:
                            valid_files = [
                                e for e in entries
                                if e.is_file() and e.name.lower().endswith(('.jpg', '.jpeg', '.png', '.bmp', '.webp'))
                            ]
                            for entry in sorted(valid_files, key=lambda e: e.name):
                                if s not in ("all", "default"):
                                    rel_path = f"{s}/{entry.name}"
                                else:
                                    rel_path = entry.name

                                if mode == "detect":
                                    lbl_file = resolve_detect_label_path(ds_root, rel_path, for_write=False)
                                    annotation = get_detect_annotation_status(lbl_file)
                                else:
                                    lbl_file = resolve_label_path(ds_root, rel_path, for_write=False)
                                    annotation = get_annotation_status(lbl_file)

                                disp_prefix = ds["display_names"].get(s, s.upper())
                                display_name = f"[{disp_prefix}] {entry.name}" if (split == 'all' and len(all_splits) > 1) else entry.name
                                images.append({
                                    "name": display_name,
                                    "filename": entry.name,
                                    "path": rel_path,
                                    "annotated": annotation["annotated"],
                                    "reviewed": annotation["reviewed"],
                                    "source": annotation["source"]
                                })
                    except Exception as e:
                        print(f"Error scanning directory {img_dir}: {e}")

            if sort_mode == "interleaved":
                images = interleave_by_video(images)

            self.send_json({"images": images, "total": len(images)})
            return

        # 3b. API: Combined Daily Annotation Statistics
        if path == "/api/daily-stats":
            stats_data = get_all_datasets_daily_stats()
            self.send_json(stats_data)
            return

        # 3c. API: Client Machine & IP Info
        if path == "/api/client-info":
            client_ip = self.client_address[0] if hasattr(self, 'client_address') and self.client_address else '127.0.0.1'
            is_local = client_ip in ('127.0.0.1', '::1', 'localhost')
            default_name = "🖥️ Máy Chủ (Admin)" if is_local else f"💻 Máy ({client_ip})"
            self.send_json({
                "client_ip": client_ip,
                "is_localhost": is_local,
                "default_name": default_name
            })
            return

        # 4. API: Get Image File
        if path == "/api/image":
            dataset_key = params.get('dataset', ['hard_poses_review'])[0]
            ds = get_dataset_config(dataset_key)
            rel_path = params.get('path', [''])[0]
            
            full_img_path = resolve_image_path(ds["root"], rel_path)

            if not full_img_path.exists():
                self.send_error(404, "Image Not Found")
                return

            ext = full_img_path.suffix.lower()
            mime = "image/png" if ext == ".png" else "image/jpeg"
            self.send_file_content(full_img_path, mime)
            return

        # 5. API: Get Label File (Multi-Instance Support)
        if path == "/api/label":
            dataset_key = params.get('dataset', ['hard_poses_review'])[0]
            ds = get_dataset_config(dataset_key)
            rel_path = params.get('path', [''])[0]
            mode = params.get('mode', ['pose'])[0]

            if mode == "detect":
                lbl_file = resolve_detect_label_path(ds["root"], rel_path, for_write=False)
                instances = []
                annotation = get_detect_annotation_status(lbl_file)
                if lbl_file.exists() and lbl_file.stat().st_size > 0:
                    try:
                        lines = [l.strip() for l in lbl_file.read_text(encoding='utf-8').splitlines() if l.strip() and not l.startswith("#")]
                        for line in lines:
                            parts = line.split()
                            if len(parts) >= 5:
                                bbox = [float(x) for x in parts[1:5]]
                                angle = float(parts[5]) if len(parts) >= 6 else 0.0
                                instances.append({
                                    "bbox": bbox,
                                    "angle": angle,
                                    "keypoints": []
                                })
                    except Exception:
                        pass
                else:
                    # Fallback to pose bounding boxes if detect label not created yet
                    pose_file = resolve_label_path(ds["root"], rel_path, for_write=False)
                    if pose_file.exists() and pose_file.stat().st_size > 0:
                        try:
                            lines = [l.strip() for l in pose_file.read_text(encoding='utf-8').splitlines() if l.strip() and not l.startswith("#")]
                            for line in lines:
                                parts = line.split()
                                if len(parts) >= 5:
                                    bbox = [float(x) for x in parts[1:5]]
                                    instances.append({
                                        "bbox": bbox,
                                        "angle": 0.0,
                                        "keypoints": []
                                    })
                        except Exception:
                            pass

                self.send_json({
                    "has_label": len(instances) > 0,
                    "instances": instances,
                    "reviewed": annotation["reviewed"],
                    "source": annotation["source"],
                    "mode": "detect"
                })
                return

            lbl_file = resolve_label_path(ds["root"], rel_path, for_write=False)

            instances = []
            annotation = get_annotation_status(lbl_file)
            if lbl_file.exists() and lbl_file.stat().st_size > 0:
                try:
                    lines = [l.strip() for l in lbl_file.read_text(encoding='utf-8').splitlines() if l.strip() and not l.startswith("#")]
                    for line in lines:
                        parts = line.split()
                        if len(parts) in (53, 56):
                            bbox = [float(x) for x in parts[1:5]]
                            num_kpts = (len(parts) - 5) // 3
                            keypoints = []
                            for i in range(num_kpts):
                                kx = float(parts[5 + i * 3])
                                ky = float(parts[6 + i * 3])
                                kv = int(float(parts[7 + i * 3]))
                                keypoints.append({"x": kx, "y": ky, "v": kv})
                            while len(keypoints) < 17:
                                keypoints.append({"x": 0.0, "y": 0.0, "v": 0})
                            instances.append({
                                "bbox": bbox,
                                "keypoints": keypoints
                            })
                        elif len(parts) == 5:
                            bbox = [float(x) for x in parts[1:5]]
                            keypoints = [{"x": 0.0, "y": 0.0, "v": 0} for _ in range(17)]
                            instances.append({
                                "bbox": bbox,
                                "keypoints": keypoints
                            })
                except Exception as e:
                    pass

            instances = deduplicate_instances(instances)
            self.send_json({
                "has_label": len(instances) > 0,
                "instances": instances,
                "reviewed": annotation["reviewed"],
                "source": annotation["source"]
            })
            return

        self.send_error(404, "Endpoint Not Found")

    def do_POST(self):
        parsed_url = urllib.parse.urlparse(self.path)
        path = parsed_url.path

        content_length = int(self.headers.get('Content-Length', 0))
        body_data = self.rfile.read(content_length).decode('utf-8')
        data = json.loads(body_data) if body_data else {}

        # 1. API: Save Label (Multi-Instance Support)
        if path == "/api/save":
            dataset_key = data.get('dataset', 'hard_poses_review')
            ds = get_dataset_config(dataset_key)
            rel_path = data.get('path', '')
            instances = data.get('instances', [])
            source = data.get('source', 'human')
            mode = data.get('mode', 'pose')
            annotator = data.get('annotator', '').strip()
            device = data.get('device', '').strip()
            client_ip = self.client_address[0] if hasattr(self, 'client_address') and self.client_address else '127.0.0.1'

            if not annotator:
                if client_ip in ('127.0.0.1', '::1', 'localhost'):
                    annotator = "🖥️ Máy Chủ (Chính)"
                else:
                    annotator = f"💻 Máy ({client_ip})"

            machine_tag = f"# ANNOTATOR: {annotator}\n# CLIENT_IP: {client_ip}\n"

            if not rel_path:
                self.send_json({"success": False, "error": "Invalid path"}, 400)
                return

            if mode == "detect":
                lbl_file = resolve_detect_label_path(ds["root"], rel_path, for_write=True)
                rows = []
                for inst in instances:
                    bbox = inst.get('bbox', [0.5, 0.5, 0.8, 0.8])
                    angle = float(inst.get('angle', 0.0))
                    row = f"0 {bbox[0]:.6f} {bbox[1]:.6f} {bbox[2]:.6f} {bbox[3]:.6f} {angle:.2f}"
                    rows.append(row)

                if rows:
                    footer = f"# DETECT_ANNOTATION_OBB\n# HUMAN_REVIEWED\n{machine_tag}"
                    lbl_file.write_text("\n".join(rows) + "\n" + footer, encoding='utf-8')
                else:
                    if lbl_file.exists():
                        lbl_file.unlink()

                # Record audit log
                try:
                    log_dir = WORKSPACE / "data"
                    log_dir.mkdir(parents=True, exist_ok=True)
                    with open(log_dir / "annotation_machine_logs.jsonl", "a", encoding="utf-8") as f_log:
                        record = {
                            "time": time.time(),
                            "date": time.strftime("%Y-%m-%d"),
                            "dataset": dataset_key,
                            "path": rel_path,
                            "mode": "detect",
                            "instances": len(instances),
                            "keypoints": 0,
                            "annotator": annotator,
                            "client_ip": client_ip,
                            "device": device
                        }
                        f_log.write(json.dumps(record, ensure_ascii=False) + "\n")
                except Exception:
                    pass

                invalidate_daily_stats_cache()
                self.send_json({"success": True, "file": str(lbl_file), "mode": "detect", "annotator": annotator})
                return

            lbl_file = resolve_label_path(ds["root"], rel_path, for_write=True)

            rows = []
            total_kpts_in_save = 0
            for inst in instances:
                bbox = inst.get('bbox', [0.5, 0.5, 0.8, 0.8])
                keypoints = inst.get('keypoints', [])
                if len(keypoints) in (16, 17):
                    if len(keypoints) == 16:
                        keypoints = list(keypoints) + [{"x": 0.0, "y": 0.0, "v": 0}]
                    row = ["0"] + [f"{v:.6f}" for v in bbox]
                    for kpt in keypoints:
                        row.extend([f"{kpt['x']:.6f}", f"{kpt['y']:.6f}", str(int(kpt['v']))])
                        if int(kpt['v']) > 0:
                            total_kpts_in_save += 1
                    rows.append(" ".join(row))

            if rows:
                if source == AI_SOURCE:
                    footer = (
                        "# AI_PREANNOTATED_V7_POSE\n"
                        "# REVIEW_STATUS: NEEDS_HUMAN_REVIEW\n"
                        f"# MODEL: {MODEL_WEIGHTS.as_posix()}\n"
                        f"{machine_tag}"
                    )
                elif source == "human_revised":
                    footer = (
                        "# HUMAN_REVIEWED\n"
                        "# REVISED_FROM: AI_PREANNOTATED_V7_POSE\n"
                        f"{machine_tag}"
                    )
                else:
                    footer = f"# HUMAN_REVIEWED\n{machine_tag}"
                lbl_file.write_text("\n".join(rows) + "\n" + footer, encoding='utf-8')

                # Record audit log
                try:
                    log_dir = WORKSPACE / "data"
                    log_dir.mkdir(parents=True, exist_ok=True)
                    with open(log_dir / "annotation_machine_logs.jsonl", "a", encoding="utf-8") as f_log:
                        record = {
                            "time": time.time(),
                            "date": time.strftime("%Y-%m-%d"),
                            "dataset": dataset_key,
                            "path": rel_path,
                            "mode": "pose",
                            "instances": len(instances),
                            "keypoints": total_kpts_in_save,
                            "annotator": annotator,
                            "client_ip": client_ip,
                            "device": device
                        }
                        f_log.write(json.dumps(record, ensure_ascii=False) + "\n")
                except Exception:
                    pass

            else:
                if lbl_file.exists():
                    lbl_file.unlink()

            invalidate_daily_stats_cache()
            self.send_json({"success": True, "file": str(lbl_file), "annotator": annotator})
            return

        # 2. API: Auto Predict AI (Multi-Instance Support)
        if path == "/api/auto-predict":
            dataset_key = data.get('dataset', 'hard_poses_review')
            ds = get_dataset_config(dataset_key)
            rel_path = data.get('path', '')
            full_img_path = resolve_image_path(ds["root"], rel_path)

            if not full_img_path.exists():
                self.send_json({"success": False, "error": "Image not found"}, 404)
                return

            model = get_pose_model()
            if model is None:
                self.send_json({"success": False, "error": "Pose model weights not available"}, 500)
                return

            try:
                results = model(str(full_img_path), verbose=False)
                instances = []
                if len(results) > 0 and results[0].keypoints is not None and len(results[0].keypoints) > 0:
                    kpts_tensor = results[0].keypoints.xyn.cpu().numpy()
                    boxes_tensor = results[0].boxes.xywhn.cpu().numpy()

                    num_cows = len(boxes_tensor)
                    for c in range(num_cows):
                        kpt_data = kpts_tensor[c]
                        box_data = boxes_tensor[c]

                        num_kpts_detected = len(kpt_data)
                        keypoints = []
                        for i in range(min(16, num_kpts_detected)):
                            kx, ky = float(kpt_data[i][0]), float(kpt_data[i][1])
                            v = 2 if (kx > 0 or ky > 0) else 0
                            keypoints.append({"x": kx, "y": ky, "v": v})

                        # 17th point (index 16: mid_spine between point 2 and point 9)
                        if num_kpts_detected >= 17:
                            kx, ky = float(kpt_data[16][0]), float(kpt_data[16][1])
                            v = 2 if (kx > 0 or ky > 0) else 0
                            keypoints.append({"x": kx, "y": ky, "v": v})
                        else:
                            # 16-point model: interpolate point 16 between point 2 (spine) and point 9 (coccyx)
                            p2 = keypoints[2] if len(keypoints) > 2 else None
                            p9 = keypoints[9] if len(keypoints) > 9 else None
                            if p2 and p9 and p2["v"] > 0 and p9["v"] > 0:
                                kx16 = (p2["x"] + p9["x"]) / 2.0
                                ky16 = (p2["y"] + p9["y"]) / 2.0
                                keypoints.append({"x": float(kx16), "y": float(ky16), "v": 2})
                            else:
                                keypoints.append({"x": 0.0, "y": 0.0, "v": 0})

                        bbox = [float(x) for x in box_data]
                        instances.append({
                            "bbox": bbox,
                            "keypoints": keypoints
                        })

                    instances = deduplicate_instances(instances)
                    self.send_json({
                        "success": True,
                        "instances": instances,
                        "source": AI_SOURCE,
                        "model": str(MODEL_WEIGHTS)
                    })
                    return
                else:
                    self.send_json({"success": False, "error": "No cow pose detected by AI"}, 200)
                    return
            except Exception as e:
                self.send_json({"success": False, "error": str(e)}, 500)
                return

        self.send_error(404, "Endpoint Not Found")



import socket
import subprocess
import threading
import re

def get_lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"

def ensure_cloudflared():
    # Check in workspace
    cf_candidates = [
        WORKSPACE / "cloudflared.exe",
        WORKSPACE.parent / "cloudflared.exe",
        Path(sys.executable).parent / "cloudflared.exe"
    ]
    for c in cf_candidates:
        if c.exists():
            return str(c)
    
    import shutil
    which_cf = shutil.which("cloudflared")
    if which_cf:
        return which_cf
    
    # Auto-download if missing
    target = WORKSPACE / "cloudflared.exe"
    print("  ⬇️  Chưa có cloudflared.exe, đang tự động tải về từ Cloudflare...")
    try:
        import urllib.request
        url = "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe"
        urllib.request.urlretrieve(url, str(target))
        print("  ✅ Tải thành công cloudflared.exe!")
        return str(target)
    except Exception as e:
        print(f"  ❌ Không thể tự tải cloudflared: {e}")
        return None

def start_tunnel(port):
    exe_path = ensure_cloudflared()
    if not exe_path:
        print("  ⚠️ Không tìm thấy cloudflared.exe. Bỏ qua tạo link Online khác mạng.")
        return None

    cmd = [str(exe_path), "tunnel", "--url", f"http://127.0.0.1:{port}"]
    try:
        proc = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
            encoding="utf-8",
            errors="ignore"
        )
        def monitor_output():
            url_found = False
            for line in proc.stdout:
                if not url_found:
                    match = re.search(r"https://[a-zA-Z0-9-]+\.trycloudflare\.com", line)
                    if match:
                        url_found = True
                        public_url = match.group(0)
                        print("\n" + "=" * 68, flush=True)
                        print(" 🌐 LINK CHẤM TỪ XA ONLINE (Khác mạng Wi-Fi / 4G / Internet):", flush=True)
                        print(f"    👉 {public_url}", flush=True)
                        print("    (Lưu ý: Link này truy cập từ bất kỳ thiết bị nào qua Internet!)", flush=True)
                        print("=" * 68 + "\n", flush=True)
        t = threading.Thread(target=monitor_output, daemon=True)
        t.start()
        return proc
    except Exception as e:
        print(f"  [Cloudflare Error] {e}", flush=True)
        return None

def run_server(port=5001, enable_tunnel=True):
    server_address = ('', port)
    httpd = ThreadingHTTPServer(server_address, AnnotationRequestHandler)
    lan_ip = get_lan_ip()
    print(f"===========================================================", flush=True)
    print(f"  COW 17-KEYPOINT WEB ANNOTATOR SERVER", flush=True)
    print(f"  👉 [1] May nay:  http://localhost:{port}", flush=True)
    print(f"  👉 [2] Cung Wi-Fi: http://{lan_ip}:{port}", flush=True)
    print(f"===========================================================", flush=True)

    tunnel_proc = None
    if enable_tunnel:
        print("  ⏳ Dang ket noi Cloudflare de tao link Online tu xa...", flush=True)
        tunnel_proc = start_tunnel(port)

    try:
        def prewarm_stats():
            print("  ⏳ Dang tinh toan pre-warm Daily Stats Cache o background...")
            get_all_datasets_daily_stats()
            print("  ✅ Daily Stats Cache complete!")
        t_stats = threading.Thread(target=prewarm_stats, daemon=True)
        t_stats.start()
    except Exception as _e:
        pass

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n[INFO] Web Server đã dừng theo yêu cầu của người dùng (Ctrl+C).")
    except Exception as e:
        print(f"\n[LỖI CRASH] Web Server gặp lỗi không mong muốn và phải dừng lại: {e}")
        import traceback
        traceback.print_exc()
    finally:
        print("\n[INFO] Đang đóng Web Server và các dịch vụ đi kèm...")
        try:
            httpd.server_close()
        except Exception:
            pass
        if tunnel_proc is not None:
            try:
                tunnel_proc.terminate()
                tunnel_proc.wait(timeout=2)
            except Exception:
                pass
        print("[INFO] Đã dọn dẹp xong tiến trình server.")


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8000, help='Port to run server on')
    parser.add_argument('--no-tunnel', action='store_true', help='Disable automatic Cloudflare tunnel')
    args = parser.parse_args()
    run_server(port=args.port, enable_tunnel=not args.no_tunnel)
