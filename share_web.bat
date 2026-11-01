@echo off
title Chia Se Web Ra Internet (Cloudflare Tunnel)
echo ============================================================
echo   HE THONG QUAN LY TRANG TRAI BO SUA - CHIA SE LINK PUBLIC
echo ============================================================
echo.
echo Dang khoi tao duong link cong khai cho nguoi khac mang xem...
echo.
.\cloudflared.exe tunnel --url http://localhost:5174
pause
