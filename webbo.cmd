@echo off
setlocal
chcp 65001 >nul
title SUMO ROBOTIC - Cow Monitoring Dashboard (webbo)

set "WEB_DIR=D:\DU_AN_DAT\cow-monitoring\web"
set "PORT=5174"

:: Kiem tra neu server da dang chay san tren port 5174
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $c = Get-NetTCPConnection -LocalPort %PORT% -State Listen -ErrorAction Stop; exit 0 } catch { exit 1 }"
if %ERRORLEVEL% EQU 0 (
    echo [OK] May chu Dashboard dang chay san sang!
    echo Dang mo trinh duyet: http://localhost:%PORT%
    start http://localhost:%PORT%
    exit /b 0
)

:: Neu chua chay, khoi dong ngam va mo trinh duyet
echo [*] Dang khoi chay may chu Dashboard tren port %PORT%...
start /min "CowMonitoringWeb" cmd /c "cd /d "%WEB_DIR%" && npx vite --port %PORT% --host"
timeout /t 2 /nobreak >nul
echo [OK] Dang mo trinh duyet: http://localhost:%PORT%
start http://localhost:%PORT%
