# ==============================================================================
# HỆ THỐNG ĐIỀU HÀNH GIÁM SÁT CAMERA ĐÀN BÒ THÔNG MINH (RTX 5060 Ti CUDA)
# ==============================================================================

$OutputEncoding = [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$env:NO_BROWSER_AUTO = "1"

$WorkspaceDir = "D:\DU_AN_DAT\cow-monitoring"
$SubCommand = if ($args.Count -gt 0) { $args[0].ToLower() } else { "start" }

function Stop-FarmServices {
    Write-Host '[*] Dang dung cac tien trinh tren cong 8554, 8090, 5173...' -ForegroundColor Yellow
    $ports = @(8554, 8090, 5173)
    foreach ($p in $ports) {
        $lines = netstat -ano | Select-String ":$p\s+.*LISTENING"
        foreach ($line in $lines) {
            $parts = ($line.ToString().Trim() -split '\s+')
            $pidToKill = $parts[-1]
            if ($pidToKill -and $pidToKill -ne '0') {
                try {
                    Stop-Process -Id ([int]$pidToKill) -Force -ErrorAction SilentlyContinue
                } catch {}
            }
        }
    }
    Write-Host '[OK] Da giai phong toan bo dich vu.' -ForegroundColor Green
}

function Get-PortStatus([int]$port) {
    $found = netstat -ano | Select-String ":$port\s+.*LISTENING"
    return ($null -ne $found)
}

if ($SubCommand -eq "stop") {
    Stop-FarmServices
    exit 0
}

if ($SubCommand -eq "status") {
    Write-Host '==============================================================================' -ForegroundColor DarkCyan
    Write-Host '                TRANG THAI HE THONG GIAM SAT CAMERA AI                        ' -ForegroundColor Cyan
    Write-Host '==============================================================================' -ForegroundColor DarkCyan
    
    $simOk = Get-PortStatus 8554
    $aiOk  = Get-PortStatus 8090
    $webOk = Get-PortStatus 5173

    if ($simOk) {
        Write-Host ' [ONLINE]  Bo Gia Lap Camera (Port 8554)  : http://localhost:8554/api/cameras' -ForegroundColor Green
    } else {
        Write-Host ' [OFFLINE] Bo Gia Lap Camera (Port 8554)  : Chua chay' -ForegroundColor DarkGray
    }

    if ($aiOk) {
        Write-Host ' [ONLINE]  AI Inference Server (Port 8090): http://localhost:8090 [YOLO26 Master]' -ForegroundColor Green
    } else {
        Write-Host ' [OFFLINE] AI Inference Server (Port 8090): Chua chay' -ForegroundColor DarkGray
    }

    if ($webOk) {
        Write-Host ' [ONLINE]  Web Dashboard IOC (Port 5173)  : http://localhost:5173' -ForegroundColor Green
    } else {
        Write-Host ' [OFFLINE] Web Dashboard IOC (Port 5173)  : Chua chay' -ForegroundColor DarkGray
    }
    Write-Host '==============================================================================' -ForegroundColor DarkCyan
    exit 0
}

if ($SubCommand -eq "restart") {
    Stop-FarmServices
    Start-Sleep -Seconds 1
}

# --- DEFAULT: START ALL SERVICES SAFELY ---
Write-Host ''
Write-Host '==============================================================================' -ForegroundColor DarkGreen
Write-Host '       🐄 KHOI CHAY HE THONG GIAM SAT CAMERA TRANG TRAI AI THAT               ' -ForegroundColor Green
Write-Host '       GPU: NVIDIA GeForce RTX 5060 Ti [CUDA 13.0] - YOLO26 Master            ' -ForegroundColor Cyan
Write-Host '==============================================================================' -ForegroundColor DarkGreen
Write-Host ''

# 1. Khoi chay Camera Simulator (Port 8554)
$simRunning = Get-PortStatus 8554
if (-not $simRunning) {
    Write-Host '[1/3] Dang khoi chay Bo Gia Lap 8 Kenh Camera (Port 8554)...' -ForegroundColor Yellow
    $simCmd = "python `"$WorkspaceDir\scripts\camera_simulator.py`""
    Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
        CommandLine = $simCmd
        CurrentDirectory = $WorkspaceDir
    } | Out-Null
    Start-Sleep -Seconds 2
} else {
    Write-Host '[1/3] Bo Gia Lap Camera da chay san sang tren Port 8554.' -ForegroundColor Green
}

# 2. Khoi chay AI Inference Server (Port 8090)
$aiRunning = Get-PortStatus 8090
if (-not $aiRunning) {
    Write-Host '[2/3] Dang khoi chay Live AI PyTorch Server tren RTX 5060 Ti (Port 8090)...' -ForegroundColor Yellow
    $aiCmd = "python -m src.live_stream.server --port 8090"
    Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
        CommandLine = $aiCmd
        CurrentDirectory = $WorkspaceDir
    } | Out-Null
    Start-Sleep -Seconds 3
} else {
    Write-Host '[2/3] AI Inference Server da chay san sang tren Port 8090.' -ForegroundColor Green
}

# 3. Khoi chay Web Dashboard IOC (Port 5173)
$webRunning = Get-PortStatus 5173
if (-not $webRunning) {
    Write-Host '[3/3] Dang khoi chay Web Dashboard (Port 5173)...' -ForegroundColor Yellow
    $webDir = Join-Path $WorkspaceDir "web"
    $webCmd = "cmd.exe /c npx vite --port 5173 --host"
    Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
        CommandLine = $webCmd
        CurrentDirectory = $webDir
    } | Out-Null
    Start-Sleep -Seconds 2
} else {
    Write-Host '[3/3] Web Dashboard da chay san sang tren Port 5173.' -ForegroundColor Green
}

# 4. Mo trinh duyet toi Dashboard
Write-Host ''
Write-Host '==============================================================================' -ForegroundColor DarkGreen
Write-Host '  ✅ HE THONG DA SAN SANG HOAT DONG!' -ForegroundColor Green
Write-Host '  - Trung Tam Dieu Hanh IOC : http://localhost:5173' -ForegroundColor White
Write-Host '  - Luong Video AI Truc Tiep: http://localhost:8090' -ForegroundColor White
Write-Host '  - Danh Muc 8 Camera IP    : http://localhost:8554/api/cameras' -ForegroundColor White
Write-Host ''
Write-Host '  [Lenh ho tro: cam stop (dung) | cam status (kiem tra) | cam restart (khoi dong lai)]' -ForegroundColor DarkGray
Write-Host '==============================================================================' -ForegroundColor DarkGreen
Write-Host ''

Start-Process "http://localhost:5173"
