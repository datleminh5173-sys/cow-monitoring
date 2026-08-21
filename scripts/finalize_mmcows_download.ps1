$ErrorActionPreference = 'Stop'
$part = (Resolve-Path 'data\sources\mmcows\visual_data.zip.part').Path
$archive = Join-Path (Split-Path $part) 'visual_data.zip'
$expected = 21239924327

while ($true) {
    if (Test-Path -LiteralPath $part) {
        $length = (Get-Item -LiteralPath $part).Length
        if ($length -eq $expected) {
            Move-Item -LiteralPath $part -Destination $archive -Force
            $py = (Resolve-Path '.venv\Scripts\python.exe').Path
            & $py -c "from pathlib import Path; from scripts.download_curated_visual_data import safe_extract_zip; safe_extract_zip(Path(r'$archive'), Path(r'data/sources/mmcows/visual_data')); print('MmCows extracted')"
            exit $LASTEXITCODE
        }
    }
    Start-Sleep -Seconds 30
}

