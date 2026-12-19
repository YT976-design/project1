# MedNexus one-click start (Windows PowerShell). Requires Docker Desktop to be running.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  Write-Host 'Docker is not installed. Install Docker Desktop: https://www.docker.com/products/docker-desktop/' -ForegroundColor Red
  exit 1
}
if (-not (Test-Path .env)) { Copy-Item .env.example .env; Write-Host 'Created .env from .env.example' }
Write-Host 'Building and starting MedNexus (the first run takes several minutes)...' -ForegroundColor Cyan
docker compose up --build -d
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host ''
Write-Host 'MedNexus is starting. Open http://localhost:8081 in 1-2 minutes.' -ForegroundColor Green
Write-Host 'Demo logins: doctor@mednexus.test / staff@mednexus.test  (password: Password123)'
Write-Host 'Logs: docker compose logs -f     Stop: docker compose down'
