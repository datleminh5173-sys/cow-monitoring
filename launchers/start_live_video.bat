@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
title 🐮 COW VISION AI PRO v2 -- Master Live Realtime Suite (OpenVINO & TensorRT)
color 0B

echo =======================================================================
echo     🐮 COW VISION AI PRO v2 -- MASTER REALTIME SUITE
echo     ⚡ Supported Engines: PyTorch CUDA ^| TensorRT 120 FPS ^| Intel OpenVINO
echo     📐 Realtime Biomechanics: Limb Flexion ^| Spine Curvature ^| Lameness 1-5
echo =======================================================================
echo.

cd /d "%~dp0"

:: 1. Don dep triet de tien trinh cu dang chiem port 8090
echo [1/3] Dang kiem tra va don dep port 8090...
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 8090 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }" >nul 2>&1
timeout /t 1 /nobreak >nul

:: 2. Tim Python Runtime
set "PYTHON_BIN=python"
if exist ".venv\Scripts\python.exe" (
    set "PYTHON_BIN=.venv\Scripts\python.exe"
)

:: 3. Tu dong mo trinh duyet sau 2 giay
start "" powershell -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:8090'"

echo [2/3] Dang khoi chay Live Video Server v2 tren port 8090...
echo [3/3] Dang tu dong mo trinh duyet tai: http://localhost:8090
echo.
echo =======================================================================
echo  Nhan Ctrl+C de dung server bat ky luc nao.
echo =======================================================================
echo.

%PYTHON_BIN% scripts/live_video_app.py --port 8090 --device 0

pause
