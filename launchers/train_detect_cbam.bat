@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
title COW VISION AI -- Train YOLO26 + CBAM Attention
color 0A

echo =======================================================================
echo      COW VISION AI -- TRAIN YOLO26 + CBAM ATTENTION
echo      Tối ưu chống che khuất (80-90%%) và tách ranh giới bò đứng sát
echo =======================================================================
echo.

cd /d "%~dp0"
if exist "..\src" cd ..

:: 1. Tìm Python Runtime
set "PYTHON_BIN=python"
if exist ".venv\Scripts\python.exe" (
    set "PYTHON_BIN=.venv\Scripts\python.exe"
)

:: 2. Khởi chạy huấn luyện
echo [*] Bắt đầu train YOLO26-CBAM (imgsz=1024, batch=6, epochs=45)...
%PYTHON_BIN% scripts\train_detect_cbam.py --cfg configs\detection\yolo26-cbam.yaml --epochs 45 --batch 6 --imgsz 1024 --device 0

echo.
echo =======================================================================
echo [*] Quá trình hoàn tất. Nhấn phím bất kỳ để thoát.
pause >nul
