# ==============================================================================
# SUMO ROBOTICS & TH TRUE MILK - COW MONITORING LAUNCHER (WEBBO)
# Tu dong khoi chay Vite + Cloudflare Tunnel cho phep may khac WiFi truy cap
# ==============================================================================

$rootDir = "D:\DU_AN_DAT\cow-monitoring"
$webDir = Join-Path $rootDir "web"
$cloudflaredExe = Join-Path $rootDir "cloudflared.exe"
$port = 5174
$logPath = Join-Path $env:TEMP "cloudflared_cow_monitoring.log"

# 1. Kiem tra va khoi chay may chu Vite tren port 5174
$viteRunning = $false
try {
    $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction Stop
    $viteRunning = $true
} catch {
    $viteRunning = $false
}

if (-not $viteRunning) {
    Write-Host "[*] Dang khoi chay may chu Dashboard (Vite) tren port $port..." -ForegroundColor Yellow
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c cd /d `"$webDir`" && npx vite --port $port --host" -WindowStyle Hidden
    Start-Sleep -Seconds 2
} else {
    Write-Host "[OK] May chu Dashboard dang chay san sang tren port $port." -ForegroundColor Green
}

# 2. Kiem tra va khoi chay Cloudflare Tunnel (Tao link public ra Internet)
$cfRunning = $false
$tunnelUrl = ""

$cfProc = Get-Process -Name "cloudflared" -ErrorAction SilentlyContinue | Select-Object -First 1
if ($cfProc) {
    if (Test-Path $logPath) {
        $logContent = Get-Content $logPath -Raw -ErrorAction SilentlyContinue
        if ($logContent -match 'https://[a-zA-Z0-9-]+\.trycloudflare\.com') {
            $tunnelUrl = $matches[0]
            $cfRunning = $true
        }
    }
}

if (-not $cfRunning) {
    Get-Process -Name "cloudflared" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    Remove-Item $logPath -Force -ErrorAction SilentlyContinue

    Write-Host "[*] Dang ket noi Cloudflare Tunnel de tao duong link Internet ngoai mang..." -ForegroundColor Cyan
    $cmdArgs = "/c start `"CloudflareTunnel`" /min `"$cloudflaredExe`" tunnel --logfile `"$logPath`" --url http://localhost:$port"
    Start-Process -FilePath "cmd.exe" -ArgumentList $cmdArgs -WindowStyle Hidden

    for ($i = 0; $i -lt 25; $i++) {
        Start-Sleep -Milliseconds 400
        if (Test-Path $logPath) {
            $logContent = Get-Content $logPath -Raw -ErrorAction SilentlyContinue
            if ($logContent -match 'https://[a-zA-Z0-9-]+\.trycloudflare\.com') {
                $tunnelUrl = $matches[0]
                break
            }
        }
    }
}

# 3. Tim IP LAN cung WiFi noi bo
$lanIp = "127.0.0.1"
try {
    $ipObj = Get-NetIPAddress -AddressFamily IPv4 | Where-Object { 
        $_.IPAddress -notmatch "^127\." -and 
        $_.IPAddress -notmatch "^169\.254\." -and 
        $_.InterfaceAlias -notmatch "vEthernet" -and 
        $_.InterfaceAlias -notmatch "Loopback"
    } | Select-Object -First 1
    if ($ipObj) { $lanIp = $ipObj.IPAddress }
} catch {}

# 4. Copy link vao Clipboard
if ($tunnelUrl) {
    try {
        Set-Clipboard -Value $tunnelUrl
    } catch {}
}

# 5. In ket qua ra man hinh
Write-Host ""
Write-Host "================================================================================" -ForegroundColor DarkCyan
Write-Host "   SUMO ROBOTICS AND TH TRUE MILK - HE THONG GIAM SAT BO SUA AI" -ForegroundColor Yellow
Write-Host "================================================================================" -ForegroundColor DarkCyan
Write-Host ""
if ($tunnelUrl) {
    Write-Host " [LINK CONG KHAI CHO MAY KHAC - KHAC WIFI / 4G / INTERNET TOAN CAU]:" -ForegroundColor Green
    Write-Host "    $tunnelUrl" -ForegroundColor White -BackgroundColor DarkGreen
    Write-Host "    (Da tu dong COPY link nay vao Clipboard! Chi can Ctrl+V de gui cho nguoi khac)" -ForegroundColor Yellow
} else {
    Write-Host " [!] Khong the lay duong link Cloudflare tu dong. Kiem tra file cloudflared.exe" -ForegroundColor Red
}
Write-Host ""
Write-Host " [LINK CUNG MANG WIFI - NOI BO LAN]:" -ForegroundColor Cyan
Write-Host "    http://$($lanIp):$port" -ForegroundColor White
Write-Host ""
Write-Host " [LINK TREN MAY HIEN TAI - LOCAL]:" -ForegroundColor Gray
Write-Host "    http://localhost:$port" -ForegroundColor White
Write-Host "================================================================================" -ForegroundColor DarkCyan
Write-Host ""

# 6. Mo trinh duyet tren may hien tai
Start-Process "http://localhost:$port"
