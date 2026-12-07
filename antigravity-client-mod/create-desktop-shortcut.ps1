$ModDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Split-Path -Parent $ModDir
$LauncherExe = Join-Path $RootDir "native-launcher\ShorekeeperLauncher.exe"
$Desktop = [Environment]::GetFolderPath("Desktop")
$ShortcutPath = Join-Path $Desktop "Antigravity · 黑海岸守岸人.lnk"
$IconPath = Join-Path $RootDir "native-launcher\antigravity.ico"

$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut($ShortcutPath)
$Shortcut.TargetPath = $LauncherExe
$Shortcut.WorkingDirectory = Split-Path -Parent $LauncherExe
if (Test-Path $IconPath) {
  $Shortcut.IconLocation = "$IconPath,0"
}
$Shortcut.Description = "Google Antigravity · 黑海岸守岸人 v4（零白屏冷启动开场 + 18层拆关节木偶液态玻璃主题）"
$Shortcut.Save()

Write-Host "Updated desktop shortcut -> $ShortcutPath (target: $LauncherExe)" -ForegroundColor Green
