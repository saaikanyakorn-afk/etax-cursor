#Requires -Version 5.1
<#
.SYNOPSIS
  Mirror saaikanyakorn-afk/replit.dev main -> saaikanyakorn-afk/etax-cursor (Option A).

.NOTES
  Authorized by พี่ช้าง. Run on a machine logged into GitHub (HTTPS credential or SSH key).
  Agent may prepare; พี่ช้าง / IT executes push.
#>
param(
  [string]$WorkDir = "$env:TEMP\etax-cursor-mirror",
  [string]$SourceRepo = "https://github.com/saaikanyakorn-afk/replit.dev.git",
  [string]$TargetRepo = "https://github.com/saaikanyakorn-afk/etax-cursor.git"
)

$ErrorActionPreference = "Stop"

if (Test-Path $WorkDir) {
  Remove-Item -Recurse -Force $WorkDir
}

Write-Host "Cloning replit.dev ..."
git clone --branch main $SourceRepo $WorkDir
Set-Location $WorkDir

$head = git log -1 --oneline
Write-Host "Source HEAD: $head"

if (git remote get-url etax-cursor 2>$null) {
  git remote set-url etax-cursor $TargetRepo
} else {
  git remote add etax-cursor $TargetRepo
}

Write-Host "Pushing main -> etax-cursor ..."
git push -u etax-cursor main

Write-Host ""
Write-Host "Done. Verify: https://github.com/saaikanyakorn-afk/etax-cursor" -ForegroundColor Green
