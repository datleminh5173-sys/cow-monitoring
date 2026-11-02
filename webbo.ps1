$OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$rootDir = "D:\DU_AN_DAT\cow-monitoring"
$webDir = Join-Path $rootDir "web"
$urlFile = Join-Path $rootDir "public_tunnel_url.txt"
$port = 5174
$aiPort = 8090

$SubCommand = if ($args.Count -gt 0) { $args[0].ToLower() } else { "all" }

function Start-HiddenProcess([string]$cmdLine, [string]$workDir) {
    $startup = New-CimInstance -ClassName Win32_ProcessStartup -Property @{ ShowWindow = [uint16]0 } -ClientOnly
    $procArgs = @{
        CommandLine = $cmdLine
        CurrentDirectory = $workDir
        ProcessStartupInformation = $startup
    }
    Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments $procArgs | Out-Null
}

function Stop-WebboServices {
    Write-Host '[*] Dang dung cac tien trinh webbo tren cong 5174, 8090 va Cloudflare...' -ForegroundColor Yellow
    $ports = @($port, $aiPort)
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
    Get-Process -Name "cloudflared" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    if (Test-Path $urlFile) { Remove-Item $urlFile -Force -ErrorAction SilentlyContinue }
    Write-Host '[OK] Da giai phong toan bo tien trinh webbo.' -ForegroundColor Green
}

function Get-PortStatus([int]$p) {
    $found = netstat -ano | Select-String ":$p\s+.*LISTENING"
    return ($null -ne $found)
}

if ($SubCommand -eq "stop") {
    Stop-WebboServices
    exit 0
}

if ($SubCommand -eq "status") {
    $aiConn = Get-PortStatus $aiPort
    $webConn = Get-PortStatus $port
    $cfProc = Get-Process -Name "cloudflared" -ErrorAction SilentlyContinue | Select-Object -First 1
    Write-Host "==========================================================================" -ForegroundColor DarkYellow
    Write-Host "                   TRANG THAI DICH VU WEBBO                               " -ForegroundColor Yellow
    Write-Host "==========================================================================" -ForegroundColor DarkYellow
    Write-Host "  - Python AI Backend (Port 8090) : $(if ($aiConn) { '[ONLINE]' } else { '[OFFLINE]' })" -ForegroundColor $(if ($aiConn) { 'Green' } else { 'DarkGray' })
    Write-Host "  - Web Dashboard     (Port 5174) : $(if ($webConn) { '[ONLINE]' } else { '[OFFLINE]' })" -ForegroundColor $(if ($webConn) { 'Green' } else { 'DarkGray' })
    Write-Host "  - Cloudflare Tunnel (Internet)  : $(if ($cfProc) { '[ONLINE]' } else { '[OFFLINE]' })" -ForegroundColor $(if ($cfProc) { 'Green' } else { 'DarkGray' })
    Write-Host "==========================================================================" -ForegroundColor DarkYellow
    exit 0
}

if ($SubCommand -eq "restart") {
    Stop-WebboServices
    Start-Sleep -Seconds 1
}

# 1. Kiem tra & khoi chay Python AI Realtime Backend (Port 8090) - CHAY NGAM HOAN TOAN
$aiRunning = Get-PortStatus $aiPort

if (-not $aiRunning) {
    Write-Host "[*] Dang khoi chay Python AI Realtime Backend tren port $aiPort (chay ngam)..." -ForegroundColor Cyan
    $pythonBin = "python"
    if (Test-Path "$rootDir\.venv\Scripts\python.exe") {
        $pythonBin = "$rootDir\.venv\Scripts\python.exe"
    }
    Start-HiddenProcess "cmd.exe /c cd /d `"$rootDir`" && `"$pythonBin`" -m src.live_stream.server --port $aiPort" $rootDir
    Start-Sleep -Seconds 2
} else {
    Write-Host "[OK] Python AI Backend (YOLO/Pose/OCR) dang chay san sang tren port $aiPort." -ForegroundColor Green
}

# 2. Kiem tra & khoi chay Web Server Vite (Port 5174) - CHAY NGAM HOAN TOAN (KHONG HIEN CUA SO CMD)
$viteRunning = Get-PortStatus $port

if (-not $viteRunning) {
    Write-Host "[*] Dang khoi chay may chu Dashboard tren port $port (chay ngam)..." -ForegroundColor Yellow
    Start-HiddenProcess "cmd.exe /c cd /d `"$webDir`" && npx vite --port $port --host" $webDir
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

    Write-Host "[*] Dang khoi tao link Internet cong khai (Cloudflare Tunnel)..." -ForegroundColor Cyan
    $pythonw = (Get-Command pythonw -ErrorAction SilentlyContinue).Source
    if (-not $pythonw) { $pythonw = "pythonw.exe" }
    $daemonPy = Join-Path $rootDir "tunnel_daemon.py"

    Start-HiddenProcess "`"$pythonw`" `"$daemonPy`"" $rootDir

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

# 5. Link Public cho Khach va Admin
$adminInternetUrl = if ($tunnelUrl) { "$tunnelUrl/?admin=1" } else { "http://${lanIp}:$port/?admin=1" }
$clientInternetUrl = if ($tunnelUrl) { $tunnelUrl } else { "http://${lanIp}:$port" }

# Tu dong copy link public Web Khach vao Clipboard
if ($tunnelUrl) {
    try {
        Set-Clipboard -Value $tunnelUrl
    } catch {}
}

# 6. In ket qua ra man hinh voi day du ca 2 link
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
Write-Host " [2. WEB ADMIN (SUMO LIVE AI STUDIO - CAU HINH AI & DIEU KHIEN WEB KHACH)]:" -ForegroundColor Yellow
Write-Host "    ► Local:       http://localhost:$port/?admin=1" -ForegroundColor White
Write-Host "    ► Mang LAN:    http://$($lanIp):$port/?admin=1" -ForegroundColor White
if ($tunnelUrl) {
    Write-Host "    ► Internet:    $adminInternetUrl" -ForegroundColor White -BackgroundColor DarkBlue
    Write-Host "    (Dung link nay neu ban muon dieu khien AI tu xa tren dien thoai/laptop)" -ForegroundColor Cyan
} else {
    Write-Host "    ► Internet:    http://$($lanIp):$port/?admin=1" -ForegroundColor Yellow
}
Write-Host ""
Write-Host " [3. CONG CU PHAT CAMERA THAT (SUMO VIDEO BROADCASTER)]:" -ForegroundColor Green
Write-Host "    ► Huong dan:   Go lenh 'cam' tren bat ky cua so CMD nao de mo Tool!" -ForegroundColor White
Write-Host "    ► Web Tool:    http://localhost:8554" -ForegroundColor Cyan
Write-Host "    ► Chuc nang:   Chon Webcam/RTSP/MP4 -> Bam 'KET NOI VAO WEBBO' -> AI Realtime chay ngay!" -ForegroundColor Gray
Write-Host ""
Write-Host " [4. CAC LENH DIEU KHIEN]:" -ForegroundColor DarkGray
Write-Host "    ► Mo ca 2 giao dien:   webbo" -ForegroundColor DarkGray
Write-Host "    ► Chi mo Web Admin:    webbo admin" -ForegroundColor DarkGray
Write-Host "    ► Chi mo Web Khach:    webbo client" -ForegroundColor DarkGray
Write-Host "    ► Dung he thong:       webbo stop" -ForegroundColor DarkGray
Write-Host "    ► Kiem tra trang thai: webbo status" -ForegroundColor DarkGray
Write-Host "    ► Khoi dong lai:       webbo restart" -ForegroundColor DarkGray
Write-Host "=========================================================================================" -ForegroundColor DarkYellow
Write-Host ""

# 7. Tu dong mo trinh duyet
if ($SubCommand -eq "admin") {
    Start-Process "http://localhost:$port/?admin=1"
} elseif ($SubCommand -eq "client" -or $SubCommand -eq "khach") {
    Start-Process "http://localhost:$port"
} else {
    # Mac dinh: Mo ca 2 Tab de quan sat va dieu khien song song
    Start-Process "http://localhost:$port"
    Start-Sleep -Milliseconds 600
    Start-Process "http://localhost:$port/?admin=1"
}
