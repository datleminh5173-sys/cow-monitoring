$OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$rootDir = "D:\DU_AN_DAT\cow-monitoring"
$webDir = Join-Path $rootDir "web"
$urlFile = Join-Path $rootDir "public_tunnel_url.txt"
$port = 5174
$aiPort = 8090
$camPort = 8554

$SubCommand = if ($args.Count -gt 0) { $args[0].ToLower() } else { "all" }

function Start-HiddenProcess([string]$cmdLine, [string]$workDir) {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = "cmd.exe"
    if ($cmdLine.StartsWith("cmd.exe /c ")) {
        $psi.Arguments = "/s /c `"$($cmdLine.Substring(11))`""
    } else {
        $psi.Arguments = "/s /c `"$cmdLine`""
    }
    if ($workDir) { $psi.WorkingDirectory = $workDir }
    $psi.WindowStyle = [System.Diagnostics.ProcessWindowStyle]::Hidden
    $psi.CreateNoWindow = $true
    $psi.UseShellExecute = $false
    [System.Diagnostics.Process]::Start($psi) | Out-Null
}

function Get-TailscaleInfo {
    $info = @{
        Available = $false
        DnsName   = ""
        Ip        = ""
    }
    if (-not (Get-Command tailscale -ErrorAction SilentlyContinue)) {
        return $info
    }
    try {
        $raw = & tailscale status --json 2>$null
        if ($LASTEXITCODE -eq 0 -and $raw) {
            $json = ($raw -join "`n") | ConvertFrom-Json
            if ($json.Self -and $json.Self.DNSName) {
                $info.Available = $true
                $info.DnsName = $json.Self.DNSName.TrimEnd('.')
            }
            if ($json.Self -and $json.Self.TailscaleIPs) {
                $ipv4 = $json.Self.TailscaleIPs | Where-Object { $_ -match '^100\.' } | Select-Object -First 1
                if ($ipv4) { $info.Ip = $ipv4 }
            }
        }
    } catch {}
    return $info
}

function Get-TailscaleFunnelActive([string]$dnsName, [int]$targetPort) {
    if (-not $dnsName -or -not (Get-Command tailscale -ErrorAction SilentlyContinue)) {
        return $false
    }
    try {
        $raw = & tailscale funnel status --json 2>$null
        if ($LASTEXITCODE -ne 0 -or -not $raw) { return $false }
        $cfg = ($raw -join "`n") | ConvertFrom-Json
        $key = "${dnsName}:443"
        $funnelAllowed = $false
        if ($cfg.AllowFunnel) {
            $allowProp = $cfg.AllowFunnel.PSObject.Properties[$key]
            if ($allowProp -and $allowProp.Value -eq $true) {
                $funnelAllowed = $true
            }
        }
        $proxyMatched = $false
        if ($cfg.Web) {
            $webProp = $cfg.Web.PSObject.Properties[$key]
            if ($webProp -and $webProp.Value.Handlers) {
                $rootHandler = $webProp.Value.Handlers.PSObject.Properties['/']
                if ($rootHandler -and $rootHandler.Value.Proxy -match ":$targetPort(\b|/)") {
                    $proxyMatched = $true
                }
            }
        }
        return ($funnelAllowed -and $proxyMatched)
    } catch {
        return $false
    }
}

function Stop-WebboServices {
    Write-Host '[*] Dang dung cac tien trinh webbo tren cong 5174, 8090, 8554, Tailscale Funnel (443) va Cloudflare...' -ForegroundColor Yellow
    $ports = @($port, $aiPort, $camPort)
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
    # Chi tat Funnel/Serve tren cong 443, tuyet doi khong dung reset de giu nguyen cong 7443
    if (Get-Command tailscale -ErrorAction SilentlyContinue) {
        & tailscale funnel --https=443 off 2>$null | Out-Null
        & tailscale serve --https=443 off 2>$null | Out-Null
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
    $camConn = Get-PortStatus $camPort
    $webConn = Get-PortStatus $port
    $tsInfo = Get-TailscaleInfo
    $tsFunnelOn = if ($tsInfo.Available) { Get-TailscaleFunnelActive $tsInfo.DnsName $port } else { $false }
    $tsLabel = if ($tsInfo.Available) { "https://$($tsInfo.DnsName)" } else { "Khong co Tailscale" }
    Write-Host "==========================================================================" -ForegroundColor DarkYellow
    Write-Host "                   TRANG THAI DICH VU WEBBO                               " -ForegroundColor Yellow
    Write-Host "==========================================================================" -ForegroundColor DarkYellow
    Write-Host "  - Python AI Backend (Port 8090)     : $(if ($aiConn) { '[ONLINE]' } else { '[OFFLINE]' })" -ForegroundColor $(if ($aiConn) { 'Green' } else { 'DarkGray' })
    Write-Host "  - Camera Simulator  (Port 8554)     : $(if ($camConn) { '[ONLINE]' } else { '[OFFLINE]' })" -ForegroundColor $(if ($camConn) { 'Green' } else { 'DarkGray' })
    Write-Host "  - Web Dashboard     (Port 5174)     : $(if ($webConn) { '[ONLINE]' } else { '[OFFLINE]' })" -ForegroundColor $(if ($webConn) { 'Green' } else { 'DarkGray' })
    Write-Host "  - Tailscale Funnel Public ($tsLabel) : $(if ($tsFunnelOn) { '[ONLINE]' } else { '[OFFLINE]' })" -ForegroundColor $(if ($tsFunnelOn) { 'Green' } else { 'DarkGray' })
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

# 1b. Kiem tra & khoi chay Camera Simulator & Broadcaster (Port 8554) - CHAY NGAM HOAN TOAN
$camRunning = Get-PortStatus $camPort

if (-not $camRunning) {
    Write-Host "[*] Dang khoi chay Camera Simulator tren port $camPort (chay ngam)..." -ForegroundColor Cyan
    $pythonBin = "python"
    if (Test-Path "$rootDir\.venv\Scripts\python.exe") {
        $pythonBin = "$rootDir\.venv\Scripts\python.exe"
    }
    Start-HiddenProcess "cmd.exe /c cd /d `"$rootDir`" && `"$pythonBin`" -m src.broadcaster.app --port $camPort" $rootDir
    Start-Sleep -Seconds 1
} else {
    Write-Host "[OK] Camera Simulator dang chay san sang tren port $camPort." -ForegroundColor Green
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

# 3. Kiem tra & khoi chay link Internet cong khai (Uu tien Tailscale Funnel, fallback Cloudflare)
$tunnelUrl = ""
$tsInfo = Get-TailscaleInfo
$tsIp = $tsInfo.Ip
$usingTailscale = $false

if ($tsInfo.Available -and $tsInfo.DnsName) {
    # Dung cloudflared cu neu con chay de tranh xung dot
    Get-Process -Name "cloudflared" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue

    if (-not (Get-TailscaleFunnelActive $tsInfo.DnsName $port)) {
        Write-Host "[*] Dang bat Tailscale Funnel Public tren cong 443 -> http://127.0.0.1:$port ..." -ForegroundColor Cyan
        & tailscale funnel --bg --https=443 --yes "http://127.0.0.1:$port" 2>&1 | Out-Null
        Start-Sleep -Seconds 1
    } else {
        Write-Host "[OK] Tailscale Funnel Public dang hoat dong san sang tren cong 443." -ForegroundColor Green
    }

    if (Get-TailscaleFunnelActive $tsInfo.DnsName $port) {
        $tunnelUrl = "https://$($tsInfo.DnsName)"
        $usingTailscale = $true
        try {
            Set-Content -Path $urlFile -Value $tunnelUrl -Encoding UTF8 -NoNewline
        } catch {}
    } else {
        Write-Host "[!] Khong the bat Tailscale Funnel tren cong 443. Chuyen sang fallback Cloudflare..." -ForegroundColor Yellow
    }
}

if (-not $tunnelUrl) {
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
        $daemonPy = Join-Path $rootDir "scripts\tunnel_daemon.py"

        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.FileName = $pythonw
        $psi.Arguments = "`"$daemonPy`""
        $psi.WorkingDirectory = $rootDir
        $psi.WindowStyle = [System.Diagnostics.ProcessWindowStyle]::Hidden
        $psi.CreateNoWindow = $true
        $psi.UseShellExecute = $false
        [System.Diagnostics.Process]::Start($psi) | Out-Null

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
}

# 4. Lay IP mang WiFi noi bo (LAN)
$lanIp = "127.0.0.1"
try {
    $ipObj = Get-NetIPAddress -AddressFamily IPv4 | Where-Object {
        $_.IPAddress -notmatch "^(127\.|169\.254\.|100\.)" -and
        $_.InterfaceAlias -notmatch "(vEthernet|Loopback|Tailscale)"
    } | Select-Object -First 1
    if ($ipObj) { $lanIp = $ipObj.IPAddress }
} catch {}

# 5. Link Public cho Khach va Admin
$adminInternetUrl = if ($tunnelUrl) { "$tunnelUrl/?admin=1" } else { "http://${lanIp}:$port/?admin=1" }
$publicLabel = if ($usingTailscale) { "Public Tailscale (Internet)" } else { "Internet" }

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
Write-Host "    > Local:       http://localhost:$port" -ForegroundColor White
Write-Host "    > Mang LAN:    http://$($lanIp):$port" -ForegroundColor White
if ($tsIp) {
    Write-Host "    > Tailnet IP:  http://$($tsIp):$port" -ForegroundColor White
}
if ($tunnelUrl) {
    Write-Host "    > ${publicLabel}: $tunnelUrl" -ForegroundColor White -BackgroundColor DarkGreen
    Write-Host "    (Da tu dong COPY link nay vao Clipboard! Link co dinh, gui cho khach hang)" -ForegroundColor Yellow
} else {
    Write-Host "    > Internet:    Dang ket noi tunnel, thu chay lai webbo sau vai giay!" -ForegroundColor Red
}
Write-Host ""
Write-Host " [2. WEB ADMIN (SUMO LIVE AI STUDIO - CAU HINH AI & DIEU KHIEN WEB KHACH)]:" -ForegroundColor Yellow
Write-Host "    > Local:       http://localhost:$port/?admin=1" -ForegroundColor White
Write-Host "    > Mang LAN:    http://$($lanIp):$port/?admin=1" -ForegroundColor White
if ($tunnelUrl) {
    Write-Host "    > ${publicLabel}: $adminInternetUrl" -ForegroundColor White -BackgroundColor DarkBlue
    Write-Host "    (Dung link nay neu ban muon dieu khien AI tu xa tren dien thoai/laptop)" -ForegroundColor Cyan
} else {
    Write-Host "    > Internet:    http://$($lanIp):$port/?admin=1" -ForegroundColor Yellow
}
Write-Host ""
Write-Host " [3. CONG CU PHAT CAMERA THAT (SUMO VIDEO BROADCASTER)]:" -ForegroundColor Green
Write-Host "    > Huong dan:   Go lenh 'cam' tren bat ky cua so CMD nao de mo Tool!" -ForegroundColor White
Write-Host "    > Web Tool:    http://localhost:8554" -ForegroundColor Cyan
Write-Host "    > Chuc nang:   Chon Webcam/RTSP/MP4 -> Bam 'KET NOI VAO WEBBO' -> AI Realtime chay ngay!" -ForegroundColor Gray
Write-Host ""
Write-Host " [4. CAC LENH DIEU KHIEN]:" -ForegroundColor DarkGray
Write-Host "    > Mo ca 2 giao dien:   webbo" -ForegroundColor DarkGray
Write-Host "    > Chi mo Web Admin:    webbo admin" -ForegroundColor DarkGray
Write-Host "    > Chi mo Web Khach:    webbo client" -ForegroundColor DarkGray
Write-Host "    > Chay ngam (khong mo): webbo nobrowser" -ForegroundColor DarkGray
Write-Host "    > Dung he thong:       webbo stop" -ForegroundColor DarkGray
Write-Host "    > Kiem tra trang thai: webbo status" -ForegroundColor DarkGray
Write-Host "    > Khoi dong lai:       webbo restart" -ForegroundColor DarkGray
Write-Host "=========================================================================================" -ForegroundColor DarkYellow
Write-Host ""

# 7. Tu dong mo trinh duyet
if ($SubCommand -eq "nobrowser" -or $SubCommand -eq "headless") {
    # Khong mo trinh duyet
} elseif ($SubCommand -eq "admin") {
    Start-Process "http://localhost:$port/?admin=1"
} elseif ($SubCommand -eq "client" -or $SubCommand -eq "khach") {
    Start-Process "http://localhost:$port"
} else {
    # Mac dinh: Mo ca 2 Tab de quan sat va dieu khien song song
    Start-Process "http://localhost:$port"
    Start-Sleep -Milliseconds 600
    Start-Process "http://localhost:$port/?admin=1"
}
