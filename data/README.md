# Data layout

Training code must use only the paths registered in `training_sources.yaml`.
Never discover training data by recursively globbing the whole `data` tree.

## `active/` - train from here

| Stage | Path | Schema | Status |
| --- | --- | --- | --- |
| 1 | `active/stage1_full` | YOLO detect, one class `cow` | 22,258 images, 213,842 boxes |
| 3 | `active/stage3_expanded` | YOLO pose, 16 keypoints | 4,266 unique images / 5,081 instances; human/source annotations only |
| 3 | `active/stage3/cow17_ap10k` | YOLO pose, 17 keypoints | 200 images |
| 3 | `active/stage3/cow20_animalpose` | YOLO pose, 20 keypoints | 199 images |
| 3 | `active/stage3/cow18_livestock` | YOLO pose, 18 keypoints | 888 images, CC-BY-4.0, original visibility/occlusion annotations |
| 4 | `active/stage4/lameness_reference` | temporal 17-point lameness | reference binary baseline |
| 4 | `active/stage4/weight` | weight labels | registered benchmark |

Stage 1 is split by source group/video, exact-deduplicated, normalized to class
0, and has one label file per image. A second independent animal audit removed
every frame flagged as possibly containing another animal. See
`reports/STAGE1_FULL_BUILD_20260719.md`.

## `sources/` - trusted inputs and raw material

Original downloads, annotations, generated frame sources and the centralized
video library live here. `sources/videos/all` contains 947 unique videos. The
Stage 1 video source sampled the complete timeline of 897 eligible cattle
videos. Research lameness videos with unclear training permission remain source
material and are not included in Stage 1.

`sources/stage1_detection_curated_v2_seed` preserves the former clean Stage 1
seed. `sources/self_collected_cow_only/images/unlabeled` contains 200 retained
cow images without train-ready labels, so they are not in ACTIVE.

## Removed rejected data

The contaminated V5 archive, rejected review/pseudo-label queues and all legacy
builds were permanently removed on 2026-07-19. Their rejection reasons remain
documented in the build report.

## `reports/`

Audit JSON, inventories and build reports. These are never training inputs.

Run `python scripts/train_stage.py --stage 1 --dry-run` to validate the exact
registered dataset and print the training command.

