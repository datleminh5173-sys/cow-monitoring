@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
title COW VISION AI PRO -- Upload Models to Hugging Face
color 0A

echo =======================================================================
echo      COW VISION AI PRO -- DONG BO MODEL LEN HUGGING FACE
echo      Repo: voliber/cow-monitoring-models (Private)
echo =======================================================================
echo.

cd /d "%~dp0"
if exist "..\src" cd ..

:: Tim Python Runtime
set "PYTHON_BIN=python"
if exist ".venv\Scripts\python.exe" (
    set "PYTHON_BIN=.venv\Scripts\python.exe"
)

echo [*] Dang tien hanh dong bo tat ca cac model len Hugging Face...
echo.

%PYTHON_BIN% scripts\upload_all_models.py

echo.
echo =======================================================================
echo      HOAN TAT DONG BO MODEL!
echo =======================================================================
pause
