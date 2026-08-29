@echo off
chcp 65001 > nul
echo ===============================================================================
echo  🐮 TRAINING STAGE 3 POSE v8.8 MASTER (BATCH=4, WORKERS=4, CACHE=NONE)
echo  ⚡ Tối ưu cho RTX 5060 Ti: Batch 4, Workers 4, No RAM Cache
echo ===============================================================================

python scripts/train_stage3_v8_8_pose.py --batch 4 --workers 4 --cache none --resume

pause
