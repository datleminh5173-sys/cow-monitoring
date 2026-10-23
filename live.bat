@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

set "TARGET_DIR=D:\DU_AN_DAT\cow-monitoring"

:: Neu co truyen file video tu thu muc hien tai, lay duong dan tuyet doi
set "INPUT_ARG=%~1"
set "FULL_ARG_PATH=%~f1"

if not "!INPUT_ARG!"=="" (
    if exist "!FULL_ARG_PATH!" (
        cd /d "!TARGET_DIR!"
        call "!TARGET_DIR!\start_live_stream.bat" "!FULL_ARG_PATH!"
        exit /b %ERRORLEVEL%
    )
)

cd /d "!TARGET_DIR!"
call "!TARGET_DIR!\start_live_stream.bat" %*
