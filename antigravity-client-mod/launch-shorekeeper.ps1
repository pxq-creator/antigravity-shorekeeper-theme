param(
  [switch]$HotReloadOnly
)

$ErrorActionPreference = "SilentlyContinue"
$ModDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Split-Path -Parent $ModDir
$LauncherExe = Join-Path $RootDir "native-launcher\ShorekeeperLauncher.exe"
$DaemonJs = Join-Path $ModDir "daemon-v4.mjs"

if ($HotReloadOnly) {
  Write-Host "[Shorekeeper v4] 仅启动热更新守护进程 (DevToolsActivePort 自动发现)..." -ForegroundColor Cyan
  Start-Process -FilePath "node" -ArgumentList "`"$DaemonJs`"" -WorkingDirectory $ModDir -WindowStyle Hidden
  exit 0
}

if (Test-Path $LauncherExe) {
  Write-Host "[Shorekeeper v4] 正在启动 Windows 原生零白屏开场器 (ShorekeeperLauncher.exe)..." -ForegroundColor Cyan
  Start-Process -FilePath $LauncherExe -WorkingDirectory (Split-Path -Parent $LauncherExe)
} else {
  Write-Host "[Shorekeeper v4] 未找到原生启动器，回退直接启动守护进程..." -ForegroundColor Yellow
  Start-Process -FilePath "node" -ArgumentList "`"$DaemonJs`"" -WorkingDirectory $ModDir -WindowStyle Hidden
}
