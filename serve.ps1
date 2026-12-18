# Tiny static file server for previewing the site locally.
# Usage: powershell -ExecutionPolicy Bypass -File serve.ps1 [-Port 8080]
param([int]$Port = 8080)

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$mime = @{
  '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
  '.js' = 'application/javascript; charset=utf-8'; '.json' = 'application/json'
  '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.svg' = 'image/svg+xml'; '.ico' = 'image/x-icon'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Output "QuadFind preview running at http://localhost:$Port/ (Ctrl+C to stop)"

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $rawPath = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))

    # Proxy /api/data to live Vercel Neon PostgreSQL backend so localhost shares live campus posts
    if ($rawPath -eq 'api/data') {
      try {
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
        $req = [Net.HttpWebRequest]::Create('https://quadfind.vercel.app/api/data')
        $req.Method = $ctx.Request.HttpMethod
        $req.Timeout = 10000
        if ($ctx.Request.HttpMethod -eq 'POST') {
          $reader = New-Object IO.StreamReader($ctx.Request.InputStream, $ctx.Request.ContentEncoding)
          $bodyText = $reader.ReadToEnd()
          $bodyBytes = [Text.Encoding]::UTF8.GetBytes($bodyText)
          $req.ContentType = 'application/json'
          $req.ContentLength = $bodyBytes.Length
          $reqStream = $req.GetRequestStream()
          $reqStream.Write($bodyBytes, 0, $bodyBytes.Length)
          $reqStream.Close()
        }
        $resp = $req.GetResponse()
        $respReader = New-Object IO.StreamReader($resp.GetResponseStream())
        $respText = $respReader.ReadToEnd()
        $resp.Close()
        $ctx.Response.StatusCode = 200
        $ctx.Response.ContentType = 'application/json; charset=utf-8'
        $bytes = [Text.Encoding]::UTF8.GetBytes($respText)
      } catch {
        $ctx.Response.StatusCode = 502
        $ctx.Response.ContentType = 'application/json; charset=utf-8'
        $bytes = [Text.Encoding]::UTF8.GetBytes('{"ok":false,"connected":false}')
      }
      try {
        $ctx.Response.Headers.Add('Cache-Control', 'no-store')
        $ctx.Response.ContentLength64 = $bytes.Length
        $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        $ctx.Response.OutputStream.Close()
      } catch { }
      continue
    }

    $path = $rawPath
    if ([string]::IsNullOrEmpty($path)) { $path = 'index.html' }
    $file = Join-Path $root $path
    $full = [IO.Path]::GetFullPath($file)
    # Only serve files inside the project folder, and never the design/docs folders.
    $blocked = $full.StartsWith((Join-Path $root 'design')) -or $full.StartsWith((Join-Path $root 'docs'))
    if (-not $full.StartsWith($root) -or $blocked -or -not (Test-Path $full -PathType Leaf)) {
      $ctx.Response.StatusCode = 404
      $bytes = [Text.Encoding]::UTF8.GetBytes('Not found')
    } else {
      $ext = [IO.Path]::GetExtension($full).ToLower()
      $ctx.Response.ContentType = $(if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' })
      $bytes = [IO.File]::ReadAllBytes($full)
    }
    try {
      $ctx.Response.Headers.Add('Cache-Control', 'no-store')
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
      $ctx.Response.OutputStream.Close()
    } catch { }
  }
} finally {
  $listener.Stop()
}
