@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
title Cow 16-Keypoint Web Annotator Server (chambo)
color 0A

set "PROJECT_ROOT=D:\DU_AN_DAT\cow-monitoring"
cd /d "%PROJECT_ROOT%"

:: Tim Python Virtual Environment
set "PYTHON_BIN=%PROJECT_ROOT%\.venv\Scripts\python.exe"
if not exist "%PYTHON_BIN%" (
    set "PYTHON_BIN=python"
)

:: Neu co tham so tuy bien thi truyen truc tiep vao script
if not "%~1"=="" (
    "%PYTHON_BIN%" "%PROJECT_ROOT%\scripts\annotation_tool_web.py" %*
    exit /b %ERRORLEVEL%
)

set "PORT=5001"

echo =======================================================================
echo          🐮 COW 16-KEYPOINT WEB ANNOTATOR (CHẤM BÒ) 🐮
echo =======================================================================
echo.
echo  [1/3] Dang kiem tra va giai phong port %PORT% neu bi treo...
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr :%PORT% ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1

echo  [2/3] Tu dong mo trinh duyet: http://localhost:%PORT%
start http://localhost:%PORT%

echo  [3/3] Dang khoi chay Python Web Server tren port %PORT%...
echo.
echo =======================================================================
echo   Web Server dang chay tai: http://localhost:%PORT%
echo   Moi thao tac cham se tu dong luu truc tiep tren may!
echo   Nhan Ctrl+C de dung server bat ky luc nao.
echo =======================================================================
echo.

"%PYTHON_BIN%" "%PROJECT_ROOT%\scripts\annotation_tool_web.py" --port %PORT%
