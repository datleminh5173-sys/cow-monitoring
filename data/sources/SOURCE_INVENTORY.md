# Source bundle for stages 1–4

This folder contains source material only: images, videos, annotations, archives,
and sensor/measurement files. Repositories, notebooks, and source code are not
downloaded here.

## Downloadable public data

| Dataset | Data kept | Main use | Location/status |
|---|---|---|---|
| MMCows visual data | visual images/video and visual annotations | Stage 1/2/4 auxiliary | `mmcows/` |
| MOUNT-Cattle | images + JSONL pose annotations | Stage 3 | `mount_cattle/` |
| 8-Calves | video/frame archives + detection/ID annotations | Stage 1/2 | `8_calves/` |
| Zenodo dairy behaviour | annotated cow images | Stage 1/4 auxiliary | `zenodo_dairy_behaviour/` |
| APT-36K cow subset | cow JPEGs only, no other species | Stage 3 | `stage3_pose_external/apt36k_cow_hybrid/` |

## Already present in the project

The processed, train-ready copies remain under `data/active`. A snapshot is
created under `active_snapshot/` so the source bundle includes the exact active
data used by the current stages without modifying the training copies.

This includes Stage 1 detection, Stage 3 pose (16/17/18/20 keypoint variants),
and Stage 4 lameness/weight/behaviour material.

## Public sources requiring credentials or manual acceptance

These cannot be downloaded reliably by an unattended script: NWAFU-Cattle
(Kaggle/Drive), Weight Side-Back, Weight Multiview, Lameness Images, Livestock-18
Kaggle mirror, and CBVD-5 Kaggle videos. Their existing project copies remain
included in the active snapshot where available.

## Not recoverable from the public URLs alone

The project manifests refer to self-collected/raw farm videos and some generated
frame sets. If those original files are not already on disk, no script can
recreate them from the manifest; the original files or a working download URL
are required. Such missing material is recorded rather than replaced with
random web images.

Do not train by recursively globbing this directory. Use
`data/training_sources.yaml` and the stage build scripts to select compatible
labels and keypoint schemas.

