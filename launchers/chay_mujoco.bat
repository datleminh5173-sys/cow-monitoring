@echo off
setlocal
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
set PYTHONUTF8=1
title SUMO ROBOTIC - MuJoCo 3D Physics Simulation

cd /d "%~dp0.."

echo =========================================================================
echo    SUMO ROBOTIC / TH TRUE MILK - MUJOCO 3D DIGITAL TWIN
echo =========================================================================
echo.
echo [*] Kiem tra moi truong Python (.venv)...

if not exist ".venv\Scripts\python.exe" (
    echo [ERROR] Khong tim thay .venv\Scripts\python.exe!
    pause
    exit /b 1
)

echo [OK] Python .venv da san sang.
echo.
echo =========================================================================
echo  CHON CHE DO MO PHONG (Nhan phim 1, 2, 3 hoac 4):
echo    [1] Mo hinh Bo 4 chan 3D (Giao dien tuong tac day du, goc)
echo    [2] Mo hinh Bo 4 chan buoc di tu dong (Trot Gait Simulation)
echo    [3] Mo phong Con lac kep vat ly (Double Pendulum Demo)
echo    [4] Thoat
echo =========================================================================
choice /c 1234 /n /m "Lua chon cua ban [1/2/3/4]: "

if errorlevel 4 goto END
if errorlevel 3 goto RUN_PENDULUM
if errorlevel 2 goto RUN_GAIT
if errorlevel 1 goto RUN_NATIVE

:RUN_NATIVE
echo.
echo [*] Dang khoi dong Giao dien 3D tuong tac...
echo [*] Meo: Nhan phim SPACE tren cua so 3D de Play / Pause vat ly.
echo [*] Dong cua so 3D de quay lai.
.venv\Scripts\python.exe scripts\run_simulation.py --model models\simulation\cow_quadruped.xml
goto END

:RUN_GAIT
echo.
echo [*] Dang khoi dong mo phong buoc di tu dong...
.venv\Scripts\python.exe scripts\run_simulation.py --model models\simulation\cow_quadruped.xml --gait
goto END

:RUN_PENDULUM
echo.
echo [*] Dang khoi chay Con lac kep...
.venv\Scripts\python.exe scripts\run_simulation.py --model test_model.xml
goto END

:END
echo.
echo [*] Ket thuc chuong trinh.
pause
