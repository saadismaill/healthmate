param(
  [int]$Port = 5173
)
Add-Type -AssemblyName System.Net.Http
$listener = New-Object System.Net.HttpListener
$prefix = "http://localhost:$Port/"
$listener.Prefixes.Add($prefix)
$listener.Start()
Write-Host "HealthMate dev server running at $prefix"

# Load proxy target from dev.local.json
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent $root
$cfgPath = Join-Path $root 'dev.local.json'
$proxyUrl = $null
if (Test-Path $cfgPath) {
  try { $json = Get-Content $cfgPath -Raw | ConvertFrom-Json; $proxyUrl = $json.functionUrl } catch {}
}

$mime = @{ '.html'='text/html'; '.css'='text/css'; '.js'='text/javascript'; '.svg'='image/svg+xml'; '.json'='application/json'; '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.webp'='image/webp'; '.pdf'='application/pdf' }

function Send-Bytes($ctx, [byte[]]$bytes, $ctype){
  $ctx.Response.ContentType = $ctype
  $ctx.Response.ContentLength64 = $bytes.Length
  $ctx.Response.OutputStream.Write($bytes,0,$bytes.Length)
  $ctx.Response.OutputStream.Close()
}

function Send-Text($ctx, $text, $status=200, $ctype='text/plain'){
  $ctx.Response.StatusCode = $status
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($text)
  Send-Bytes $ctx $bytes $ctype
}

$http = New-Object System.Net.Http.HttpClient

while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  Start-Job -ArgumentList $ctx,$root,$mime,$proxyUrl,$http -ScriptBlock {
    param($ctx,$root,$mime,$proxyUrl,$http)
    try {
      $path = $ctx.Request.Url.AbsolutePath
      if ($path -eq '/') { $path = '/index.html' }

      if ($path -eq '/api/analyze') {
        if (-not $proxyUrl) { Send-Text $ctx 'No functionUrl in dev.local.json' 501; return }
        $sr = New-Object System.IO.StreamReader($ctx.Request.InputStream)
        $body = $sr.ReadToEnd()
        $msg = New-Object System.Net.Http.StringContent($body,[System.Text.Encoding]::UTF8,'application/json')
        $resp = $http.PostAsync($proxyUrl,$msg).Result
        $txt = $resp.Content.ReadAsStringAsync().Result
        $ctx.Response.StatusCode = [int]$resp.StatusCode
        $ctype = $resp.Content.Headers.ContentType.ToString()
        $bytes = [System.Text.Encoding]::UTF8.GetBytes($txt)
        $ctx.Response.ContentType = $ctype
        $ctx.Response.OutputStream.Write($bytes,0,$bytes.Length)
        $ctx.Response.OutputStream.Close()
        return
      }

      $fsPath = Join-Path $root ($path.TrimStart('/').Replace('/','\\'))
      if (!(Test-Path $fsPath)) { Send-Text $ctx 'Not found' 404; return }
      $ext = [System.IO.Path]::GetExtension($fsPath).ToLower()
      $ctype = $mime[$ext]; if (-not $ctype) { $ctype = 'application/octet-stream' }
      $bytes = [System.IO.File]::ReadAllBytes($fsPath)
      $ctx.Response.StatusCode = 200
      Send-Bytes $ctx $bytes $ctype
    } catch {
      try { Send-Text $ctx $_.Exception.Message 500 } catch {}
    }
  } | Out-Null
}
