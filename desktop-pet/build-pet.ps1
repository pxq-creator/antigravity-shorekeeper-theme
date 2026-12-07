$ErrorActionPreference = 'Stop'
$PetDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$Root = Split-Path -Parent $PetDir
$Csc = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$WpfDir = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\WPF"

if (-not (Test-Path $Csc)) { throw "Missing .NET 4.8 csc.exe at $Csc" }

# 1. Copy 12 mastered Shorekeeper voice capsules into desktop-pet/voices/
$VoicesDst = Join-Path $PetDir "voices"
New-Item -ItemType Directory -Force -Path $VoicesDst | Out-Null
Copy-Item "$Root\exports\audio\voice_capsules\*.mp3" $VoicesDst -Force

# 2. Generate crisp multi-size ICO icon from Chibi Shorekeeper head!
$IcoPath = Join-Path $PetDir "shorekeeper_pet.ico"
python -c "
from PIL import Image
im = Image.open(r'$PetDir\sprites\state_idle_full.png').convert('RGBA')
# Center-crop slightly toward her cute chibi head & upper body for maximum icon clarity
w, h = im.size
crop = im.crop((int(w*0.04), 0, int(w*0.96), int(h*0.92)))
crop.save(r'$IcoPath', format='ICO', sizes=[(256,256),(128,128),(64,64),(48,48),(32,32),(16,16)])
print('Generated chibi ICO ->', r'$IcoPath')
"

# 3. Compile ShorekeeperPet.exe (Native 32-bit Per-Pixel Transparent Win32 Layered Window)
$OutExe = Join-Path $PetDir "ShorekeeperPet.exe"
$SrcCs = Join-Path $PetDir "ShorekeeperPet.cs"

& $Csc `
  /nologo `
  /target:winexe `
  /optimize+ `
  /platform:anycpu `
  /win32icon:$IcoPath `
  /r:System.Windows.Forms.dll `
  /r:System.Drawing.dll `
  /r:"$WpfDir\PresentationCore.dll" `
  /r:"$WpfDir\WindowsBase.dll" `
  /out:$OutExe `
  $SrcCs

if ($LASTEXITCODE -ne 0) { throw "csc compilation failed!" }
Write-Host "Compiled native Windows Desktop Pet -> $OutExe" -ForegroundColor Green

# 4. Create Desktop Shortcut: 守岸人 · Q版桌宠.lnk
$Desktop = [Environment]::GetFolderPath("Desktop")
$LnkPath = Join-Path $Desktop "守岸人 · Q版桌宠.lnk"
$Wsh = New-Object -ComObject WScript.Shell
$Sc = $Wsh.CreateShortcut($LnkPath)
$Sc.TargetPath = $OutExe
$Sc.WorkingDirectory = $PetDir
$Sc.IconLocation = "$IcoPath,0"
$Sc.Description = "鸣潮 · 黑海岸守岸人 Q 版软萌桌面宠物（透明置顶 · 拆关节动效 · 12条原声语音 · Antigravity AI联动）"
$Sc.Save()
Write-Host "Created Desktop Shortcut -> $LnkPath" -ForegroundColor Cyan
