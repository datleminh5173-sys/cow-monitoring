@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
title COW VISION AI PRO -- Master Live Realtime Dashboard
color 0B

echo =======================================================================
echo      COW VISION AI PRO -- MASTER LIVE REALTIME SUITE
echo      Modules: Detection v6.3 - Pose v8.8.2 - Ear Tag and OCR - RGB-D
echo      Web Dashboard: http://localhost:8090
echo =======================================================================
echo.

cd /d "%~dp0"
if exist "..\src" cd ..

:: 1. Don dep port 8090
echo [1/3] Kiem tra va giai phong port 8090...
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr :8090 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1

:: 2. Tim Python Runtime
set "PYTHON_BIN=python"
if exist ".venv\Scripts\python.exe" (
    set "PYTHON_BIN=.venv\Scripts\python.exe"
)

:: 3. Mo trinh duyet tu dong khi server san sang
set "NO_BROWSER_AUTO=1"
start "" powershell -NoProfile -Command "$ErrorActionPreference='SilentlyContinue'; while (-not (Test-NetConnection -ComputerName 127.0.0.1 -Port 8090 -WarningAction SilentlyContinue).TcpTestSucceeded) { Start-Sleep -Milliseconds 400 }; Start-Process 'http://localhost:8090'"

echo [2/3] Dang khoi chay Live Stream Server tren port 8090...
echo [3/3] Trinh duyet se tu dong mo tai: http://localhost:8090
echo.
echo =======================================================================
echo  Mac dinh: Phat video giam sat chuong dai 56.5 phut (67,760 khung hinh)
echo  Nhan Ctrl+C de dung server bat ky luc nao.
echo =======================================================================
echo.

if not "%~1"=="" (
    echo [*] Phat video duoc chon: "%~1"
    %PYTHON_BIN% -m src.live_stream.server --port 8090 --video "%~1"
) else (
    %PYTHON_BIN% -m src.live_stream.server --port 8090
)

pause
