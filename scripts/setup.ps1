# WASTE ilk kurulum (V0, T-01). Kullanim: powershell -File scripts/setup.ps1
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")
node --version; npm --version; git --version
if (-not (Test-Path "backend\.env")) {
  Copy-Item "backend\.env.example" "backend\.env"
  $bytes = New-Object byte[] 32
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  $secret = [Convert]::ToBase64String($bytes)
  (Get-Content "backend\.env") -replace "^AUTH_SECRET=.*", "AUTH_SECRET=$secret" | Set-Content "backend\.env"
  Write-Host "backend\.env olusturuldu (AUTH_SECRET rastgele)."
}
if (Test-Path "package-lock.json") { npm ci } else { npm install }
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm --prefix frontend ci
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run db:migrate -w backend -- --name init
npm run db:seed
Write-Host "Kurulum tamam. Backend: npm run dev:backend  Frontend: npm run dev:frontend" -ForegroundColor Green
