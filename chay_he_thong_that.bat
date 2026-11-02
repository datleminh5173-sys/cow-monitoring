@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
set NO_BROWSER_AUTO=1
title HỆ THỐNG GIÁM SÁT BÒ SỮA AI THẬT (RTX 5060 Ti CUDA 13.0)
color 0A

echo =======================================================================
echo      🐄 HỆ THỐNG ĐIỀU HÀNH GIÁM SÁT ĐÀN BÒ THÔNG MINH (REAL AI SYSTEM)
echo      - AI Engine: YOLO26M Detect v6.4 Master + YOLO26M Pose v8.8.3 Master
echo      - Hardware: NVIDIA GeForce RTX 5060 Ti (16GB VRAM, PyTorch CUDA 13.0)
echo      - Camera Simulator: 8 Kênh IP PoE Cameras (Port 8554)
echo      - Inference Backend: Live Pipeline & REST API (Port 8090)
echo      - Web Dashboard IOC: Vite React Enterprise UI (Port 5173)
echo =======================================================================
echo.

cd /d "%~dp0"

:: 1. Giải phóng các port nếu đang bị chiếm dụng
echo [1/4] Dọn dẹp các tiến trình cũ trên cổng 8554, 8090, 5173...
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr :8554 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr :8090 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr :5173 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1

:: 2. Khởi chạy Camera Simulator (Port 8554)
echo [2/4] Đang khởi chạy Bộ Giả Lập Camera Trang Trại (8 Kênh RTSP/MJPEG: Port 8554)...
start "FARM-CAMERA-SIMULATOR-8554" /min cmd /c "python scripts/camera_simulator.py"

:: 3. Khởi chạy AI Inference Server (Port 8090)
echo [3/4] Đang khởi chạy Live AI PyTorch Server trên GPU RTX 5060 Ti (Port 8090)...
start "COW-AI-INFERENCE-SERVER-8090" /min cmd /c "python -m src.live_stream.server --port 8090"

:: 4. Khởi chạy Web Dashboard IOC (Port 5173)
echo [4/4] Đang khởi chạy Web Dashboard (Port 5173)...
start "" powershell -NoProfile -Command "$ErrorActionPreference='SilentlyContinue'; while (-not (Test-NetConnection -ComputerName 127.0.0.1 -Port 5173 -WarningAction SilentlyContinue).TcpTestSucceeded) { Start-Sleep -Milliseconds 400 }; Start-Process 'http://localhost:5173'"
start "COW-WEB-FRONTEND-5173" /min cmd /c "npm --prefix web run dev"

echo.
echo =======================================================================
echo   HỆ THỐNG ĐÃ SẴN SÀNG!
echo   - Web IOC Command Center: http://localhost:5173
echo   - AI Stream Server:        http://localhost:8090
echo   - Camera Streams (8 Kênh): http://localhost:8554/api/cameras
echo =======================================================================
echo.
echo Nhấn phím bất kỳ để đóng cửa sổ launcher (các tiến trình vẫn chạy ngầm).
pause

