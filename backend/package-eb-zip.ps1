# Creates a clean Elastic Beanstalk deployment ZIP with backend files at the ZIP root.
# Run from anywhere:
#   powershell -ExecutionPolicy Bypass -File D:\ifas-assign\backend\package-eb-zip.ps1

$ErrorActionPreference = 'Stop'

$BackendRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoRoot = Split-Path -Parent $BackendRoot
$Staging = Join-Path $env:TEMP ("ifas-eb-stage-" + [guid]::NewGuid().ToString('N'))
$OutZip = Join-Path $RepoRoot 'ifas-backend-eb.zip'

Write-Host "Backend root: $BackendRoot"
Write-Host "Staging:      $Staging"
Write-Host "Output ZIP:   $OutZip"

New-Item -ItemType Directory -Path $Staging | Out-Null

$includePaths = @(
  'package.json',
  'package-lock.json',
  'Procfile',
  'server.js',
  'src',
  '.ebextensions'
)

foreach ($item in $includePaths) {
  $source = Join-Path $BackendRoot $item
  if (-not (Test-Path $source)) {
    Write-Warning "Skipping missing path: $item"
    continue
  }

  $destination = Join-Path $Staging $item
  Copy-Item -Path $source -Destination $destination -Recurse -Force
}

# Safety: never ship local secrets or install artifacts
$forbidden = @(
  (Join-Path $Staging '.env'),
  (Join-Path $Staging 'node_modules'),
  (Join-Path $Staging '.git')
)

foreach ($path in $forbidden) {
  if (Test-Path $path) {
    Remove-Item -Recurse -Force $path
  }
}

if (Test-Path $OutZip) {
  Remove-Item -Force $OutZip
}

Compress-Archive -Path (Join-Path $Staging '*') -DestinationPath $OutZip -Force
Remove-Item -Recurse -Force $Staging

Write-Host ""
Write-Host "Created: $OutZip"
Write-Host "Verify ZIP root contains package.json (not a nested backend/ folder):"
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::OpenRead($OutZip).Entries |
  Select-Object -First 20 -ExpandProperty FullName
