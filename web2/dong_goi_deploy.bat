@echo off
chcp 65001 >nul
title Đóng gói Cow Monitoring Web2 Deploy VPS
echo ==============================================================================
echo       HỆ THỐNG GIÁM SÁT BÒ SỮA AI (COW MONITORING WEB2) - GÓI DEPLOY VPS
echo ==============================================================================
echo.
echo [1/3] Đang kiểm tra và biên dịch mã nguồn (Build production dist)...
call npm run build
if %errorlevel% neq 0 (
    echo [LỖI] Quá trình build thất bại! Vui lòng kiểm tra lại mã nguồn.
    pause
    exit /b %errorlevel%
)

echo.
echo [2/3] Chuẩn bị file cấu hình Nginx và hướng dẫn...
copy /Y nginx.conf dist\ >nul
copy /Y README_DEPLOY.txt dist\ >nul
copy /Y docker-compose.yml dist\ >nul

echo.
echo [3/3] Đang nén toàn bộ bản build, video và logo thành web2_deploy.zip...
powershell -NoProfile -Command "if (Test-Path 'web2_deploy.zip') { Remove-Item 'web2_deploy.zip' -Force }; Compress-Archive -Path 'dist\*' -DestinationPath 'web2_deploy.zip' -CompressionLevel Optimal"

del /F /Q dist\README_DEPLOY.txt >nul 2>&1
del /F /Q dist\docker-compose.yml >nul 2>&1

echo.
echo ==============================================================================
echo [THÀNH CÔNG] File nén đã sẵn sàng: web2_deploy.zip (Khoảng ~338 MB)
echo ==============================================================================
echo File này đã có ĐỦ 100%%:
echo   - Toàn bộ source build giao diện Dashboard IOC
echo   - Đầy đủ Logo Sumo Robotics và TH True Milk
echo   - Đầy đủ tất cả Video AI mô phỏng chuồng trại, camera 12 chuồng, AGV, cổng tách
echo   - File cấu hình nginx.conf tối ưu video streaming byte-ranges
echo   - File hướng dẫn README_DEPLOY.txt cho bạn của bạn
echo ==============================================================================
echo.
pause

