# يرسم أيقونات مسار (PNG + ICO) من نفس تصميم assets/icon.svg.
# Draws the app icons with System.Drawing (built into Windows). Run again after changing the design:
#   powershell -ExecutionPolicy Bypass -File tools\make-icons.ps1
Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root 'assets\icons'
New-Item -ItemType Directory -Force $out | Out-Null

function New-Icon([int]$size, [double]$inner = 1.0, [bool]$fullBleed = $false) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.PixelOffsetMode = 'HighQuality'
  $g.Clear([System.Drawing.Color]::Transparent)
  $green = [System.Drawing.ColorTranslator]::FromHtml('#0a6644')
  $k = $size / 64.0

  # الخلفية: مربع بزوايا دائرية (أو ممتلئ بالكامل للأيقونة القابلة للقص maskable)
  $bg = New-Object System.Drawing.SolidBrush $green
  if ($fullBleed) { $g.FillRectangle($bg, 0, 0, $size, $size) }
  else {
    $r = 14 * $k; $d = 2 * $r
    $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    $p.AddArc(0, 0, $d, $d, 180, 90); $p.AddArc($size - $d, 0, $d, $d, 270, 90)
    $p.AddArc($size - $d, $size - $d, $d, $d, 0, 90); $p.AddArc(0, $size - $d, $d, $d, 90, 90)
    $p.CloseFigure(); $g.FillPath($bg, $p)
  }

  # الرسم الداخلي (إطار اللوحة + سهم المخرج) مصغّر حول المركز بنسبة $inner
  $s = $k * $inner; $o = ($size - 64 * $s) / 2
  function P([double]$x, [double]$y) { New-Object System.Drawing.PointF ([float]($o + $x * $s)), ([float]($o + $y * $s)) }
  if ($size -ge 32) {
    $edge = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), ([float](2.5 * $s))
    $q = New-Object System.Drawing.Drawing2D.GraphicsPath
    $e0 = [float]($o + 5 * $s); $e1 = [float]($o + 59 * $s); $c = [float](18 * $s)
    $q.AddArc($e0, $e0, $c, $c, 180, 90); $q.AddArc($e1 - $c, $e0, $c, $c, 270, 90)
    $q.AddArc($e1 - $c, $e1 - $c, $c, $c, 0, 90); $q.AddArc($e0, $e1 - $c, $c, $c, 90, 90)
    $q.CloseFigure(); $g.DrawPath($edge, $q)
  }
  $w = if ($size -lt 32) { 7 } else { 5 }
  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), ([float]($w * $s))
  $pen.StartCap = 'Round'; $pen.EndCap = 'Round'; $pen.LineJoin = 'Round'
  $g.DrawLine($pen, (P 26 49), (P 26 17))
  $g.DrawLines($pen, [System.Drawing.PointF[]]@((P 18 25), (P 26 17), (P 34 25)))
  $arc = New-Object System.Drawing.Drawing2D.GraphicsPath
  $arc.AddLine((P 26 41), (P 36 41)); $arc.AddBezier((P 36 41), (P 41.5 41), (P 46 36.5), (P 46 31)); $arc.AddLine((P 46 31), (P 46 29))
  $g.DrawPath($pen, $arc)
  $g.Dispose()
  return $bmp
}

function Save-Png($bmp, $path) { $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose() }

foreach ($n in 16, 32, 48, 180, 192, 512) { Save-Png (New-Icon $n) (Join-Path $out "icon-$n.png") }
Save-Png (New-Icon 512 0.72 $true) (Join-Path $out 'maskable-512.png')

# ICO متعدد المقاسات (كل مقاس صورة PNG داخل الملف — مدعوم منذ Windows Vista)
$sizes = 16, 24, 32, 48, 64, 128, 256
$blobs = foreach ($n in $sizes) {
  $ms = New-Object System.IO.MemoryStream
  $b = New-Icon $n; $b.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png); $b.Dispose()
  , $ms.ToArray()
}
$fs = [System.IO.File]::Create((Join-Path $root 'assets\icon.ico'))
$w = New-Object System.IO.BinaryWriter $fs
$w.Write([UInt16]0); $w.Write([UInt16]1); $w.Write([UInt16]$sizes.Count)
$offset = 6 + 16 * $sizes.Count
for ($i = 0; $i -lt $sizes.Count; $i++) {
  $n = $sizes[$i]; $dim = if ($n -ge 256) { 0 } else { $n }
  $w.Write([byte]$dim); $w.Write([byte]$dim); $w.Write([byte]0); $w.Write([byte]0)
  $w.Write([UInt16]1); $w.Write([UInt16]32)
  $w.Write([UInt32]$blobs[$i].Length); $w.Write([UInt32]$offset)
  $offset += $blobs[$i].Length
}
foreach ($b in $blobs) { $w.Write($b) }
$w.Close()
Write-Output "icons written to $out and assets\icon.ico"
