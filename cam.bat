@echo off
chcp 65001 >nul
title SUMO VIDEO BROADCASTER -- TRẠM PHÁT CAMERA THẬT
color 0B

cd /d "%~dp0"

:: Tim Python Runtime
set "PYTHON_BIN=python"
if exist ".venv\Scripts\python.exe" (
    set "PYTHON_BIN=.venv\Scripts\python.exe"
)

echo.
echo =======================================================================
echo      SUMO VIDEO BROADCASTER -- TRẠM PHÁT CAMERA THẬT
echo      Web Studio: http://localhost:8554
echo      Nhập cam vô đây để phát luồng trực tiếp sang Webbo
echo =======================================================================
echo.

%PYTHON_BIN% -m src.broadcaster.app --port 8554
pause

