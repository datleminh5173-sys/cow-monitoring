# ==============================================================================
# SUMO ROBOTICS -- LAUNCHER CHO WEB ADMIN (LIVE AI STUDIO & DIEU KHIEN WEB KHACH)
# ==============================================================================

$OutputEncoding = [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = "SUMO ROBOTICS -- Master Admin Live Studio"

$WorkspaceDir = "D:\DU_AN_DAT\cow-monitoring"
$port = 5174
Set-Location -Path $WorkspaceDir

Write-Host ""
Write-Host "==============================================================================" -ForegroundColor DarkYellow
Write-Host "       SUMO ROBOTICS -- MASTER ADMIN LIVE STUDIO & REMOTE CONTROL HUB        " -ForegroundColor Yellow
Write-Host "       He thong dieu khien thoi gian thuc thi giac AI va Web Khach TH Milk   " -ForegroundColor Cyan
Write-Host "==============================================================================" -ForegroundColor DarkYellow
Write-Host ""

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

# 1. Kiem tra xem Vite tren port 5174 co dang chay khong
$ViteRunning = $false
try {
    $conn = Test-NetConnection -ComputerName 127.0.0.1 -Port $port -WarningAction SilentlyContinue
    if ($conn.TcpTestSucceeded) {
        $ViteRunning = $true
    }
} catch {}

if (-not $ViteRunning) {
    Write-Host "[1/3] Khoi dong Web Server tren port $port (chay ngam)..." -ForegroundColor Cyan
    $webDir = Join-Path $WorkspaceDir "web"
    Start-HiddenProcess "cmd.exe /c cd /d `"$webDir`" && npx vite --port $port --host" $webDir
    Start-Sleep -Seconds 2
} else {
    Write-Host "[1/3] Web Server da san sang tren port $port." -ForegroundColor Green
}

# 2. Kiem tra va bat Tailscale Funnel Public tren cong 443 (khong cham cong 7443)
$TunnelFile = Join-Path $WorkspaceDir "public_tunnel_url.txt"
$PublicUrl = ""
$tsInfo = Get-TailscaleInfo

if ($tsInfo.Available -and $tsInfo.DnsName) {
    if (-not (Get-TailscaleFunnelActive $tsInfo.DnsName $port)) {
        Write-Host "[*] Dang bat Tailscale Funnel Public tren cong 443 -> http://127.0.0.1:$port ..." -ForegroundColor Yellow
        & tailscale funnel --bg --https=443 --yes "http://127.0.0.1:$port" 2>&1 | Out-Null
        Start-Sleep -Seconds 1
    } else {
        Write-Host "[OK] Tailscale Funnel Public dang hoat dong san sang tren cong 443." -ForegroundColor Green
    }

    if (Get-TailscaleFunnelActive $tsInfo.DnsName $port) {
        $PublicUrl = "https://$($tsInfo.DnsName)"
        try {
            Set-Content -Path $TunnelFile -Value $PublicUrl -Encoding UTF8 -NoNewline
        } catch {}
    }
}

if (-not $PublicUrl -and (Test-Path $TunnelFile)) {
    $PublicUrl = (Get-Content $TunnelFile -Raw).Trim()
}

# Lay dia chi IP LAN
$LanIp = "127.0.0.1"
try {
    $LanIp = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object {
        $_.IPAddress -notlike "127.*" -and
        $_.IPAddress -notlike "169.254.*" -and
        $_.IPAddress -notlike "100.*" -and
        $_.InterfaceAlias -notlike "*vEthernet*" -and
        $_.InterfaceAlias -notlike "*Virtual*" -and
        $_.InterfaceAlias -notlike "*Loopback*" -and
        $_.InterfaceAlias -notlike "*Tailscale*"
    } | Select-Object -First 1).IPAddress
} catch {}

$LocalAdminUrl = "http://localhost:$port/?admin=1"
$LocalClientUrl = "http://localhost:$port/"
$PublicAdminUrl = if ($PublicUrl) { "$PublicUrl/?admin=1" } else { "http://${LanIp}:$port/?admin=1" }
$PublicClientUrl = if ($PublicUrl) { $PublicUrl } else { "http://${LanIp}:$port/" }

# Copy link Admin vao Clipboard
try {
    Set-Clipboard -Value $PublicAdminUrl
} catch {}

Write-Host "[2/3] Tu dong mo trinh duyet Web Admin..." -ForegroundColor Cyan
Start-Process $LocalAdminUrl

Write-Host ""
Write-Host "==============================================================================" -ForegroundColor DarkYellow
Write-Host "                     LIEN KET DIEU HANH VA GIAM SAT                           " -ForegroundColor Green
Write-Host "==============================================================================" -ForegroundColor DarkYellow
Write-Host ""
Write-Host " [WEB ADMIN] (SUMO LIVE AI STUDIO):" -ForegroundColor Yellow
Write-Host "    > Local:   $LocalAdminUrl" -ForegroundColor White
if ($PublicUrl) {
    Write-Host "    > Public:  $PublicAdminUrl" -ForegroundColor Green
} else {
    Write-Host "    > Mang LAN:$PublicAdminUrl" -ForegroundColor Gray
}
Write-Host "    (Da tu dong copy link Public Admin vao Clipboard!)" -ForegroundColor DarkGray
Write-Host ""
Write-Host " [WEB KHACH] (TH TRUE MILK DASHBOARD):" -ForegroundColor Cyan
Write-Host "    > Local:   $LocalClientUrl" -ForegroundColor White
if ($PublicUrl) {
    Write-Host "    > Public:  $PublicClientUrl" -ForegroundColor Green
} else {
    Write-Host "    > Mang LAN:$PublicClientUrl" -ForegroundColor Gray
}
Write-Host ""
Write-Host " [REALTIME LIVE SYNC] KICH HOAT (DA HOAT DONG)" -ForegroundColor Green
Write-Host "    Moi thay doi tren Web Admin (bat/tat Box, Pose, che do man hinh, thanh" -ForegroundColor DarkGray
Write-Host "    truot do nhay, ban canh bao, phat Intro) lap tuc ep sang Web Khach!" -ForegroundColor DarkGray
Write-Host "==============================================================================" -ForegroundColor DarkYellow
Write-Host ""
