@echo off
title AI Cow Monitoring -- Test Live Tool (Pose, Detect, Segment)
color 0B

echo =======================================================================
echo     COW AI MONITORING -- TEST LIVE TOOL (POSE / DETECT / SEGMENT)
echo =======================================================================
echo.

cd /d "%~dp0"

:: Don dep bat ky tien trinh cu nao dang chiem port 8090
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr :8090 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1

set "PYTHON_BIN=python"
if exist ".venv\Scripts\python.exe" (
    set "PYTHON_BIN=.venv\Scripts\python.exe"
)

echo [1/2] Dang khoi tao Web Player Server (Pose / Detect / Segment)...
echo.

start "" "http://localhost:8090"

%PYTHON_BIN% scripts/live_video_app.py --port 8090 --device 0

pause

