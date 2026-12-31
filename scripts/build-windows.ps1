param(
    [string]$OutDir = "build"
)

$ErrorActionPreference = 'Stop'
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$OutExe = Join-Path $OutDir "hemorush.exe"
Write-Output "Building hemorush_native.main -> $OutExe"
& blood build hemorush_native.main --release --opt 3 -o $OutExe
if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
}
