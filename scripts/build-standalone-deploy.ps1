# Build Linux standalone deploy zip via Docker Desktop.
# Prerequisite: Docker Desktop running.
# Usage:  powershell -ExecutionPolicy Bypass -File scripts\build-standalone-deploy.ps1

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $Root

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  Write-Host "Docker is not installed or not on PATH."
  Write-Host "Install Docker Desktop from https://www.docker.com/products/docker-desktop/"
  Write-Host "Then re-run this script. (WSL2 backend is fine.)"
  exit 1
}

Write-Host "==> Building Linux images (this takes a while)..."
docker build -f Dockerfile.standalone -t workflow-suite-standalone .

$out = Join-Path $Root "deploy-standalone"
if (Test-Path $out) { Remove-Item -Recurse -Force $out }
New-Item -ItemType Directory -Path $out | Out-Null

Write-Host "==> Extracting /out ..."
docker rm -f wf-out 2>$null | Out-Null
docker create --name wf-out workflow-suite-standalone | Out-Null
docker cp wf-out:/out/. $out
docker rm wf-out | Out-Null

$zip = Join-Path $Root "Workflow-MK-Standalone-Linux.zip"
if (Test-Path $zip) { Remove-Item -Force $zip }
Compress-Archive -Path (Join-Path $out "*") -DestinationPath $zip -CompressionLevel Optimal

Write-Host ""
Write-Host "Done."
Write-Host "Folder: $out"
Write-Host "Zip:    $zip"
Write-Host "Upload the zip to cPanel, extract, copy .env files, run start-all.sh"
