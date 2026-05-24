# Compare etax-cursor vs etaxcenter-cursor — reproducible parity report
# Usage (from repo root):
#   .\script\compare-etaxcenter-etax-cursor.ps1
#   .\script\compare-etaxcenter-etax-cursor.ps1 -Left main -Right etaxcenter/main

param(
  [string]$Left = "etax-cursor/main",
  [string]$Right = "etaxcenter/main",
  [string]$OutDir = "script/compare-reports"
)

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
if (-not (Test-Path (Join-Path $root ".git"))) { $root = (Get-Location).Path }
Set-Location $root

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$ts = Get-Date -Format "yyyyMMdd-HHmmss"
$prefix = Join-Path $OutDir "compare-$ts"

function Write-ReportLine($path, $line) {
  Add-Content -Path $path -Value $line -Encoding UTF8
}

$summary = "$prefix-SUMMARY.txt"
$onlyRight = "$prefix-only-etaxcenter.txt"
$onlyLeft = "$prefix-only-etax-cursor.txt"
$modified = "$prefix-modified-both.txt"
$identical = "$prefix-identical-both.txt"

Write-ReportLine $summary "# Compare: $Left  vs  $Right"
Write-ReportLine $summary "# Generated: $(Get-Date -Format o)"
Write-ReportLine $summary ""

git rev-parse $Left | ForEach-Object { Write-ReportLine $summary "LEFT  ($Left) = $_" }
git rev-parse $Right | ForEach-Object { Write-ReportLine $summary "RIGHT ($Right) = $_" }
Write-ReportLine $summary ""

$mod = @(git diff --name-only $Left $Right)
$add = @(git diff --name-only --diff-filter=A $Left $Right)
$del = @(git diff --name-only --diff-filter=D $Left $Right)

$mod | Set-Content $modified -Encoding UTF8
$add | Set-Content $onlyRight -Encoding UTF8
$del | Set-Content $onlyLeft -Encoding UTF8

# Files present in BOTH trees (intersection) — check byte identity
$leftFiles = git ls-tree -r --name-only $Left
$rightFiles = git ls-tree -r --name-only $Right
$both = $leftFiles | Where-Object { $rightFiles -contains $_ }
$same = [System.Collections.Generic.List[string]]::new()
$diff = [System.Collections.Generic.List[string]]::new()
foreach ($f in $both) {
  if ($f -match "[\r\n]") { continue }
  try {
    $h1 = (git rev-parse "${Left}:${f}" 2>$null)
    $h2 = (git rev-parse "${Right}:${f}" 2>$null)
    if ($h1 -and $h2 -and $h1 -eq $h2) { $same.Add($f) } else { $diff.Add($f) }
  } catch {
    # skip paths git cannot resolve on Windows
  }
}
$same | Set-Content $identical -Encoding UTF8

Write-ReportLine $summary "INTERSECTION (paths in both commits): $($both.Count)"
Write-ReportLine $summary "  IDENTICAL bytes: $($same.Count)"
Write-ReportLine $summary "  DIFFERENT bytes: $($diff.Count)"
Write-ReportLine $summary "ONLY on RIGHT (etaxcenter): $($add.Count)  -> $onlyRight"
Write-ReportLine $summary "ONLY on LEFT  (etax-cursor): $($del.Count)  -> $onlyLeft"
Write-ReportLine $summary "Modified per git diff -name-only: $($mod.Count)  -> $modified"
Write-ReportLine $summary ""
Write-ReportLine $summary "Full identical list: $identical"
Write-ReportLine $summary ""
Write-ReportLine $summary "HOW TO READ:"
Write-ReportLine $summary "- IDENTICAL = safe to say 'same file' for that path."
Write-ReportLine $summary "- DIFFERENT + path in both = same filename, different implementation (manual review)."
Write-ReportLine $summary "- ONLY on one side = feature/file missing on the other repo."
Write-ReportLine $summary "- 'Modified' count can include mode/rename; use intersection DIFFERENT for content."

Write-Host "Done. Summary: $summary"
Write-Host "  Identical: $($same.Count) | Different: $($diff.Count) | Only etaxcenter: $($add.Count) | Only etax-cursor: $($del.Count)"
