@echo off
chcp 65001 >nul
title SUMO ROBOTIC · Intelligent Farm Command & Control Center (IOC)
color 0E

set "WEB_DIR=D:\DU_AN_DAT\cow-monitoring\web"
cd /d "%WEB_DIR%"

set "PORT=5174"

echo =======================================================================
echo     ⚡ SUMO ROBOTIC · FARM COMMAND & CONTROL CENTER (IOC) ⚡
echo =======================================================================
echo.
echo  [1/2] Đang mở trình duyệt: http://localhost:%PORT%
start http://localhost:%PORT%

echo  [2/2] Đang khởi chạy Vite Server (Linear / Vercel Dark Enterprise UI)...
echo.
echo =======================================================================
echo   Dashboard sẵn sàng tại: http://localhost:%PORT%
echo   Nhấn Ctrl+C để dừng server.
echo =======================================================================
echo.

npx vite --port %PORT% --host
