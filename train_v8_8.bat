@echo off
chcp 65001 > nul
echo ===============================================================================
echo  🐮 TRAINING STAGE 3 POSE v8.8 MASTER (BATCH=6, WORKERS=4)
echo  ⚡ Tối ưu cho RTX 5060 Ti: Batch 6, Workers 4, Auto-Resume
echo ===============================================================================

python scripts/train_stage3_v8_8_pose.py --batch 6 --workers 4 --resume

pause
