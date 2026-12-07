<#
.SYNOPSIS
  Antigravity x Wuthering Waves Black Shores Shorekeeper v4.2 One-Click Installer
  Zero app.asar modification. Safe, portable, and 100% reversible.
#>
param(
  [switch]$SkipShortcuts
)

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "   Antigravity x 黑海岸 · 守岸人 v4.2 一键安装程序" -ForegroundColor Cyan
Write-Host "   Zero app.asar patch | Native Plugin + Launcher + Chibi Pet" -ForegroundColor DarkCyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Verify runtime assets (Source-only clone guard)
$PluginSrc   = Join-Path $Root "antigravity-plugin\shorekeeper-theme"
$LauncherExe = Join-Path $Root "native-launcher\ShorekeeperLauncher.exe"
$PetExe      = Join-Path $Root "desktop-pet\ShorekeeperPet.exe"
$PuppetAsset = Join-Path $PluginSrc "sidecars\shorekeeper_hub\assets\puppet-bundle.js"

if (-not (Test-Path $PuppetAsset) -or -not (Test-Path $LauncherExe) -or -not (Test-Path $PetExe)) {
  Write-Host "[!] 检测到当前目录为纯源码仓库（缺少编译后的 EXE 或音视频/立绘资源包）。" -ForegroundColor Yellow
  Write-Host "    请前往 GitHub Releases 下载完整懒人包：" -ForegroundColor Yellow
  Write-Host "    Antigravity-Shorekeeper-v4.2.0-Windows-Full.zip" -ForegroundColor White
  Write-Host "    解压后再双击「一键安装-黑海岸守岸人.bat」即可开箱即用！" -ForegroundColor Yellow
  Write-Host ""
  exit 1
}

# 2. Check Node.js availability
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
  Write-Host "[!] 未检测到 Node.js，请先安装 Node.js (v18+) 以便运行主题守护进程：https://nodejs.org/" -ForegroundColor Yellow
}

# 3. Install / Hot-Update Native Antigravity Plugin (safe even if Antigravity is running)
$PluginDst = Join-Path $env:USERPROFILE ".gemini\config\plugins\shorekeeper-theme"
Write-Host "[1/3] 正在安装 Antigravity 原生插件 -> $PluginDst" -ForegroundColor Green
New-Item -ItemType Directory -Force -Path $PluginDst | Out-Null

Get-ChildItem -Path $PluginSrc -Recurse | ForEach-Object {
  $rel = $_.FullName.Substring($PluginSrc.Length).TrimStart('\', '/')
  if ($rel -match '\.log$') { return }
  $target = Join-Path $PluginDst $rel
  if ($_.PSIsContainer) {
    New-Item -ItemType Directory -Force -Path $target | Out-Null
  } else {
    $parent = Split-Path -Parent $target
    if (-not (Test-Path $parent)) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
    Copy-Item -Path $_.FullName -Destination $target -Force
  }
}

# 4. Write portable paths.json (UTF-8 without BOM for Node.js JSON.parse)
$ConfigDir = Join-Path $env:USERPROFILE ".gemini\config\shorekeeper-theme"
New-Item -ItemType Directory -Force -Path $ConfigDir | Out-Null
$PathsJson = @{
  installRoot = $Root
  launcherExe = $LauncherExe
  petExe      = $PetExe
  version     = "4.2.0"
} | ConvertTo-Json -Depth 3
$Utf8NoBom = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllText((Join-Path $ConfigDir "paths.json"), $PathsJson, $Utf8NoBom)
Write-Host "[2/3] 已写入动态运行路径配置 -> $ConfigDir\paths.json" -ForegroundColor Green

# 5. Create Desktop Shortcuts
if (-not $SkipShortcuts) {
  $Desktop = [Environment]::GetFolderPath("Desktop")
  $Wsh = New-Object -ComObject WScript.Shell

  # Shortcut 1: Antigravity Shorekeeper Cold-Boot Launcher
  $LauncherLnk = Join-Path $Desktop "Antigravity · 黑海岸守岸人.lnk"
  $LauncherIco = Join-Path $Root "native-launcher\antigravity.ico"
  $Sc1 = $Wsh.CreateShortcut($LauncherLnk)
  $Sc1.TargetPath = $LauncherExe
  $Sc1.WorkingDirectory = Split-Path -Parent $LauncherExe
  if (Test-Path $LauncherIco) { $Sc1.IconLocation = "$LauncherIco,0" }
  $Sc1.Description = "Google Antigravity x 黑海岸守岸人 v4.2（5秒冷启动动画 + 液态玻璃主题 + 终末星域脉冲 + BGM/语音）"
  $Sc1.Save()

  # Shortcut 2: Windows Native Mochi-Chibi Desktop Pet
  $PetLnk = Join-Path $Desktop "守岸人 · Q版桌宠.lnk"
  $PetIco = Join-Path $Root "desktop-pet\shorekeeper_pet.ico"
  $Sc2 = $Wsh.CreateShortcut($PetLnk)
  $Sc2.TargetPath = $PetExe
  $Sc2.WorkingDirectory = Split-Path -Parent $PetExe
  if (Test-Path $PetIco) { $Sc2.IconLocation = "$PetIco,0" }
  $Sc2.Description = "鸣潮 · 黑海岸守岸人 Q 版软萌桌面宠物（透明置顶 · 拆关节动效 · 12条原声语音 · Antigravity AI联动）"
  $Sc2.Save()

  Write-Host "[3/3] 已在桌面创建两个专属快捷方式：" -ForegroundColor Green
  Write-Host "      - Antigravity · 黑海岸守岸人" -ForegroundColor Cyan
  Write-Host "      - 守岸人 · Q版桌宠" -ForegroundColor Cyan
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host "  安装完成！使用方式：" -ForegroundColor Green
Write-Host "  1. 先完全退出当前 Antigravity，再双击桌面「Antigravity · 黑海岸守岸人」启动。" -ForegroundColor White
Write-Host "  2. 双击桌面「守岸人 · Q版桌宠」随时召唤透明置顶 Q 版守岸人。" -ForegroundColor White
Write-Host "  3. 客户端内按 Alt+Shift+S 开关控制面板，按 Alt+Shift+V 听守岸人轻语。" -ForegroundColor White
Write-Host "  4. 注意：解压后的当前文件夹请勿删除或移动（否则需重新运行本安装脚本）。" -ForegroundColor Yellow
Write-Host "============================================================" -ForegroundColor Green
Write-Host ""
