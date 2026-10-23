@echo off
chcp 65001 >nul
title HE THONG THU THAP DU LIEU 6 CAMERA CHUONG BO - AI COW MONITORING
color 0A

echo ===============================================================================
echo      HE THONG THU THAP DU LIEU VIDEO CHUONG BO VA MANG AN AI TU DONG
echo ===============================================================================
echo  [+] Kiem tra ket noi mang LAN 192.168.1.x...
echo  [+] Luu tru video truc tiep vao 2 o cung NVMe (E: va F:)...
echo  [+] 6 Luong video RTSP 4MP ghi song song (FFmpeg Stream Copy, CPU ~1%%)...
echo  [+] Bam [Ctrl + C] de ket thuc ghi va luu video an toan.
echo ===============================================================================
echo.

python "d:\DU_AN_DAT\cow-monitoring\scripts\record_multi_rtsp.py"

echo.
echo He thong da dung lai. Bam phim bat ky de thoat...
pause >nul
