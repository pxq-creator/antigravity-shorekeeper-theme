$ErrorActionPreference = 'Stop'
$PluginDst = Join-Path $env:USERPROFILE ".gemini\config\plugins\shorekeeper-theme"
if (Test-Path $PluginDst) {
  Remove-Item -Recurse -Force $PluginDst
  Write-Host "Removed plugin: $PluginDst" -ForegroundColor Yellow
} else {
  Write-Host "Plugin is not installed."
}
