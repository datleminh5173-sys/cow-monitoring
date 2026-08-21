@echo off
title AI Cow Monitoring -- Mobile Camera Tool
color 0A

echo =======================================================================
echo     COW AI MONITORING -- TOOL CAMERA MOBILE REALTIME (DETECT + POSE)
echo =======================================================================
echo.

cd /d "%~dp0"

:: Don dep bat ky tien trinh cu nao dang chiem port 8088
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr :8088 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1

set "PYTHON_BIN=python"
if exist ".venv\Scripts\python.exe" (
    set "PYTHON_BIN=.venv\Scripts\python.exe"
)

echo [1/2] Kiem tra thu vien va moi truong...
%PYTHON_BIN% -c "import fastapi, uvicorn, ultralytics, cv2; print('-> Moi truong AI va Server da san sang!')"

if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Loi khoi dong Python hoac thieu thu vien!
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo [2/2] Dang kich hoat Server voi Mo Hinh Cow 16-Keypoint (Stage 3 Custom Trained)...
echo.

set "CUSTOM_DETECTOR=runs/detect/runs/detect/cow-detection-v6-yolo26n/weights/best.pt"
set "CUSTOM_POSE=runs/pose/runs/pose/train-stage3-v8.3-yolo26l-pose-imgsz1024/weights/best.pt"

%PYTHON_BIN% scripts/run_realtime_mobile.py --detector %CUSTOM_DETECTOR% --pose %CUSTOM_POSE% --mode direct_pose --port 8088 --device 0 --tunnel

pause

