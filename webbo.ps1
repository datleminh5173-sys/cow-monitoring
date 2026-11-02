$OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$rootDir = "D:\DU_AN_DAT\cow-monitoring"
$webDir = Join-Path $rootDir "web"
$urlFile = Join-Path $rootDir "public_tunnel_url.txt"
$port = 5174
$aiPort = 8090

# 1. Kiem tra & khoi chay Python AI Realtime Backend (Port 8090)
$aiRunning = $false
try {
    $conn8090 = Get-NetTCPConnection -LocalPort $aiPort -State Listen -ErrorAction Stop
    $aiRunning = $true
} catch {
    $aiRunning = $false
}

if (-not $aiRunning) {
    Write-Host "[*] Dang khoi chay Python AI Realtime Backend tren port $aiPort..." -ForegroundColor Cyan
    $pythonBin = "python"
    if (Test-Path "$rootDir\.venv\Scripts\python.exe") {
        $pythonBin = "$rootDir\.venv\Scripts\python.exe"
    }
    Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
        CommandLine = "cmd.exe /c cd /d `"$rootDir`" && `"$pythonBin`" -m src.live_stream.server --port $aiPort"
        CurrentDirectory = $rootDir
    } | Out-Null
    Start-Sleep -Seconds 2
} else {
    Write-Host "[OK] Python AI Backend (YOLO/Pose/OCR) dang chay san sang tren port $aiPort." -ForegroundColor Green
}

# 2. Kiem tra & khoi chay Web Server Vite (Port 5174)
$viteRunning = $false
try {
    $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction Stop
    $viteRunning = $true
} catch {
    $viteRunning = $false
}

if (-not $viteRunning) {
    Write-Host "[*] Dang khoi chay may chu Dashboard tren port $port..." -ForegroundColor Yellow
    Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
        CommandLine = "cmd.exe /c cd /d `"$webDir`" && npx vite --port $port --host"
        CurrentDirectory = $webDir
    } | Out-Null
    Start-Sleep -Seconds 2
} else {
    Write-Host "[OK] May chu Dashboard dang chay san sang tren port $port." -ForegroundColor Green
}

# 3. Kiem tra & khoi chay Cloudflare Tunnel (Xac thuc link con song hay da chet)
$cfRunning = $false
$cfProc = Get-Process -Name "cloudflared" -ErrorAction SilentlyContinue | Select-Object -First 1

if ($cfProc -and (Test-Path $urlFile)) {
    $raw = (Get-Content $urlFile -Raw -ErrorAction SilentlyContinue)
    if ($raw -and ($raw.Trim() -match 'https://[a-zA-Z0-9-]+\.trycloudflare\.com')) {
        $candidateUrl = $matches[0]
        try {
            $resp = Invoke-WebRequest -Uri $candidateUrl -TimeoutSec 3 -UseBasicParsing -ErrorAction Stop
            if ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 400) {
                $tunnelUrl = $candidateUrl
                $cfRunning = $true
            }
        } catch {
            $cfRunning = $false
        }
    }
}

if (-not $cfRunning) {
    Get-Process -Name "cloudflared" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    if (Test-Path $urlFile) { Remove-Item $urlFile -Force -ErrorAction SilentlyContinue }

    Write-Host "[*] Dang khoi tao link Internet cong khai moi (Cloudflare Tunnel)..." -ForegroundColor Cyan
    $pythonw = (Get-Command pythonw -ErrorAction SilentlyContinue).Source
    if (-not $pythonw) { $pythonw = "pythonw.exe" }
    $daemonPy = Join-Path $rootDir "tunnel_daemon.py"

    Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
        CommandLine = "`"$pythonw`" `"$daemonPy`""
        CurrentDirectory = $rootDir
    } | Out-Null

    $tunnelUrl = ""
    for ($i = 0; $i -lt 40; $i++) {
        Start-Sleep -Milliseconds 400
        if (Test-Path $urlFile) {
            $raw = (Get-Content $urlFile -Raw -ErrorAction SilentlyContinue)
            if ($raw -and ($raw.Trim() -match 'https://[a-zA-Z0-9-]+\.trycloudflare\.com')) {
                $tunnelUrl = $matches[0]
                break
            }
        }
    }
}

# 4. Lay IP mang WiFi noi bo (LAN)
$lanIp = "127.0.0.1"
try {
    $ipObj = Get-NetIPAddress -AddressFamily IPv4 | Where-Object { 
        $_.IPAddress -notmatch "^(127\.|169\.254\.)" -and 
        $_.InterfaceAlias -notmatch "(vEthernet|Loopback)"
    } | Select-Object -First 1
    if ($ipObj) { $lanIp = $ipObj.IPAddress }
} catch {}

# 5. Tu dong copy link public Web Khach vao Clipboard
if ($tunnelUrl) {
    try {
        Set-Clipboard -Value $tunnelUrl
    } catch {}
}

# 6. In ket qua ra man hinh voi 2 Link ro rang
Write-Host ""
Write-Host "=========================================================================================" -ForegroundColor DarkYellow
Write-Host "        SUMO ROBOTICS -- HE THONG GIAM SAT THI GIAC AI TRANG TRAI BO SUA        " -ForegroundColor Yellow
Write-Host "=========================================================================================" -ForegroundColor DarkYellow
Write-Host ""
Write-Host " [1. WEB KHACH (TH TRUE MILK - TRUNG TAM CHI HUY TRANG TRAI)]:" -ForegroundColor Cyan
Write-Host "    ► Local:       http://localhost:$port" -ForegroundColor White
Write-Host "    ► Mang LAN:    http://$($lanIp):$port" -ForegroundColor White
if ($tunnelUrl) {
    Write-Host "    ► Internet:    $tunnelUrl" -ForegroundColor White -BackgroundColor DarkGreen
    Write-Host "    (Da tu dong COPY link nay vao Clipboard! Gui link nay cho khach hang)" -ForegroundColor Yellow
} else {
    Write-Host "    ► Internet:    Dang ket noi tunnel, thu chay lai webbo sau vai giay!" -ForegroundColor Red
}
Write-Host ""
Write-Host " [2. WEB ADMIN (SUMO LIVE AI STUDIO - QUAN LY WEB KHACH & CAMERA THAT)]:" -ForegroundColor Yellow
Write-Host "    ► Local:       http://localhost:$port/?admin=1" -ForegroundColor Yellow
Write-Host "    ► Mang LAN:    http://$($lanIp):$port/?admin=1" -ForegroundColor Yellow
if ($tunnelUrl) {
    Write-Host "    ► Internet:    $tunnelUrl/?admin=1" -ForegroundColor Yellow
}
Write-Host ""
Write-Host " [3. CONG CU PHAT CAMERA THAT (SUMO VIDEO BROADCASTER)]:" -ForegroundColor Green
Write-Host "    ► Huong dan:   Go lenh 'cam' tren bat ky cua so CMD nao de mo Tool!" -ForegroundColor White
Write-Host "    ► Web Tool:    http://localhost:8554" -ForegroundColor Cyan
Write-Host "    ► Chuc nang:   Chon Webcam/RTSP/MP4 -> Bam 'KET NOI VAO WEBBO' -> AI Realtime chay ngay!" -ForegroundColor Gray
Write-Host "=========================================================================================" -ForegroundColor DarkYellow
Write-Host ""

# 7. Mo trinh duyet vao Web Khach
Start-Process "http://localhost:$port"
