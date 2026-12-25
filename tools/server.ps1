# خادم احتياطي يعمل بـ PowerShell المدمج في ويندوز — يُستخدم فقط إذا لم يكن Node.js مثبّتاً.
# Fallback static server for machines without Node.js. Same address (http://localhost:5173/) so the
# saved progress in the browser is the same. Stops itself after -IdleMinutes without any request.
param(
  [int]$Port = 5173,
  [int]$IdleMinutes = 30
)
$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Split-Path -Parent $PSScriptRoot))

$types = @{
  '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.mjs' = 'text/javascript; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json; charset=utf-8'
  '.webmanifest' = 'application/manifest+json; charset=utf-8'; '.svg' = 'image/svg+xml'; '.png' = 'image/png'
  '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'; '.webp' = 'image/webp'; '.ico' = 'image/x-icon'
  '.mp3' = 'audio/mpeg'; '.ogg' = 'audio/ogg'; '.wav' = 'audio/wav'; '.mp4' = 'video/mp4'; '.woff2' = 'font/woff2'
  '.wasm' = 'application/wasm'
  '.txt' = 'text/plain; charset=utf-8'; '.md' = 'text/plain; charset=utf-8'; '.csv' = 'text/csv; charset=utf-8'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Prefixes.Add("http://127.0.0.1:$Port/")
$listener.Start()
Write-Output "EnglishPath (PowerShell server) on http://localhost:$Port/"
$last = Get-Date

try {
  while ($listener.IsListening) {
    $task = $listener.GetContextAsync()
    while (-not $task.Wait(30000)) {
      if (((Get-Date) - $last).TotalMinutes -ge $IdleMinutes) { return }
    }
    $last = Get-Date
    $ctx = $task.Result
    $res = $ctx.Response
    try {
      $res.Headers['X-EnglishPath'] = '1'
      $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
      if ($path -eq '/__ping') {
        $res.Headers['Cache-Control'] = 'no-store'
        $bytes = [Text.Encoding]::ASCII.GetBytes('englishpath')
        $res.ContentType = 'text/plain'
      } else {
        if ($path.EndsWith('/')) { $path += 'index.html' }
        $file = [IO.Path]::GetFullPath((Join-Path $root $path.TrimStart('/')))
        if (-not $file.StartsWith($root + [IO.Path]::DirectorySeparatorChar) -or -not [IO.File]::Exists($file)) {
          $res.StatusCode = 404
          $bytes = [Text.Encoding]::UTF8.GetBytes('Not found')
          $res.ContentType = 'text/plain; charset=utf-8'
        } else {
          $bytes = [IO.File]::ReadAllBytes($file)
          $ext = [IO.Path]::GetExtension($file).ToLower()
          $res.ContentType = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
          $res.Headers['Cache-Control'] = 'no-cache'
          $res.Headers['Cross-Origin-Opener-Policy'] = 'same-origin'
          $res.Headers['Cross-Origin-Embedder-Policy'] = 'credentialless'
        }
      }
      $res.ContentLength64 = $bytes.Length
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
    } catch {
      try { $res.StatusCode = 500 } catch {}
    } finally {
      $res.Close()
    }
  }
} finally {
  $listener.Stop()
  $listener.Close()
}
