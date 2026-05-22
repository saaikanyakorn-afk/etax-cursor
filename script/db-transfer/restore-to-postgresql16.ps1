#Requires -Version 5.1
<#
.SYNOPSIS
  Restore etax_dev + etax_dev_ecom on a notebook with PostgreSQL 16.

.NOTES
  - Does NOT install PostgreSQL. พี่ช้าง must install PG 16 and run create-firm-databases.sql first.
#>
param(
  [string]$InputDir = "$env:USERPROFILE\etax-db-transfer",
  [string]$Host = "localhost",
  [int]$Port = 5432,
  [string]$User = "firm",
  [string]$MainDb = "etax_dev",
  [string]$EcomDb = "etax_dev_ecom",
  [string]$PgBin = "C:\Program Files\PostgreSQL\16\bin"
)

$ErrorActionPreference = "Stop"

$psql = Join-Path $PgBin "psql.exe"
if (-not (Test-Path $psql)) {
  throw "psql not found at $psql. Install PostgreSQL 16 or set -PgBin."
}

$mainSql = Join-Path $InputDir "$MainDb.sql"
$ecomSql = Join-Path $InputDir "$EcomDb.sql"
if (-not (Test-Path $mainSql)) { throw "Missing $mainSql" }
if (-not (Test-Path $ecomSql)) { throw "Missing $ecomSql" }

Write-Host "Ensure create-firm-databases.sql was run as postgres on this machine first." -ForegroundColor Yellow
$confirm = Read-Host "Continue restore as user '$User'? (y/N)"
if ($confirm -ne "y" -and $confirm -ne "Y") { exit 0 }

if (-not $env:PGPASSWORD) {
  $env:PGPASSWORD = Read-Host "Password for PostgreSQL user '$User'"
}

$base = @("-h", $Host, "-p", $Port, "-U", $User, "-v", "ON_ERROR_STOP=1")

Write-Host "Restoring $MainDb ..."
& $psql @base "-d", $MainDb "-f", $mainSql
if ($LASTEXITCODE -ne 0) { throw "Restore failed for $MainDb" }

Write-Host "Restoring $EcomDb ..."
& $psql @base "-d", $EcomDb "-f", $ecomSql
if ($LASTEXITCODE -ne 0) { throw "Restore failed for $EcomDb" }

Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "Restore complete. Set .env DATABASE_URL to:" -ForegroundColor Green
Write-Host "  postgresql://${User}:<password>@${Host}:${Port}/${MainDb}"
