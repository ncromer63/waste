# WASTE kalite kapisi: typecheck + test + build. Kullanim: powershell -File scripts/check.ps1
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")
Write-Host "== waste-frontend check ==" -ForegroundColor Green
npm run check
if ($LASTEXITCODE -ne 0) { Write-Host "CHECK FAILED" -ForegroundColor Red; exit $LASTEXITCODE }
Write-Host "CHECK OK" -ForegroundColor Green
