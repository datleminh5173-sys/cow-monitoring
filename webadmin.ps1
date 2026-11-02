# ==============================================================================
# SUMO ROBOTICS -- LAUNCHER CHO WEB ADMIN (LIVE AI STUDIO & DIEU KHIEN WEB KHACH)
# ==============================================================================

$OutputEncoding = [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = "SUMO ROBOTICS -- Master Admin Live Studio"

$WorkspaceDir = "D:\DU_AN_DAT\cow-monitoring"
Set-Location -Path $WorkspaceDir

Write-Host ""
Write-Host "==============================================================================" -ForegroundColor DarkYellow
Write-Host "       SUMO ROBOTICS -- MASTER ADMIN LIVE STUDIO & REMOTE CONTROL HUB        " -ForegroundColor Yellow
Write-Host "       He thong dieu khien thoi gian thuc thi giac AI va Web Khach TH Milk   " -ForegroundColor Cyan
Write-Host "==============================================================================" -ForegroundColor DarkYellow
Write-Host ""

function Start-HiddenProcess([string]$cmdLine, [string]$workDir) {
    $startup = New-CimInstance -ClassName Win32_ProcessStartup -Property @{ ShowWindow = [uint16]0 } -ClientOnly
    $procArgs = @{
        CommandLine = $cmdLine
        CurrentDirectory = $workDir
        ProcessStartupInformation = $startup
    }
    Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments $procArgs | Out-Null
}

# 1. Kiem tra xem Vite tren port 5174 co dang chay khong
$ViteRunning = $false
try {
    $conn = Test-NetConnection -ComputerName 127.0.0.1 -Port 5174 -WarningAction SilentlyContinue
    if ($conn.TcpTestSucceeded) {
        $ViteRunning = $true
    }
} catch {}

if (-not $ViteRunning) {
    Write-Host "[1/3] Khoi dong Web Server tren port 5174 (chay ngam)..." -ForegroundColor Cyan
    $webDir = Join-Path $WorkspaceDir "web"
    Start-HiddenProcess "cmd.exe /c cd /d `"$webDir`" && npx vite --port 5174 --host" $webDir
    Start-Sleep -Seconds 2
} else {
    Write-Host "[1/3] Web Server da san sang tren port 5174." -ForegroundColor Green
}

# 2. Kiem tra tien trinh Cloudflare Tunnel
$TunnelFile = Join-Path $WorkspaceDir "public_tunnel_url.txt"
$cfProc = Get-Process -Name "cloudflared" -ErrorAction SilentlyContinue | Select-Object -First 1

if (-not $cfProc) {
    Write-Host "[*] Dang khoi dong Cloudflare Tunnel de lay link Internet..." -ForegroundColor Yellow
    $cfExe = Join-Path $WorkspaceDir "cloudflared.exe"
    if (Test-Path $cfExe) {
        Start-Process -FilePath $cfExe -ArgumentList "tunnel", "--url", "http://localhost:5174" -WindowStyle Hidden
        Start-Sleep -Seconds 4
    }
}

$PublicUrl = ""
if (Test-Path $TunnelFile) {
    $PublicUrl = (Get-Content $TunnelFile -Raw).Trim()
}

# Lay dia chi IP LAN
$LanIp = "127.0.0.1"
try {
    $LanIp = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { 
        $_.IPAddress -notlike "127.*" -and 
        $_.IPAddress -notlike "169.254.*" -and 
        $_.InterfaceAlias -notlike "*vEthernet*" -and 
        $_.InterfaceAlias -notlike "*Virtual*" -and 
        $_.InterfaceAlias -notlike "*Loopback*" 
    } | Select-Object -First 1).IPAddress
} catch {}

$LocalAdminUrl = "http://localhost:5174/?admin=1"
$LocalClientUrl = "http://localhost:5174/"
$PublicAdminUrl = if ($PublicUrl) { "$PublicUrl/?admin=1" } else { "http://${LanIp}:5174/?admin=1" }
$PublicClientUrl = if ($PublicUrl) { $PublicUrl } else { "http://${LanIp}:5174/" }

# Copy link Admin vao Clipboard
try {
    Set-Clipboard -Value $LocalAdminUrl
} catch {}

Write-Host "[2/3] Tu dong mo trinh duyet Web Admin..." -ForegroundColor Cyan
Start-Process $LocalAdminUrl

Write-Host ""
Write-Host "==============================================================================" -ForegroundColor DarkYellow
Write-Host "                     LIEN KET DIEU HANH VA GIAM SAT                           " -ForegroundColor Green
Write-Host "==============================================================================" -ForegroundColor DarkYellow
Write-Host ""
Write-Host " [WEB ADMIN] (SUMO LIVE AI STUDIO):" -ForegroundColor Yellow
Write-Host "    ► Local:   $LocalAdminUrl" -ForegroundColor White
if ($PublicUrl) {
    Write-Host "    ► Online:  $PublicAdminUrl" -ForegroundColor Green
} else {
    Write-Host "    ► Mang LAN:$PublicAdminUrl" -ForegroundColor Gray
}
Write-Host "    (Da tu dong copy link Local vao Clipboard!)" -ForegroundColor DarkGray
Write-Host ""
Write-Host " [WEB KHACH] (TH TRUE MILK DASHBOARD):" -ForegroundColor Cyan
Write-Host "    ► Local:   $LocalClientUrl" -ForegroundColor White
if ($PublicUrl) {
    Write-Host "    ► Online:  $PublicClientUrl" -ForegroundColor Green
} else {
    Write-Host "    ► Mang LAN:$PublicClientUrl" -ForegroundColor Gray
}
Write-Host ""
Write-Host " [REALTIME LIVE SYNC] KICH HOAT (DA HOAT DONG)" -ForegroundColor Green
Write-Host "    Moi thay doi tren Web Admin (bat/tat Box, Pose, che do man hinh, thanh" -ForegroundColor DarkGray
Write-Host "    truot do nhay, ban canh bao, phat Intro) lap tuc ep sang Web Khach!" -ForegroundColor DarkGray
Write-Host "==============================================================================" -ForegroundColor DarkYellow
Write-Host ""
