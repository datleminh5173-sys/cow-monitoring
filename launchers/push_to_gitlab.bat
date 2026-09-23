@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
title COW VISION AI PRO -- Push Project to GitLab
color 0B

echo =======================================================================
echo      COW VISION AI PRO -- DANG DU AN LEN GITLAB
echo =======================================================================
echo.

cd /d "%~dp0"
if exist "..\src" cd ..

:: Kiem tra remote gitlab
git remote get-url gitlab >nul 2>&1
if %errorlevel% neq 0 (
    echo [!] Chua cau hinh remote GitLab.
    echo.
    set /p GITLAB_URL="Nhap dia chi GitLab Repository URL cua ban (vi du: https://gitlab.com/username/cow-monitoring.git): "
    if "%GITLAB_URL%"=="" (
        echo [X] Ban chua nhap URL. Huy thao tac.
        pause
        exit /b 1
    )
    git remote add gitlab "%GITLAB_URL%"
    echo [+] Da them remote gitlab: %GITLAB_URL%
) else (
    for /f "tokens=*" %%u in ('git remote get-url gitlab') do set CURRENT_URL=%%u
    echo [*] Remote GitLab hien tai: %CURRENT_URL%
)

echo.
echo [*] Dang dong bo va day ma nguon len GitLab...
git add .
git commit -m "feat: Synchronize Cow Monitoring suite to GitLab" >nul 2>&1
git fetch gitlab main >nul 2>&1
git merge gitlab/main --allow-unrelated-histories -X ours -m "Merge GitLab remote" >nul 2>&1
git push -u gitlab main

if %errorlevel% equ 0 (
    echo.
    echo =======================================================================
    echo   [+] THANH CONG: Du an da duoc dang len GitLab!
    echo =======================================================================
) else (
    echo.
    echo [!] Push chua thanh cong. Vui long kiem tra lai quyen truy cap / Token tren GitLab.
)

pause
