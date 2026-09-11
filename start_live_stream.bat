@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
title 🐮 COW VISION AI PRO -- Master Live Realtime Dashboard
color 0B

echo =======================================================================
echo     🐮 COW VISION AI PRO -- MASTER LIVE REALTIME SUITE
echo     ⚡ Modules: Detection v6.3 ^| Pose v8.8.2 ^| Ear Tag ^& OCR ^| RGB-D
echo     📊 Web Dashboard: http://localhost:8090
echo =======================================================================
echo.

cd /d "%~dp0"

:: 1. Don dep port 8090 neu co tien trinh cu dang chiem dung
echo [1/3] Kiem tra va giai phong port 8090...
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 8090 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }" >nul 2>&1
timeout /t 1 /nobreak >nul

:: 2. Tim Python Runtime
set "PYTHON_BIN=python"
if exist ".venv\Scripts\python.exe" (
    set "PYTHON_BIN=.venv\Scripts\python.exe"
)

:: 3. Tu dong mo trinh duyet sau 2 giay
start "" powershell -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:8090'"

echo [2/3] Dang khoi chay Live Stream Server tren port 8090...
echo [3/3] Trinh duyet se tu dong mo tai: http://localhost:8090
echo.
echo =======================================================================
echo  Nhan Ctrl+C de dung server bat ky luc nao.
echo =======================================================================
echo.

%PYTHON_BIN% -m src.live_stream.server --port 8090

pause
