@echo off
chcp 65001 >nul
title Đóng gói Cow Monitoring Web lên VPS
echo ==============================================================================
echo       HỆ THỐNG GIÁM SÁT BÒ SỮA AI (COW MONITORING) - ĐÓNG GÓI CHO VPS
echo ==============================================================================
echo.
echo [1/2] Đang biên dịch mã nguồn (Build production dist)...
cd /d "%~dp0web"
call npm run build
if %errorlevel% neq 0 (
    echo [LỖI] Quá trình build thất bại! Vui lòng kiểm tra lại.
    pause
    exit /b %errorlevel%
)

echo.
echo [2/2] Đang nén toàn bộ bản build và video media thành cow_monitoring_dist.zip...
cd /d "%~dp0"
powershell -Command "Compress-Archive -Path 'web\dist\*' -DestinationPath 'cow_monitoring_dist.zip' -Force"

echo.
echo ==============================================================================
echo [THÀNH CÔNG] File gói đã tạo: cow_monitoring_dist.zip
echo ==============================================================================
echo.
echo CÁCH TRIỂN KHAI LÊN VPS (Chọn 1 trong 2 cách):
echo.
echo ------------------------------------------------------------------------------
echo CÁCH 1: DÙNG NGINX TRỰC TIẾP TRÊN VPS (Rất nhẹ và nhanh)
echo ------------------------------------------------------------------------------
echo   1. Copy file 'cow_monitoring_dist.zip' lên VPS (Dùng WinSCP hoặc lệnh SCP):
echo      scp cow_monitoring_dist.zip root@<IP_VPS>:/var/www/
echo.
echo   2. Trên VPS, giải nén:
echo      mkdir -p /var/www/cow-monitoring
echo      unzip cow_monitoring_dist.zip -d /var/www/cow-monitoring/
echo.
echo   3. Cài Nginx và copy file web/nginx.conf vào /etc/nginx/conf.d/
echo      sudo nginx -s reload
echo.
echo ------------------------------------------------------------------------------
echo CÁCH 2: DÙNG DOCKER (Nếu VPS đã có Docker)
echo ------------------------------------------------------------------------------
echo   1. Copy thư mục 'web' lên VPS
echo   2. Chạy lệnh:
echo      docker compose -f docker-compose.web.yml up -d --build
echo.
echo ==============================================================================
echo Khách truy cập trực tiếp bằng địa chỉ IP của VPS (hoặc tên miền nếu có):
echo http://<IP_VPS>/
echo ==============================================================================
echo.
pause

