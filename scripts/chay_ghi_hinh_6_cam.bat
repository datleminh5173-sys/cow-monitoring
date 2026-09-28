@echo off
chcp 65001 >nul
title HE THONG GHI HINH 6 CAMERA DI DONG - COW AI
color 0A

echo ======================================================================
echo    HE THONG THU THAP DU LIEU CAMERA TU DONG (6 LUONG CHAT LUONG CAO)
echo ======================================================================
echo.
echo [1] Kiem tra ket noi mang va thu vien Python...
python -c "import cv2, subprocess; print('OK: Python va OpenCV da san sang.')" 2>nul
if %errorlevel% neq 0 (
    echo [LOI] Khong tim thay Python! Vui long kiem tra lai moi truong Python.
    pause
    exit /b
)

echo [2] Bat dau qua trinh ghi hinh 6 camera ve o dia...
echo Video se duoc luu tai thu muc: data\sources\raw\videos\
echo.
echo [Luu y] De dung ghi hinh bat ky luc nao, hay bam to hop phim: Ctrl + C
echo.

python scripts\record_multi_rtsp.py

echo.
echo ======================================================================
echo    DA DUNG GHI HINH VA HOAN TAT LUU VIDEO VAO O CUNG!
echo ======================================================================
pause
