# تشغيل مسار بضغطة واحدة — يستدعيه اختصار سطح المكتب و start.bat
# One-click launcher:
#   1) If the site is already running, just open it.
#   2) Otherwise start the server hidden: Node.js if installed, else the built-in PowerShell server.
#   3) Open the app in its own window (app mode) in the default browser, so the saved progress
#      (stored per browser) stays the same. Falls back to a normal tab for other browsers.
param(
  [switch]$NoBrowser,        # للاختبار: شغّل الخادم فقط
  [switch]$Tab,              # افتح في تبويب عادي بدل نافذة التطبيق
  [switch]$ForcePowerShell,  # للاختبار: تجاهل Node واستخدم الخادم الاحتياطي
  # المتصفح: default = الافتراضي في ويندوز، chrome/edge = هذا المتصفح تحديداً (التعرّف على الكلام يعمل فيهما)
  [ValidateSet('default', 'chrome', 'edge')][string]$Browser = 'default',
  [int]$Port = 5173
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$url = "http://localhost:$Port/"
$logFile = Join-Path $env:TEMP 'englishpath-launch.log'

function Write-Log([string]$msg) {
  try {
    if ((Test-Path $logFile) -and (Get-Item $logFile).Length -gt 100KB) { Remove-Item $logFile -Force }
    Add-Content -Path $logFile -Value "$(Get-Date -Format s)  $msg" -Encoding UTF8
  } catch {}
}

function Show-Problem([string]$msg) {
  Write-Log "ERROR: $msg"
  try {
    Add-Type -AssemblyName PresentationFramework
    [System.Windows.MessageBox]::Show($msg, 'مسار', 'OK', 'Warning') | Out-Null
  } catch { Write-Output $msg }
}

# هل خادم مسار هو اللي يرد على المنفذ؟
function Test-Ours {
  try {
    $req = [Net.HttpWebRequest]::Create("http://127.0.0.1:$Port/__ping")  # 127.0.0.1 not localhost: Windows waits ~2 s on ::1 first
    $req.Timeout = 1500
    $req.Proxy = $null
    $res = $req.GetResponse()
    $body = (New-Object IO.StreamReader $res.GetResponseStream()).ReadToEnd()
    $res.Close()
    return $body -eq 'englishpath'
  } catch { return $false }
}

function Test-PortBusy {
  $c = New-Object Net.Sockets.TcpClient
  try { $c.Connect('127.0.0.1', $Port); return $true } catch { return $false } finally { $c.Close() }
}

function Wait-Server([int]$seconds) {
  $deadline = (Get-Date).AddSeconds($seconds)
  while ((Get-Date) -lt $deadline) {
    if (Test-Ours) { return $true }
    Start-Sleep -Milliseconds 250
  }
  return $false
}

function Find-Node {
  $cmd = Get-Command node.exe -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($cmd) { return $cmd.Source }
  foreach ($p in "$env:ProgramFiles\nodejs\node.exe", "${env:ProgramFiles(x86)}\nodejs\node.exe", "$env:LOCALAPPDATA\Programs\nodejs\node.exe") {
    if ($p -and (Test-Path $p)) { return $p }
  }
  return $null
}

function Start-Server {
  $node = if ($ForcePowerShell) { $null } else { Find-Node }
  if ($node) {
    Write-Log "starting Node server: $node"
    Start-Process -FilePath $node -ArgumentList @("`"$root\tools\server.js`"", '--no-open', '--idle', '30') `
      -WorkingDirectory $root -WindowStyle Hidden
    if (Wait-Server 8) { return $true }
    Write-Log 'Node server did not answer, trying the PowerShell server'
  }
  $ps = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
  Write-Log 'starting PowerShell server'
  Start-Process -FilePath $ps -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden',
      '-File', "`"$root\tools\server.ps1`"", '-Port', $Port) -WorkingDirectory $root -WindowStyle Hidden
  return (Wait-Server 10)
}

# مسار متصفح محدد من سجل ويندوز (App Paths) — أو $null إذا غير مثبّت
function Find-Browser([string]$name) {
  $file = @{ chrome = 'chrome.exe'; edge = 'msedge.exe' }[$name]
  foreach ($hive in 'HKCU:', 'HKLM:') {
    try {
      $p = (Get-ItemProperty "$hive\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\$file" -ErrorAction Stop).'(default)'
      if ($p -and (Test-Path $p)) { return $p.Trim('"') }
    } catch {}
  }
  return $null
}

# المتصفح الافتراضي (أو المحدد بـ -Browser) — إذا كان من عائلة Chromium نفتح الموقع كنافذة تطبيق مستقلة
function Open-App {
  if ($NoBrowser) { return }
  $exe = $null
  if ($Browser -ne 'default') {
    $exe = Find-Browser $Browser
    if (-not $exe) { Write-Log "$Browser not found, using the default browser" }
  }
  if ($exe -and $Tab) {
    Write-Log "opening a tab in $exe"
    Start-Process -FilePath $exe -ArgumentList $url
    return
  }
  if (-not $exe -and -not $Tab) {
    try {
      $progId = (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\http\UserChoice' -ErrorAction Stop).ProgId
      $cmd = (Get-ItemProperty "Registry::HKEY_CLASSES_ROOT\$progId\shell\open\command" -ErrorAction Stop).'(default)'
      if ($cmd -match '^\s*"([^"]+\.exe)"') { $exe = $Matches[1] } elseif ($cmd -match '^\s*(\S+\.exe)') { $exe = $Matches[1] }
    } catch {}
  }
  $appMode = $exe -and (Test-Path $exe) -and ((Split-Path $exe -Leaf) -in 'chrome.exe', 'msedge.exe', 'brave.exe', 'vivaldi.exe', 'chromium.exe')
  if ($appMode) {
    Write-Log "opening app window with $exe"
    Start-Process -FilePath $exe -ArgumentList "--app=$url"
  } else {
    Write-Log 'opening in the default browser'
    Start-Process $url
  }
}

try {
  if (-not (Test-Ours)) {
    if (Test-PortBusy) {
      Show-Problem "المنفذ $Port مشغول ببرنامج آخر، فما قدر مسار يشتغل.`n`nأغلق البرنامج الآخر أو أعد تشغيل الجهاز، ثم جرّب مرة ثانية."
      exit 1
    }
    if (-not (Start-Server)) {
      Show-Problem "ما قدرت أشغّل خادم مسار.`n`nجرّب مرة ثانية، وإذا تكررت المشكلة ثبّت Node.js من nodejs.org.`nالتفاصيل في الملف: $logFile"
      exit 1
    }
  } else {
    Write-Log 'server already running'
  }
  Open-App
  exit 0
} catch {
  Show-Problem "صار خطأ أثناء تشغيل مسار:`n$($_.Exception.Message)"
  exit 1
}
