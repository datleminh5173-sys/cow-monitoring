$OutputEncoding = [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$rootDir = "D:\DU_AN_DAT\cow-monitoring"
Set-Location $rootDir

# Kiem tra neu port 8554 da dang chay thi chi can mo trinh duyet, KHONG mo them bat ky cmd nao!
try {
    $conn = Get-NetTCPConnection -LocalPort 8554 -State Listen -ErrorAction Stop
    Write-Host "[*] Tool phat camera da dang chay tren port 8554. Dang mo trinh duyet..." -ForegroundColor Green
    Start-Process "http://localhost:8554"
    exit 0
} catch {}

$pythonBin = "python"
if (Test-Path "$rootDir\.venv\Scripts\python.exe") {
    $pythonBin = "$rootDir\.venv\Scripts\python.exe"
}

Write-Host ""
Write-Host "=======================================================================" -ForegroundColor DarkCyan
Write-Host "     SUMO VIDEO BROADCASTER -- TRAM PHAT CAMERA THAT                  " -ForegroundColor Yellow
Write-Host "     Web Studio: http://localhost:8554                                " -ForegroundColor Green
Write-Host "     Nhap cam vo day de phat luong truc tiep sang Webbo               " -ForegroundColor White
Write-Host "=======================================================================" -ForegroundColor DarkCyan
Write-Host ""

& $pythonBin -m src.broadcaster.app --port 8554
