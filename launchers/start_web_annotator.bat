@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
title Cow 17-Keypoint Web Annotator Server
color 0A

:start
cls
echo =======================================================================
echo              COW 17-KEYPOINT WEB ANNOTATOR SERVER
echo =======================================================================
echo.
echo  [1/3] Dang kiem tra va giai phong port 5001...

cd /d "%~dp0"
if exist "..\scripts" cd ..

:: Clear any stale server process on port 5001
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr :5001 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1

:: Tim Python Virtual Environment
set "PYTHON_BIN=python"
if exist ".venv\Scripts\python.exe" (
    set "PYTHON_BIN=.venv\Scripts\python.exe"
)

echo  [2/3] Tu dong mo trinh duyet: http://localhost:5001
start http://localhost:5001

echo  [3/3] Dang khoi chay Python Web Server tren port 5001...
echo.
echo =======================================================================
echo   Web Server dang chay tai: http://localhost:5001
echo   Moi thao tac cham se tu dong luu truc tiep tren may!
echo   Nhan Ctrl+C de dung server bat ky luc nao.
echo =======================================================================
echo.

%PYTHON_BIN% scripts/annotation_tool_web.py --port 5001

echo.
echo =======================================================================
echo   SERVER DA THOAT HOAC BI KET THUC!
echo   Nhan phim bat ky de KHOI DONG LAI SERVER (hoac dong cua so de thoat)...
echo =======================================================================
pause >nul
goto start
