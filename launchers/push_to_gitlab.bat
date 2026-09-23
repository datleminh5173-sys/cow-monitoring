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

:: Buoc 1: Dong bo ref moi nhat tu GitLab (tranh loi stale ref / cannot lock ref)
echo [*] Dang cap nhat trang thai moi nhat tu GitLab...
git fetch gitlab --prune
if %errorlevel% neq 0 (
    echo.
    echo [X] Khong the ket noi toi GitLab. Kiem tra mang / quyen truy cap / Token.
    pause
    exit /b 1
)

:: Buoc 2: Merge thay doi tu remote neu co (bo qua neu da dong bo)
git merge gitlab/main --allow-unrelated-histories -X ours -m "Merge GitLab remote" >nul 2>&1

:: Buoc 3: Push len GitLab
git push -u gitlab main

:: Buoc 4: Neu push that bai do ref remote vua thay doi -> dong bo lai va thu push lan 2
if %errorlevel% neq 0 (
    echo.
    echo [!] Push lan 1 chua thanh cong. Dang dong bo lai ref va thu lai...
    git fetch gitlab --prune
    git merge gitlab/main --allow-unrelated-histories -X ours -m "Merge GitLab remote" >nul 2>&1
    git push -u gitlab main
)

if %errorlevel% equ 0 (
    echo.
    echo =======================================================================
    echo   [+] THANH CONG: Du an da duoc dang len GitLab!
    echo =======================================================================
) else (
    echo.
    echo [!] Push chua thanh cong.
    echo     - Neu loi 403/Authentication: kiem tra lai quyen truy cap / Token tren GitLab.
    echo     - Neu loi "cannot lock ref": chay lai script nay (remote vua bi thay doi).
)

pause
