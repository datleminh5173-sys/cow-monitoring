@echo off
title Cow 16-Keypoint Web Annotator Server
color 0A

:start
cls
echo =======================================================================
echo              COW 16-KEYPOINT WEB ANNOTATOR SERVER
echo =======================================================================
echo.
echo  [1/2] Dang kiem tra ket noi ^& khoi dong Web Server...

cd /d "%~dp0"

:: Clear any stale server process on port 5001
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr :5001 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1

:: Lay dia chi IP LAN thuc (Wi-Fi/Ethernet) cho Macbook (loai bo WSL, Hyper-V, VirtualBox)
set "LAN_IP=127.0.0.1"
for /f "tokens=*" %%a in ('powershell -NoProfile -Command "$ip = (Get-NetIPAddress -AddressFamily IPv4 -Type Unicast | Where-Object { $_.InterfaceAlias -notlike '*WSL*' -and $_.InterfaceAlias -notlike '*vEthernet*' -and $_.InterfaceAlias -notlike '*Loopback*' -and $_.InterfaceAlias -notlike '*Virtual*' -and $_.IPAddress -notlike '169.254*' -and $_.IPAddress -ne '127.0.0.1' } | Select-Object -ExpandProperty IPAddress | Select-Object -First 1); Write-Output $ip"') do set "LAN_IP=%%a"

echo.
echo =======================================================================
echo  WEB SERVER DA SAN SANG SU DUNG!
echo.
echo  👉 1. Truy cap tren May tinh nay (Local):
echo     http://localhost:5001
echo.
echo  👉 2. Truy cap tren MacBook / Dien thoai CUNG MANG WI-FI (LAN):
echo     http://%LAN_IP%:5001
echo.
echo  👉 3. Truy cap ONLINE TU XA (4G / Ngoai duong / Internet):
echo     (Link https://xxx.trycloudflare.com se hien thi ngay ben duoi trong 2 giay)
echo.
echo  ⚠️  Moi thao tac cham tu xa se tu dong luu thang ve o D:\ tren may nay!
echo  💡 LUU Y CHONG SAP: Neu lo tay nhap chuot vao man hinh va thay chu
echo      'Select' / 'Mark' tren thanh tieu de, hay nhan ESC hoac ENTER de
echo      chay tiep (vi Windows dung Server khi boi den chu).
echo =======================================================================
echo.

:: Auto open browser locally
start http://localhost:5001

:: Start Python Web Server with Cloudflare Tunnel
python scripts/annotation_tool_web.py --port 5001

echo.
echo =======================================================================
echo  ⚠️ SERVER DA THOAT HOAC BI KET THUC!
echo  Nhan phim bat ky de KHOI DONG LAI SERVER (hoac dong cua so de thoat)...
echo =======================================================================
pause >nul
goto start

