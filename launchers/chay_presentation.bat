@echo off
chcp 65001 >nul
title TH True Milk - AI Cow Monitoring Executive Presentation

echo =========================================================================
echo    TH TRUE MILK AI COW MONITORING - EXECUTIVE PRESENTATION APP
echo =========================================================================
echo.
echo [*] Dang khoi dong Web Presentation & Live Command Center...
cd /d "D:\DU_AN_DAT\cow-monitoring\presentation-app"

:: Mo trinh duyet sau 2 giay
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:5173"

:: Chay Vite Dev Server
npm run dev
