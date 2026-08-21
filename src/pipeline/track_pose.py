"""Join detector tracking IDs with pose keypoints using Top-Down Crop Inference, OKS Temporal Matching, Strict Box Boundaries, and One-Euro Filter smoothing."""

from __future__ import annotations

import argparse
import csv
import json
from pathlib import Path
from typing import Iterable

import cv2
import numpy as np
import yaml
from ultralytics import YOLO


VIDEO_EXTS = {".mp4", ".avi", ".mov", ".mkv", ".webm"}

# Default Sigmas for 16 Cow Keypoints Object Keypoint Similarity (OKS)
DEFAULT_SIGMAS = np.array([
    0.05, 0.05, 0.06,  # head_top, neck, spine
    0.08, 0.08, 0.09,  # R front root, knee, hoof
    0.08, 0.08, 0.09,  # L front root, knee, hoof
    0.06,              # coccyx
    0.08, 0.08, 0.09,  # R hind root, knee, hoof
    0.08, 0.08, 0.09,  # L hind root, knee, hoof
], dtype=np.float32)

# Skeleton Connections for 16 Cow Keypoints
SKELETON_16 = [
    (0, 1), (1, 2), (2, 9),
    (1, 3), (3, 4), (4, 5),
    (1, 6), (6, 7), (7, 8),
    (9, 10), (10, 11), (11, 12),
    (9, 13), (13, 14), (14, 15),
]

COLOR_SPINE = (0, 255, 255)       # Yellow
COLOR_FRONT_RIGHT = (0, 165, 255) # Orange
COLOR_FRONT_LEFT = (0, 255, 0)    # Green
COLOR_HIND_RIGHT = (255, 191, 0)  # Cyan
COLOR_HIND_LEFT = (255, 0, 255)   # Magenta

BONE_COLORS = [
    COLOR_SPINE, COLOR_SPINE, COLOR_SPINE,
    COLOR_FRONT_RIGHT, COLOR_FRONT_RIGHT, COLOR_FRONT_RIGHT,
    COLOR_FRONT_LEFT, COLOR_FRONT_LEFT, COLOR_FRONT_LEFT,
    COLOR_HIND_RIGHT, COLOR_HIND_RIGHT, COLOR_HIND_RIGHT,
    COLOR_HIND_LEFT, COLOR_HIND_LEFT, COLOR_HIND_LEFT,
]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--detector", required=True, type=Path)
    parser.add_argument("--pose", required=True, type=Path)
    parser.add_argument("--source", required=True, type=Path)
    parser.add_argument("--out", default=Path("runs/pipeline/keypoints_tracks"), type=Path)
    parser.add_argument("--keypoint-config", default=Path("configs/pose_keypoints_16.yaml"), type=Path)
    parser.add_argument("--tracker", default="botsort.yaml")
    parser.add_argument("--device", default="0")
    parser.add_argument("--det-conf", type=float, default=0.25)
    parser.add_argument("--pose-conf", type=float, default=0.20)
    parser.add_argument("--match-iou", type=float, default=0.30)
    parser.add_argument("--imgsz-det", type=int, default=1024)
    parser.add_argument("--imgsz-crop", type=int, default=384)
    parser.add_argument("--max-frames", type=int, default=0)
    parser.add_argument("--save-video", action="store_true")
    return parser.parse_args()


def video_sources(source: Path) -> list[Path]:
    if source.is_file() and source.suffix.lower() in VIDEO_EXTS:
        return [source]
    if source.is_dir():
        return sorted(p for p in source.iterdir() if p.is_file() and p.suffix.lower() in VIDEO_EXTS)
    return []


def compute_oks(kpts_a: np.ndarray, kpts_b: np.ndarray, box_area: float, sigmas: np.ndarray) -> float:
    """Compute Object Keypoint Similarity (OKS) between two keypoint sets."""
    val_a = kpts_a[:, 2] >= 0.20
    val_b = kpts_b[:, 2] >= 0.20
    valid_mask = val_a & val_b

    if not np.any(valid_mask):
        return 0.0

    scale = np.sqrt(max(box_area, 100.0))
    dists_sq = (kpts_a[valid_mask, 0] - kpts_b[valid_mask, 0]) ** 2 + \
               (kpts_a[valid_mask, 1] - kpts_b[valid_mask, 1]) ** 2

    sigmas_v = sigmas[valid_mask] if len(sigmas) == len(valid_mask) else sigmas[:np.sum(valid_mask)]
    oks_vals = np.exp(-dists_sq / (2 * (scale ** 2) * (sigmas_v ** 2) + 1e-6))
    return float(np.mean(oks_vals))


class OKSTrackPoseFilter:
    """OKS Temporal Pose Tracker + Boundary Constraint + Sliding Window Smoother."""

    def __init__(self, num_keypoints: int = 16, window_size: int = 5, min_conf: float = 0.20, alpha: float = 0.30):
        self.num_keypoints = num_keypoints
        self.window_size = window_size
        self.min_conf = min_conf
        self.alpha = alpha
        self.sigmas = DEFAULT_SIGMAS if num_keypoints == 16 else np.full(num_keypoints, 0.07, dtype=np.float32)
        self.track_prev_kpts: dict[int, np.ndarray] = {}
        self.buffers: dict[int, list[np.ndarray]] = {}

    def select_best_candidate(self, track_id: int, candidates: list[np.ndarray], target_box: list[float]) -> np.ndarray | None:
        """Select keypoint candidate strictly belonging to target cow using spatial bounds & OKS."""
        x1, y1, x2, y2 = target_box
        box_w, box_h = max(1.0, x2 - x1), max(1.0, y2 - y1)
        box_area = box_w * box_h
        box_cx, box_cy = (x1 + x2) / 2.0, (y1 + y2) / 2.0

        prev_kpts = self.track_prev_kpts.get(track_id, None)

        best_cand = None
        best_score = -1e9

        for cand in candidates:
            valid_mask = cand[:, 2] >= self.min_conf
            if not np.any(valid_mask):
                continue

            # Strict Boundary Check: Candidate centroid must lie within box + 15% margin
            cand_cx = float(np.mean(cand[valid_mask, 0]))
            cand_cy = float(np.mean(cand[valid_mask, 1]))
            margin_x = box_w * 0.15
            margin_y = box_h * 0.15

            if not (x1 - margin_x <= cand_cx <= x2 + margin_x and y1 - margin_y <= cand_cy <= y2 + margin_y):
                continue  # Candidate belongs to neighboring cow

            mean_conf = float(np.mean(cand[valid_mask, 2]))
            dist_center = np.hypot(cand_cx - box_cx, cand_cy - box_cy)
            center_score = 1.0 - (dist_center / (np.hypot(box_w, box_h) + 1e-5))

            oks_score = 1.0
            if prev_kpts is not None:
                oks_score = compute_oks(cand, prev_kpts, box_area, self.sigmas)
                if oks_score < 0.15:
                    continue  # Cross-cow keypoint jump detected! Reject candidate.

            total_score = 0.5 * mean_conf + 0.3 * center_score + 0.2 * oks_score

            if total_score > best_score:
                best_score = total_score
                best_cand = cand

        return best_cand

    def update(self, track_id: int, selected_kpts: np.ndarray, target_box: list[float]) -> np.ndarray:
        """Clamp keypoints strictly within box bounds and smooth across frames."""
        x1, y1, x2, y2 = target_box
        margin = 15.0  # max 15px extension for hooves outside box

        clamped_kpts = selected_kpts.copy()
        for k in range(self.num_keypoints):
            kx, ky, kc = clamped_kpts[k]
            if kc >= self.min_conf:
                clamped_kpts[k, 0] = np.clip(kx, x1 - margin, x2 + margin)
                clamped_kpts[k, 1] = np.clip(ky, y1 - margin, y2 + margin)

        if track_id not in self.buffers:
            self.buffers[track_id] = []

        buf = self.buffers[track_id]
        buf.append(clamped_kpts.copy())
        if len(buf) > self.window_size:
            buf.pop(0)

        prev = self.track_prev_kpts.get(track_id, clamped_kpts.copy())
        smoothed = clamped_kpts.copy()

        for k in range(self.num_keypoints):
            valid_pts = [f[k, :2] for f in buf if f[k, 2] >= self.min_conf]
            valid_confs = [f[k, 2] for f in buf if f[k, 2] >= self.min_conf]

            if valid_pts:
                med_x = float(np.median([p[0] for p in valid_pts]))
                med_y = float(np.median([p[1] for p in valid_pts]))
                avg_conf = float(np.mean(valid_confs))

                smoothed[k, 0] = self.alpha * med_x + (1.0 - self.alpha) * prev[k, 0]
                smoothed[k, 1] = self.alpha * med_y + (1.0 - self.alpha) * prev[k, 1]
                smoothed[k, 2] = avg_conf
            else:
                if prev[k, 2] >= self.min_conf:
                    smoothed[k, 0] = prev[k, 0]
                    smoothed[k, 1] = prev[k, 1]
                    smoothed[k, 2] = prev[k, 2] * 0.85
                else:
                    smoothed[k] = clamped_kpts[k]

        self.track_prev_kpts[track_id] = smoothed.copy()
        return smoothed


def load_keypoint_config(path: Path, expected_count: int) -> tuple[str, list[str]]:
    if not path.exists():
        names = [f"kpt_{i}" for i in range(expected_count)]
        return path.stem, names
    config = yaml.safe_load(path.read_text(encoding="utf-8"))
    names = [str(name) for name in config.get("names", [])]
    if len(names) != expected_count or len(set(names)) != len(names):
        names = [f"kpt_{i}" for i in range(expected_count)]
    return str(config.get("schema", path.stem)), names


def csv_header(names: list[str]) -> list[str]:
    columns = ["video", "frame", "track_id", "det_confidence", "x1", "y1", "x2", "y2"]
    for name in names:
        columns.extend([f"{name}_x", f"{name}_y", f"{name}_likelihood"])
    return columns


def draw_cow_skeleton(img: np.ndarray, track_id: int, box: list[float], kpts: np.ndarray, conf: float) -> None:
    x1, y1, x2, y2 = map(int, box)
    color_box = (255, 140, 0)
    cv2.rectangle(img, (x1, y1), (x2, y2), color_box, 2)

    label = f"Cow #{track_id} ({conf:.2f})"
    t_size, _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
    cv2.rectangle(img, (x1, y1 - t_size[1] - 6), (x1 + t_size[0] + 4, y1), color_box, -1)
    cv2.putText(img, label, (x1 + 2, y1 - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1, cv2.LINE_AA)

    # Render Skeleton Lines if 16 keypoints
    if len(kpts) == 16:
        for idx, (p1_idx, p2_idx) in enumerate(SKELETON_16):
            if p1_idx < len(kpts) and p2_idx < len(kpts):
                x1_k, y1_k, c1 = kpts[p1_idx]
                x2_k, y2_k, c2 = kpts[p2_idx]
                if c1 >= 0.20 and c2 >= 0.20:
                    pt1 = (int(x1_k), int(y1_k))
                    pt2 = (int(x2_k), int(y2_k))
                    b_color = BONE_COLORS[idx] if idx < len(BONE_COLORS) else (0, 255, 255)
                    cv2.line(img, pt1, pt2, b_color, 2, cv2.LINE_AA)

    # Keypoint Dots
    for k_idx, (kx, ky, kconf) in enumerate(kpts):
        if kconf >= 0.20:
            radius = 4 if k_idx in (0, 5, 8, 12, 15) else 3
            dot_color = (0, 255, 0) if k_idx in (5, 8, 12, 15) else (0, 0, 255)
            cv2.circle(img, (int(kx), int(ky)), radius, dot_color, -1, cv2.LINE_AA)
            cv2.circle(img, (int(kx), int(ky)), radius + 1, (255, 255, 255), 1, cv2.LINE_AA)


def process_video(detector: YOLO, pose_model: YOLO, source: Path, args: argparse.Namespace,
                  schema: str, names: list[str], pose_count: int) -> dict[str, object]:
    capture = cv2.VideoCapture(str(source))
    if not capture.isOpened():
        raise RuntimeError(f"Cannot open video: {source}")
    width = int(capture.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(capture.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = capture.get(cv2.CAP_PROP_FPS) or 25.0

    video_out = args.out / source.stem
    tracks_out = video_out / "tracks"
    tracks_out.mkdir(parents=True, exist_ok=True)
    combined_path = video_out / "keypoints_tracks.csv"
    annotated_path = video_out / "pose_tracked.mp4"

    writer = None
    if args.save_video:
        writer = cv2.VideoWriter(str(annotated_path), cv2.VideoWriter_fourcc(*"mp4v"), fps, (width, height))
        if not writer.isOpened():
            raise RuntimeError(f"Cannot create {annotated_path}")

    filter_engine = OKSTrackPoseFilter(num_keypoints=pose_count, window_size=5, min_conf=args.pose_conf, alpha=0.30)
    cow_det_classes = [k for k, v in detector.names.items() if v.lower() == "cow"]
    det_kwargs = {"persist": True, "tracker": args.tracker, "conf": args.det_conf, "device": args.device, "verbose": False}
    if cow_det_classes:
        det_kwargs["classes"] = cow_det_classes

    header = csv_header(names)
    track_streams: dict[int, object] = {}
    track_writers: dict[int, csv.writer] = {}
    frame_index = matched_rows = unmatched_tracks = 0

    try:
        with combined_path.open("w", encoding="utf-8", newline="") as combined_stream:
            combined_writer = csv.writer(combined_stream)
            combined_writer.writerow(header)

            while True:
                ok, frame = capture.read()
                if not ok or (args.max_frames and frame_index >= args.max_frames):
                    break

                det_results = detector.track(frame, imgsz=args.imgsz_det, **det_kwargs)[0]

                if det_results.boxes is not None and len(det_results.boxes) > 0 and det_results.boxes.id is not None:
                    raw_boxes = det_results.boxes.xyxy.cpu().numpy()
                    raw_confs = det_results.boxes.conf.cpu().numpy()
                    raw_track_ids = det_results.boxes.id.int().cpu().numpy()

                    # Deduplicate overlapping bounding boxes for the exact same cow (IoU > 0.35)
                    order = np.argsort(-raw_confs)
                    keep = []
                    while len(order) > 0:
                        i = order[0]
                        keep.append(i)
                        if len(order) == 1: break
                        rest = order[1:]
                        ious = np.array([
                            max(0.0, min(raw_boxes[i][2], raw_boxes[j][2]) - max(raw_boxes[i][0], raw_boxes[j][0])) *
                            max(0.0, min(raw_boxes[i][3], raw_boxes[j][3]) - max(raw_boxes[i][1], raw_boxes[j][1])) /
                            (max(1.0, (raw_boxes[i][2]-raw_boxes[i][0])*(raw_boxes[i][3]-raw_boxes[i][1]) +
                                      (raw_boxes[j][2]-raw_boxes[j][0])*(raw_boxes[j][3]-raw_boxes[j][1]) -
                                      max(0.0, min(raw_boxes[i][2], raw_boxes[j][2]) - max(raw_boxes[i][0], raw_boxes[j][0])) *
                                      max(0.0, min(raw_boxes[i][3], raw_boxes[j][3]) - max(raw_boxes[i][1], raw_boxes[j][1]))))
                            for j in rest
                        ])
                        order = rest[ious <= 0.35]
                    keep = np.array(keep, dtype=int)
                    boxes, confs, track_ids = raw_boxes[keep], raw_confs[keep], raw_track_ids[keep]

                    crop_batch = []
                    crop_meta = []

                    for b_idx, (box, t_id, c_conf) in enumerate(zip(boxes, track_ids, confs)):
                        x1, y1, x2, y2 = map(int, box)
                        pad_w = int((x2 - x1) * 0.05)
                        pad_h = int((y2 - y1) * 0.05)
                        cx1 = max(0, x1 - pad_w)
                        cy1 = max(0, y1 - pad_h)
                        cx2 = min(width, x2 + pad_w)
                        cy2 = min(height, y2 + pad_h)

                        crop = frame[cy1:cy2, cx1:cx2]
                        if crop.size == 0:
                            continue

                        crop_batch.append(crop)
                        crop_meta.append((t_id, box, c_conf, cx1, cy1))

                    if crop_batch:
                        pose_results = pose_model.predict(crop_batch, imgsz=args.imgsz_crop, conf=args.pose_conf, device=args.device, verbose=False)

                        for meta, p_res in zip(crop_meta, pose_results):
                            t_id, orig_box, c_conf, cx1, cy1 = meta

                            best_kpts = None
                            if p_res.keypoints is not None and len(p_res.keypoints) > 0:
                                candidates_crop = p_res.keypoints.data.cpu().numpy()
                                candidates_global = []
                                for cand in candidates_crop:
                                    cand_g = cand.copy()
                                    cand_g[:, 0] += cx1
                                    cand_g[:, 1] += cy1
                                    candidates_global.append(cand_g)

                                best_kpts = filter_engine.select_best_candidate(t_id, candidates_global, orig_box)

                            if best_kpts is None:
                                best_kpts = np.zeros((pose_count, 3), dtype=np.float32)
                                unmatched_tracks += 1

                            smoothed_kpts = filter_engine.update(t_id, best_kpts, orig_box)

                            row: list[object] = [
                                source.stem, frame_index, t_id, f"{c_conf:.6f}",
                                *[f"{value:.3f}" for value in orig_box],
                            ]
                            for (x, y, confidence) in smoothed_kpts:
                                row.extend([f"{x:.3f}", f"{y:.3f}", f"{confidence:.6f}"])

                            combined_writer.writerow(row)

                            if t_id not in track_writers:
                                stream = (tracks_out / f"track_{t_id:04d}.csv").open("w", encoding="utf-8", newline="")
                                track_streams[t_id] = stream
                                track_writers[t_id] = csv.writer(stream)
                                track_writers[t_id].writerow(header)

                            track_writers[t_id].writerow(row)
                            matched_rows += 1

                            if writer is not None:
                                draw_cow_skeleton(frame, t_id, orig_box, smoothed_kpts, c_conf)

                if writer is not None:
                    writer.write(frame)

                frame_index += 1
    finally:
        capture.release()
        if writer is not None:
            writer.release()
        for stream in track_streams.values():
            stream.close()

    metadata = {
        "video": source.name, "frames": frame_index, "fps": fps,
        "schema": schema, "keypoint_names": names, "track_count": len(track_writers),
        "matched_rows": matched_rows, "unmatched_tracks": unmatched_tracks,
        "detector": str(args.detector), "pose_model": str(args.pose),
        "combined_csv": str(combined_path),
    }
    (video_out / "metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    return metadata


def main() -> None:
    args = parse_args()
    for model_path in (args.detector, args.pose):
        if not model_path.exists():
            raise SystemExit(f"Model not found: {model_path}")
    sources = video_sources(args.source)
    if not sources:
        raise SystemExit(f"No supported videos found at {args.source}")

    detector = YOLO(str(args.detector))
    pose_model = YOLO(str(args.pose))
    pose_count = int(pose_model.model.model[-1].kpt_shape[0])
    schema, names = load_keypoint_config(args.keypoint_config, pose_count)
    args.out.mkdir(parents=True, exist_ok=True)
    all_metadata = []

    for source in sources:
        detector.predictor = None  # reset tracker state between videos
        metadata = process_video(detector, pose_model, source, args, schema, names, pose_count)
        all_metadata.append(metadata)
        print(f"{source.name}: frames={metadata['frames']}, tracks={metadata['track_count']}, rows={metadata['matched_rows']}")

    (args.out / "manifest.json").write_text(json.dumps(all_metadata, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()

