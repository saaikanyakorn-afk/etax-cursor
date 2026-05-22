#Requires -Version 5.1
<#
.SYNOPSIS
  Export etax_dev + etax_dev_ecom for transfer to a notebook with PostgreSQL 16.

.NOTES
  - Does NOT install software. Run on the SOURCE PC when พี่ช้าง is ready.
  - Uses plain SQL format for PG 17 -> PG 16 compatibility.
#>
param(
  [string]$OutputDir = "$env:USERPROFILE\etax-db-transfer",
  [string]$Host = "localhost",
  [int]$Port = 5432,
  [string]$User = "firm",
  [string]$MainDb = "etax_dev",
  [string]$EcomDb = "etax_dev_ecom",
  [string]$PgBin = ""
)

$ErrorActionPreference = "Stop"

function Find-PgDump {
  param([string]$Override)
  if ($Override -and (Test-Path (Join-Path $Override "pg_dump.exe"))) {
    return $Override
  }
  foreach ($ver in @(17, 16, 15)) {
    $p = "C:\Program Files\PostgreSQL\$ver\bin"
    if (Test-Path (Join-Path $p "pg_dump.exe")) { return $p }
  }
  throw "pg_dump.exe not found. Set -PgBin to your PostgreSQL bin folder."
}

$bin = Find-PgDump -Override $PgBin
$pgDump = Join-Path $bin "pg_dump.exe"
$pgVer = & (Join-Path $bin "pg_dump.exe") --version 2>&1 | Out-String

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

if (-not $env:PGPASSWORD) {
  $env:PGPASSWORD = Read-Host "Password for PostgreSQL user '$User'"
}

$common = @("-h", $Host, "-p", $Port, "-U", $User, "--no-owner", "--no-acl", "-Fp")

Write-Host "Exporting $MainDb ..."
& $pgDump @common "-f" (Join-Path $OutputDir "$MainDb.sql") $MainDb
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed for $MainDb" }

Write-Host "Exporting $EcomDb ..."
& $pgDump @common "-f" (Join-Path $OutputDir "$EcomDb.sql") $EcomDb
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed for $EcomDb" }

Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue

$manifest = @{
  exportedAt = (Get-Date).ToString("o")
  sourceHost = $Host
  sourcePort = $Port
  sourceUser = $User
  pgDumpVersion = $pgVer.Trim()
  format = "plain-sql"
  targetPostgres = "16 (notebook)"
  databases = @($MainDb, $EcomDb)
  files = @("$MainDb.sql", "$EcomDb.sql", "create-firm-databases.sql")
}
$manifest | ConvertTo-Json -Depth 4 | Set-Content (Join-Path $OutputDir "manifest.json") -Encoding UTF8

Copy-Item (Join-Path $PSScriptRoot "create-firm-databases.sql") (Join-Path $OutputDir "create-firm-databases.sql") -Force

Write-Host ""
Write-Host "Done. Copy this folder to the notebook:" -ForegroundColor Green
Write-Host "  $OutputDir"
