<#
.SYNOPSIS
  Cleanly uninstall Antigravity Black Shores Shorekeeper v4.2
  Restores 100% stock Antigravity without touching app.asar.
#>
param(
  [switch]$PurgeConfig
)

$ErrorActionPreference = 'Continue'

Write-Host ""
Write-Host "正在无损卸载 Antigravity · 黑海岸守岸人主题与快捷方式..." -ForegroundColor Yellow

# 1. Stop standalone Desktop Pet if running
Get-Process -Name "ShorekeeperPet" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue

# 2. Remove Native Antigravity Plugin
$PluginDst = Join-Path $env:USERPROFILE ".gemini\config\plugins\shorekeeper-theme"
if (Test-Path $PluginDst) {
  Remove-Item -Recurse -Force $PluginDst -ErrorAction SilentlyContinue
  if (Test-Path $PluginDst) {
    Write-Host "[!] 插件目录正被运行中的 Antigravity 占用，请先完全退出 Antigravity 后再次运行本脚本。" -ForegroundColor Red
  } else {
    Write-Host "[OK] 已移除插件目录：$PluginDst" -ForegroundColor Green
  }
} else {
  Write-Host "[OK] 插件目录已不存在，无需清理。" -ForegroundColor DarkGray
}

# 3. Remove Desktop Shortcuts
$Desktop = [Environment]::GetFolderPath("Desktop")
foreach ($name in @("Antigravity · 黑海岸守岸人.lnk", "守岸人 · Q版桌宠.lnk")) {
  $p = Join-Path $Desktop $name
  if (Test-Path $p) {
    Remove-Item -Force $p -ErrorAction SilentlyContinue
    Write-Host "[OK] 已删除桌面快捷方式：$name" -ForegroundColor Green
  }
}

# 4. Optionally purge user settings JSON
if ($PurgeConfig) {
  $ConfigDir = Join-Path $env:USERPROFILE ".gemini\config\shorekeeper-theme"
  if (Test-Path $ConfigDir) {
    Remove-Item -Recurse -Force $ConfigDir -ErrorAction SilentlyContinue
    Write-Host "[OK] 已清理用户配置目录：$ConfigDir" -ForegroundColor Green
  }
}

Write-Host ""
Write-Host "卸载完成！直接从原版 Antigravity 图标启动即可恢复 100% 官方原貌。" -ForegroundColor Cyan
Write-Host ""
