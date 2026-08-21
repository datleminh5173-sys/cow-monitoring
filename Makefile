# =============================================================================
# AI COW MONITORING — Makefile
# =============================================================================
# Lệnh tắt cho các tác vụ thường dùng. Chạy: make <target>

.PHONY: help train-detection train-pose train-behavior train-feed \
        track evaluate-all start-backend start-dashboard \
        test lint clean

help: ## Hiển thị danh sách lệnh
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-22s\033[0m %s\n", $$1, $$2}'

# ======================== TRAINING ========================

train-detection: ## Train Stage 1 Detection (150 epochs)
	python scripts/train/train_stage.py --stage 1 --epochs 150 --batch 16 --device 0

train-pose: ## Train Stage 3 Pose (150 epochs)
	python scripts/train/train_stage.py --stage 3 --epochs 150 --batch 16 --device 0

train-behavior: ## Train Stage 4 Behavior/Lameness baseline
	python scripts/train/train_stage.py --stage 4

train-feed: ## Train Feed Segmentation model
	python scripts/train/train_feed_segmentation.py --epochs 100 --device 0

# ======================== INFERENCE ========================

track: ## Run Stage 2 Tracking on videos
	python scripts/train/run_stage.py --stage 2 --device 0

pipeline: ## Run full tracking + pose pipeline
	python -m src.pipeline.cow_monitoring_pipeline \
		--detector models/detection/cow_detection_best.pt \
		--pose models/pose/cow_pose_best.pt \
		--source data/sources/videos/all \
		--out runs/pipeline/keypoints_tracks \
		--device 0

# ======================== EVALUATION ========================

evaluate-all: ## Evaluate all models
	python scripts/evaluate/evaluate_detection.py
	python scripts/evaluate/evaluate_tracking.py
	python scripts/evaluate/evaluate_pose.py

# ======================== SERVICES ========================

start-backend: ## Start FastAPI backend server
	uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload

start-dashboard: ## Start dashboard dev server
	python -m http.server 3000 --directory dashboard/frontend

start-annotator: ## Start web keypoint annotator
	python scripts/data/annotation_tool_web.py

# ======================== DEVELOPMENT ========================

test: ## Run all tests
	pytest tests/ -v --tb=short

lint: ## Lint code with ruff
	ruff check src/ backend/ services/ scripts/

clean: ## Clean __pycache__ and temp files
	find . -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true
	find . -type f -name "*.pyc" -delete 2>/dev/null || true

