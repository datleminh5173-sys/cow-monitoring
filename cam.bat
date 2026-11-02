@echo off
chcp 65001 >nul
title SUMO VIDEO BROADCASTER -- TRẠM PHÁT CAMERA THẬT
color 0B

cd /d "%~dp0"

:: Neu port 8554 da dang chay thi chi can mo thang trinh duyet, tuyet doi khong mo them cmd
netstat -ano | findstr ":8554 " | findstr "LISTENING" >nul
if %errorlevel% equ 0 (
    echo [*] Tool phat camera dang chay tren port 8554, dang mo trinh duyet...
    start http://localhost:8554
    exit /b 0
)

:: Tim Python Runtime
set "PYTHON_BIN=python"
if exist ".venv\Scripts\python.exe" (
    set "PYTHON_BIN=.venv\Scripts\python.exe"
)

echo.
echo =======================================================================
echo      SUMO VIDEO BROADCASTER -- TRẠM PHÁT CAMERA THẬT
echo      Web Studio: http://localhost:8554
echo      Nhập cam vô đây để phát luồng trực tiếp sang Webbo
echo =======================================================================
echo.

%PYTHON_BIN% -m src.broadcaster.app --port 8554
pause
