# Tiny static file server for previewing the site locally.
# Usage: powershell -ExecutionPolicy Bypass -File serve.ps1 [-Port 8080]
param([int]$Port = 8080)

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$mime = @{
  '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
  '.js' = 'application/javascript; charset=utf-8'; '.json' = 'application/json'
  '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.svg' = 'image/svg+xml'; '.ico' = 'image/x-icon'
}

function Get-LocalEnvMap {
  $map = @{}
  $envFile = Join-Path $root '.env.local'
  if (Test-Path $envFile) {
    foreach ($line in (Get-Content $envFile)) {
      $trim = $line.Trim()
      if ($trim -and -not $trim.StartsWith('#') -and $trim.Contains('=')) {
        $idx = $trim.IndexOf('=')
        $k = $trim.Substring(0, $idx).Trim()
        $v = $trim.Substring($idx + 1).Trim().Trim('"').Trim("'")
        $map[$k] = $v
      }
    }
  }
  return $map
}

function Normalize-GhanaPhone([string]$raw) {
  if (-not $raw) { return '' }
  $c = ($raw.Trim() -replace '[\s\-\(\)\.]', '')
  if ($c.StartsWith('+')) { $c = $c.Substring(1) }
  if ($c.StartsWith('00')) { $c = $c.Substring(2) }
  if ($c -match '^0[235]\d{8}$') { $c = '233' + $c.Substring(1) }
  elseif ($c -match '^[235]\d{8}$') { $c = '233' + $c }
  if ($c -notmatch '^[1-9]\d{9,14}$') { return '' }
  return $c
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

    if ($rawPath -eq 'api/send-email' -and $ctx.Request.HttpMethod -eq 'GET') {
      $ctx.Response.StatusCode = 200
      $ctx.Response.ContentType = 'application/json; charset=utf-8'
      $bytes = [Text.Encoding]::UTF8.GetBytes('{"configured":false}')
      try {
        $ctx.Response.Headers.Add('Cache-Control', 'no-store')
        $ctx.Response.ContentLength64 = $bytes.Length
        $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        $ctx.Response.OutputStream.Close()
      } catch { }
      continue
    }

    if ($rawPath -eq 'api/send-sms') {
      $envMap = Get-LocalEnvMap
      $clientId = if ($env:HUBTEL_CLIENT_ID) { $env:HUBTEL_CLIENT_ID.Trim() } elseif ($envMap['HUBTEL_CLIENT_ID']) { $envMap['HUBTEL_CLIENT_ID'].Trim() } else { '' }
      $clientSecret = if ($env:HUBTEL_CLIENT_SECRET) { $env:HUBTEL_CLIENT_SECRET.Trim() } elseif ($envMap['HUBTEL_CLIENT_SECRET']) { $envMap['HUBTEL_CLIENT_SECRET'].Trim() } else { '' }
      $senderId = if ($env:HUBTEL_SENDER_ID) { $env:HUBTEL_SENDER_ID.Trim() } elseif ($envMap['HUBTEL_SENDER_ID']) { $envMap['HUBTEL_SENDER_ID'].Trim() } else { 'QuadFind' }
      if (-not $senderId) { $senderId = 'QuadFind' }
      if ($senderId.Length -gt 11) { $senderId = $senderId.Substring(0, 11) }
      $hasCreds = [bool]($clientId -and $clientSecret)

      if ($ctx.Request.HttpMethod -eq 'GET') {
        $ctx.Response.StatusCode = 200
        $ctx.Response.ContentType = 'application/json; charset=utf-8'
        $respObj = @{ configured = $hasCreds; provider = 'hubtel'; sender = $senderId } | ConvertTo-Json -Compress
        $bytes = [Text.Encoding]::UTF8.GetBytes($respObj)
      } elseif ($ctx.Request.HttpMethod -eq 'POST') {
        $reader = New-Object IO.StreamReader($ctx.Request.InputStream, $ctx.Request.ContentEncoding)
        $bodyJson = $reader.ReadToEnd() | ConvertFrom-Json
        if (-not $hasCreds) {
          $ctx.Response.StatusCode = 503
          $respObj = @{ ok = $false; configured = $false; error = 'HUBTEL_CLIENT_ID and HUBTEL_CLIENT_SECRET are not configured in .env.local yet.' } | ConvertTo-Json -Compress
        } else {
          $recip = Normalize-GhanaPhone ([string]$bodyJson.to_phone)
          $msg = ([string]$bodyJson.message).Trim()
          if (-not $recip -or -not $msg) {
            $ctx.Response.StatusCode = 400
            $respObj = @{ ok = $false; error = 'Invalid Ghana/international phone number or empty SMS message.' } | ConvertTo-Json -Compress
          } else {
            try {
              [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
              $basicToken = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("${clientId}:${clientSecret}"))
              $payloadObj = @{ From = $senderId; To = $recip; Content = $msg }
              $hubRes = Invoke-RestMethod -Uri 'https://smsc.hubtel.com/v1/messages/send' -Method Post -Headers @{ 'Authorization' = "Basic $basicToken"; 'Content-Type' = 'application/json'; 'Accept' = 'application/json' } -Body ([Text.Encoding]::UTF8.GetBytes(($payloadObj | ConvertTo-Json -Compress)))
              if ($null -ne $hubRes.status -and [int]$hubRes.status -ne 0) {
                $ctx.Response.StatusCode = 502
                $desc = if ($hubRes.statusDescription) { $hubRes.statusDescription } else { "status $($hubRes.status)" }
                $respObj = @{ ok = $false; mode = 'live'; error = "Hubtel error: $desc" } | ConvertTo-Json -Compress
              } else {
                $ctx.Response.StatusCode = 200
                $respObj = @{ ok = $true; mode = 'live'; provider = 'hubtel'; recipient = $recip; detail = "SMS delivered via Hubtel ($senderId)." } | ConvertTo-Json -Compress
              }
            } catch {
              $ctx.Response.StatusCode = 502
              $respObj = @{ ok = $false; mode = 'live'; error = ('Hubtel error: ' + $_.Exception.Message) } | ConvertTo-Json -Compress
            }
          }
        }
        $ctx.Response.ContentType = 'application/json; charset=utf-8'
        $bytes = [Text.Encoding]::UTF8.GetBytes($respObj)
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
