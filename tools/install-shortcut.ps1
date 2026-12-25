# ينشئ اختصار «مسار» على سطح المكتب (وفي قائمة ابدأ) يشغّل الموقع بضغطة واحدة.
# Creates a Desktop (and Start menu) shortcut that runs tools\launch.ps1 with no console window.
# Run it again if you move the EnglishPath folder.
# -Browser chrome : الاختصار يفتح مسار في Chrome دائماً (أفضل لقسم «تحدّث») حتى لو متصفحك الافتراضي غيره.
param(
  [switch]$NoStartMenu,
  [ValidateSet('default', 'chrome', 'edge')][string]$Browser = 'default'
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$ps = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$shell = New-Object -ComObject WScript.Shell

$targets = @([Environment]::GetFolderPath('Desktop'))
if (-not $NoStartMenu) { $targets += [Environment]::GetFolderPath('Programs') }

foreach ($dir in $targets) {
  # WScript.Shell ما يحفظ أسماء ملفات عربية، فنحفظ باسم مؤقت ثم نعيد التسمية
  $tmp = Join-Path $dir 'EnglishPath-shortcut.lnk'
  $final = Join-Path $dir 'مسار.lnk'
  $lnk = $shell.CreateShortcut($tmp)
  $lnk.TargetPath = $ps
  $lnk.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$root\tools\launch.ps1`"" + $(if ($Browser -ne 'default') { " -Browser $Browser" } else { '' })
  $lnk.WorkingDirectory = $root
  $lnk.IconLocation = "$root\assets\icon.ico,0"
  $lnk.WindowStyle = 7   # مصغّر: لا تظهر نافذة سوداء
  $lnk.Description = 'مسار — تعلّم الإنجليزية'
  $lnk.Save()
  Move-Item -LiteralPath $tmp -Destination $final -Force
  Write-Output "shortcut: $final"
}
