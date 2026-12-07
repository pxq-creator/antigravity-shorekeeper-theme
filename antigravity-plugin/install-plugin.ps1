$ErrorActionPreference = 'Stop'
$PluginSrc = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) "shorekeeper-theme"
$PluginDst = Join-Path $env:USERPROFILE ".gemini\config\plugins\shorekeeper-theme"

# In-place update (works cleanly even while Antigravity is actively supervising the sidecar CWD!)
New-Item -ItemType Directory -Force -Path $PluginDst | Out-Null
Get-ChildItem -Path $PluginSrc -Recurse | ForEach-Object {
  $rel = $_.FullName.Substring($PluginSrc.Length).TrimStart('\', '/')
  $target = Join-Path $PluginDst $rel
  if ($_.PSIsContainer) {
    New-Item -ItemType Directory -Force -Path $target | Out-Null
  } else {
    $parent = Split-Path -Parent $target
    if (-not (Test-Path $parent)) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
    Copy-Item -Path $_.FullName -Destination $target -Force
  }
}
Write-Host "Installed/Updated native Antigravity plugin (v4.1) -> $PluginDst" -ForegroundColor Green
