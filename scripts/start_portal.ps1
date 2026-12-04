[CmdletBinding()]
param(
    [int]$StartPort = 8765,
    [int]$EndPort = 8790,
    [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$Root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$Logs = Join-Path $Root 'logs'
$PidFile = Join-Path $Logs 'portal.pid'
$UrlFile = Join-Path $Logs 'portal.url'
$LogFile = Join-Path $Logs 'portal.log'
$StopFile = Join-Path $Logs 'portal.stop'
$Utf8NoBom = [System.Text.UTF8Encoding]::new($false)

New-Item -ItemType Directory -Force -Path $Logs | Out-Null

function Write-PortalLog {
    param([string]$Message)
    $line = '[{0}] {1}{2}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message, [Environment]::NewLine
    try {
        [System.IO.File]::AppendAllText($LogFile, $line, $Utf8NoBom)
    }
    catch {
        # A worker may hold the log file for a moment; never fail the server for this.
        Start-Sleep -Milliseconds 30
        try { [System.IO.File]::AppendAllText($LogFile, $line, $Utf8NoBom) } catch { }
    }
    Write-Host $Message
}

function Test-TcpPort {
    param([int]$Port)
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $async = $client.BeginConnect('127.0.0.1', $Port, $null, $null)
        $ok = $async.AsyncWaitHandle.WaitOne(180)
        if (-not $ok) { return $false }
        $client.EndConnect($async)
        return $true
    }
    catch { return $false }
    finally { $client.Close() }
}

function Get-EngineStatus {
    $specs = @(
        @{ id = 'transformer'; name = 'Transformer Explainer'; folder = 'transformer-explainer'; port = 5173; route = 'transformer'; icon = '▦'; license = 'MIT'; role = '可选参考引擎；默认课程使用离线教学模拟' },
        @{ id = 'rag'; name = 'RAG-Play'; folder = 'rag-play'; port = 3000; route = 'rag'; icon = '▤'; license = 'MIT'; role = '可选参考引擎；当前 RAG 课程使用本地可解释教学算法' },
        @{ id = 'inference'; name = 'LLM Inference Explained'; folder = 'llm-inference-explained'; port = 4173; route = 'inference'; icon = '◈'; license = 'MIT'; role = '可选参考引擎；当前推理课程使用透明的参数估算' },
        @{ id = 'agent-loop'; name = 'Agent Loop Visualizer'; folder = 'agent-loop-visualizer'; port = 8501; route = 'agent-loop'; icon = '⟳'; license = 'Apache-2.0'; role = '可选参考引擎；当前 Agent 课程使用分步执行模拟' }
    )
    $items = @()
    $enginesRoot = Join-Path $Root 'engines'
    foreach ($spec in $specs) {
        $folder = Join-Path $enginesRoot $spec.folder
        $cloned = Test-Path -LiteralPath $folder -PathType Container
        $hasPackage = (Test-Path -LiteralPath (Join-Path $folder 'package.json') -PathType Leaf) -or (Test-Path -LiteralPath (Join-Path $folder 'streamlit_app.py') -PathType Leaf)
        if ($spec.id -eq 'agent-loop') {
            $depsReady = Test-Path -LiteralPath (Join-Path $folder '.ailab-ready') -PathType Leaf
        }
        else {
            $depsReady = Test-Path -LiteralPath (Join-Path $folder 'node_modules') -PathType Container
        }
        $items += [ordered]@{
            id = $spec.id; name = $spec.name; folder = $spec.folder; port = $spec.port
            route = $spec.route; icon = $spec.icon; license = $spec.license; role = $spec.role
            installed = [bool]($cloned -and $hasPackage)
            dependenciesReady = [bool]$depsReady
            online = [bool](Test-TcpPort -Port $spec.port)
        }
    }
    return $items
}

# ---------------------------------------------------------------------------
# Request worker. One instance per client connection, executed inside a
# runspace pool, so the browser's parallel connections are served concurrently
# instead of queueing behind a single socket read. Connections stay open for
# keep-alive requests, and text assets are gzip-compressed once and cached.
# ---------------------------------------------------------------------------
$WorkerSource = @'
param($Client, [int]$Port, [string]$Root, $GzCache, [string]$EngineJson, $Utf8NoBom)

$Blocked = @('scripts', 'logs', 'engines', 'node_modules', '.git', '.venv', '__pycache__')
$Compressible = @('.html', '.htm', '.js', '.mjs', '.css', '.svg', '.json', '.txt', '.md', '.map')
$Mime = @{
    '.html' = 'text/html; charset=utf-8'
    '.htm' = 'text/html; charset=utf-8'
    '.js' = 'application/javascript; charset=utf-8'
    '.mjs' = 'application/javascript; charset=utf-8'
    '.css' = 'text/css; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.svg' = 'image/svg+xml; charset=utf-8'
    '.png' = 'image/png'
    '.jpg' = 'image/jpeg'
    '.jpeg' = 'image/jpeg'
    '.webp' = 'image/webp'
    '.gif' = 'image/gif'
    '.ico' = 'image/x-icon'
    '.woff' = 'font/woff'
    '.woff2' = 'font/woff2'
    '.ttf' = 'font/ttf'
    '.otf' = 'font/otf'
    '.wasm' = 'application/wasm'
    '.map' = 'application/json; charset=utf-8'
    '.txt' = 'text/plain; charset=utf-8'
    '.md' = 'text/plain; charset=utf-8'
    '.pdf' = 'application/pdf'
}

function Send-Bytes {
    param($Stream, [int]$Code, [string]$Reason, [string]$Type, [byte[]]$Body, [bool]$HeadOnly, [string]$CacheControl, [string]$Encoding, [bool]$KeepAlive)
    if ($null -eq $Body) { $Body = [byte[]]@() }
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.Append("HTTP/1.1 $Code $Reason`r`n")
    [void]$sb.Append("Content-Type: $Type`r`n")
    [void]$sb.Append("Content-Length: $($Body.Length)`r`n")
    [void]$sb.Append("Cache-Control: $CacheControl`r`n")
    [void]$sb.Append("X-Content-Type-Options: nosniff`r`n")
    if ($Encoding) {
        [void]$sb.Append("Content-Encoding: $Encoding`r`n")
        [void]$sb.Append("Vary: Accept-Encoding`r`n")
    }
    if ($KeepAlive) { [void]$sb.Append("Connection: keep-alive`r`n") }
    else { [void]$sb.Append("Connection: close`r`n") }
    [void]$sb.Append("`r`n")
    $head = [System.Text.Encoding]::ASCII.GetBytes($sb.ToString())
    $Stream.Write($head, 0, $head.Length)
    if (-not $HeadOnly -and $Body.Length -gt 0) { $Stream.Write($Body, 0, $Body.Length) }
    $Stream.Flush()
}

function Get-Payload {
    param([string]$Path, [string]$Ext, [bool]$GzipOk)
    if (-not $GzipOk -or -not ($Compressible -contains $Ext)) {
        return @{ Body = [System.IO.File]::ReadAllBytes($Path); Encoding = '' }
    }
    $info = New-Object System.IO.FileInfo($Path)
    $key = $Path + '|' + $info.LastWriteTimeUtc.Ticks
    if ($GzCache.ContainsKey($key)) {
        return @{ Body = $GzCache[$key]; Encoding = 'gzip' }
    }
    $raw = [System.IO.File]::ReadAllBytes($Path)
    $ms = New-Object System.IO.MemoryStream
    # Optimal is worth it here: the result is cached for the life of the process,
    # so the extra CPU is paid once per file, not once per visitor.
    $gz = New-Object System.IO.Compression.GZipStream($ms, [System.IO.Compression.CompressionLevel]::Optimal, $true)
    $gz.Write($raw, 0, $raw.Length)
    $gz.Dispose()
    $bytes = $ms.ToArray()
    $ms.Dispose()
    if ($bytes.Length -ge $raw.Length) {
        return @{ Body = $raw; Encoding = '' }
    }
    # Shared between runspaces; a duplicate write under a race is harmless.
    $GzCache[$key] = $bytes
    return @{ Body = $bytes; Encoding = 'gzip' }
}

$stream = $null
$reader = $null
try {
    $stream = $Client.GetStream()
    $stream.ReadTimeout = 20000
    $stream.WriteTimeout = 180000
    $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 8192, $true)
}
catch {
    try { $Client.Close() } catch { }
    return
}

try {
    while ($true) {
        $requestLine = $null
        try { $requestLine = $reader.ReadLine() } catch { break }
        if ([string]::IsNullOrWhiteSpace($requestLine)) { break }

        $parts = $requestLine.Split(' ')
        if ($parts.Length -lt 2) { break }
        $method = $parts[0].ToUpperInvariant()
        $target = $parts[1]

        $headers = @{}
        while ($true) {
            $h = $null
            try { $h = $reader.ReadLine() } catch { $h = $null }
            if ($null -eq $h -or $h.Length -eq 0) { break }
            $sep = $h.IndexOf(':')
            if ($sep -gt 0) {
                $headers[$h.Substring(0, $sep).Trim().ToLowerInvariant()] = $h.Substring($sep + 1).Trim()
            }
        }

        $conn = ''
        if ($headers.ContainsKey('connection')) { $conn = ([string]$headers['connection']).ToLowerInvariant() }
        $keepAlive = -not ($conn -eq 'close')
        $headOnly = $method -eq 'HEAD'
        $gzipOk = $headers.ContainsKey('accept-encoding') -and ([string]$headers['accept-encoding']) -match 'gzip'

        if ($method -ne 'GET' -and -not $headOnly) {
            Send-Bytes -Stream $stream -Code 405 -Reason 'Method Not Allowed' -Type 'text/plain; charset=utf-8' -Body $Utf8NoBom.GetBytes('Method Not Allowed') -HeadOnly $false -CacheControl 'no-store' -Encoding '' -KeepAlive $false
            break
        }

        $rawPath = ($target -split '\?', 2)[0]
        try { $requestPath = [System.Uri]::UnescapeDataString($rawPath) } catch { $requestPath = '/' }
        if ([string]::IsNullOrWhiteSpace($requestPath)) { $requestPath = '/' }

        if ($requestPath -eq '/api/status') {
            $json = '{"ok":true,"portalUrl":"http://127.0.0.1:' + $Port + '/","portalPort":' + $Port + ',"localOnly":true,"executionMode":"teaching-simulation","engines":' + $EngineJson + '}'
            Send-Bytes -Stream $stream -Code 200 -Reason 'OK' -Type 'application/json; charset=utf-8' -Body $Utf8NoBom.GetBytes($json) -HeadOnly $headOnly -CacheControl 'no-store' -Encoding '' -KeepAlive $keepAlive
            if (-not $keepAlive) { break } else { continue }
        }
        if ($requestPath -eq '/api/health') {
            Send-Bytes -Stream $stream -Code 200 -Reason 'OK' -Type 'application/json; charset=utf-8' -Body $Utf8NoBom.GetBytes('{"ok":true,"service":"AI Learning Lab Portal"}') -HeadOnly $headOnly -CacheControl 'no-store' -Encoding '' -KeepAlive $keepAlive
            if (-not $keepAlive) { break } else { continue }
        }

        $segments = @($requestPath.Trim('/').Split('/') | Where-Object { $_ -ne '' })
        $blockedHit = $false
        foreach ($segment in $segments) {
            if ($segment -eq '..' -or $segment.StartsWith('.') -or ($Blocked -contains $segment.ToLowerInvariant())) { $blockedHit = $true; break }
        }
        if ($blockedHit) {
            Send-Bytes -Stream $stream -Code 404 -Reason 'Not Found' -Type 'text/plain; charset=utf-8' -Body $Utf8NoBom.GetBytes('Not Found') -HeadOnly $headOnly -CacheControl 'no-store' -Encoding '' -KeepAlive $keepAlive
            if (-not $keepAlive) { break } else { continue }
        }

        $relative = $requestPath.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
        if ([string]::IsNullOrWhiteSpace($relative)) { $relative = 'index.html' }
        $fullPath = [System.IO.Path]::GetFullPath((Join-Path $Root $relative))
        $rootPrefix = $Root.TrimEnd([System.IO.Path]::DirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar
        $outside = -not $fullPath.StartsWith($rootPrefix, [System.StringComparison]::OrdinalIgnoreCase)
        if (-not $outside -and (Test-Path -LiteralPath $fullPath -PathType Container)) {
            $fullPath = Join-Path $fullPath 'index.html'
        }
        if ($outside -or -not (Test-Path -LiteralPath $fullPath -PathType Leaf)) {
            Send-Bytes -Stream $stream -Code 404 -Reason 'Not Found' -Type 'text/plain; charset=utf-8' -Body $Utf8NoBom.GetBytes('Not Found') -HeadOnly $headOnly -CacheControl 'no-store' -Encoding '' -KeepAlive $keepAlive
            if (-not $keepAlive) { break } else { continue }
        }

        $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
        $type = 'application/octet-stream'
        if ($Mime.ContainsKey($ext)) { $type = $Mime[$ext] }
        $payload = Get-Payload -Path $fullPath -Ext $ext -GzipOk $gzipOk
        # HTML must never be reused from a cache: a stale shell is the classic
        # "restarted the server but the browser still shows the old page" trap.
        if ($ext -eq '.html' -or $ext -eq '.htm') { $cache = 'no-store' } else { $cache = 'no-cache' }
        Send-Bytes -Stream $stream -Code 200 -Reason 'OK' -Type $type -Body $payload.Body -HeadOnly $headOnly -CacheControl $cache -Encoding $payload.Encoding -KeepAlive $keepAlive
        if (-not $keepAlive) { break }
    }
}
catch {
    # Client aborts (browser cancelled a request) are normal and must not surface.
}
finally {
    try { if ($null -ne $reader) { $reader.Dispose() } } catch { }
    try { if ($null -ne $stream) { $stream.Dispose() } } catch { }
    try { $Client.Close() } catch { }
}
'@

$listener = $null
$selectedPort = $null
$busyPorts = @()
for ($candidatePort = $StartPort; $candidatePort -le $EndPort; $candidatePort++) {
    $candidate = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $candidatePort)
    try {
        $candidate.Start(256)
        $listener = $candidate
        $selectedPort = $candidatePort
        break
    }
    catch {
        $busyPorts += $candidatePort
        try { $candidate.Stop() } catch { }
    }
}

if ($null -eq $listener) {
    throw "No available local port in range $StartPort-$EndPort. Close another local server and retry."
}

$EngineJson = (@(Get-EngineStatus) | ConvertTo-Json -Depth 8 -Compress)
# Shared gzip cache across all worker runspaces (same process, passed by reference).
$GzCache = [hashtable]::Synchronized(@{})
$pool = $null
$jobs = New-Object System.Collections.ArrayList

$url = "http://127.0.0.1:$selectedPort/"
try {
    $pool = [runspacefactory]::CreateRunspacePool(8, 32)
    $pool.Open()

    if (Test-Path -LiteralPath $StopFile) { Remove-Item -LiteralPath $StopFile -Force -ErrorAction SilentlyContinue }
    [System.IO.File]::WriteAllText($PidFile, [string]$PID, $Utf8NoBom)
    [System.IO.File]::WriteAllText($UrlFile, $url, $Utf8NoBom)
    Write-PortalLog 'AI Learning Lab Portal started.'
    Write-PortalLog "Website: $url"
    Write-PortalLog 'Mode: local only; all learning experiments use teaching simulation.'
    Write-PortalLog 'Stop: press Ctrl+C or run scripts\\stop_windows.ps1.'
    Write-PortalLog 'Server: concurrent connections, keep-alive, gzip for text assets.'
    if ($selectedPort -ne $StartPort) {
        # The usual cause: an older copy of this folder is still running and owns the
        # preferred port. Its files are stale, so a bookmark on that port keeps
        # showing the old site. Say so instead of silently moving to another port.
        Write-PortalLog ("Warning: preferred port {0} is already in use ({1}); served on {2} instead." -f $StartPort, ($busyPorts -join ', '), $selectedPort)
        Write-PortalLog ("Warning: that port is probably a leftover portal from another folder. Run scripts\free_port.bat {0} to inspect and stop it." -f $StartPort)
        Write-Host ''
        Write-Host ("  [warning] Port {0} was busy ({1}); now serving on {2}." -f $StartPort, ($busyPorts -join ', '), $selectedPort)
        Write-Host '  [warning] A portal started from another folder is probably still running there.'
        Write-Host ("  [warning] Its files are the OLD version - that is why a bookmark on {0} looks stale." -f $StartPort)
        Write-Host ("  [warning] Run scripts\free_port.bat {0} to see which folder owns it, then restart." -f $StartPort)
    }
    Write-Host ''
    Write-Host '============================================================'
    Write-Host '  AI LEARNING LAB - Offline Teaching Portal'
    Write-Host "  Website: $url"
    Write-Host '  Mode:    local only / teaching simulation'
    Write-Host '  Server:  concurrent + keep-alive + gzip'
    Write-Host '  Stop:    Ctrl+C or scripts\stop_windows.ps1'
    Write-Host '============================================================'

    if (-not $NoBrowser) {
        try { Start-Process -FilePath $url | Out-Null }
        catch { Write-PortalLog "Browser could not be opened automatically. Open manually: $url" }
    }

    while ($true) {
        if (Test-Path -LiteralPath $StopFile) {
            Write-PortalLog 'Stop signal received.'
            break
        }
        if (-not $listener.Pending()) {
            Start-Sleep -Milliseconds 15
            continue
        }

        $client = $null
        try {
            $client = $listener.AcceptTcpClient()
            $client.NoDelay = $true
            $ps = [powershell]::Create()
            $ps.RunspacePool = $pool
            [void]$ps.AddScript($WorkerSource).AddArgument($client).AddArgument($selectedPort).AddArgument($Root).AddArgument($GzCache).AddArgument($EngineJson).AddArgument($Utf8NoBom)
            $handle = $ps.BeginInvoke()
            [void]$jobs.Add([pscustomobject]@{ Shell = $ps; Handle = $handle })
        }
        catch [System.Net.Sockets.SocketException] {
            if ($null -ne $listener) { Write-PortalLog "Socket error: $($_.Exception.Message)" }
            if ($null -ne $client) { try { $client.Close() } catch { } }
        }
        catch {
            Write-PortalLog "Dispatch error: $($_.Exception.Message)"
            if ($null -ne $client) { try { $client.Close() } catch { } }
        }

        # Reap finished workers so the list (and memory) stays bounded.
        if ($jobs.Count -ge 16) {
            for ($i = $jobs.Count - 1; $i -ge 0; $i--) {
                if ($jobs[$i].Handle.IsCompleted) {
                    try { [void]$jobs[$i].Shell.EndInvoke($jobs[$i].Handle) } catch { }
                    try { $jobs[$i].Shell.Dispose() } catch { }
                    $jobs.RemoveAt($i)
                }
            }
        }
    }
}
finally {
    if ($null -ne $listener) { $listener.Stop() }
    if ($null -ne $pool) {
        # Give in-flight responses a moment to finish before the pool is torn down.
        Start-Sleep -Milliseconds 300
        try { $pool.Close() } catch { }
        try { $pool.Dispose() } catch { }
    }
    foreach ($job in $jobs) {
        try { $job.Shell.Stop() } catch { }
        try { $job.Shell.Dispose() } catch { }
    }
    if (Test-Path -LiteralPath $PidFile) { Remove-Item -LiteralPath $PidFile -Force -ErrorAction SilentlyContinue }
    if (Test-Path -LiteralPath $UrlFile) { Remove-Item -LiteralPath $UrlFile -Force -ErrorAction SilentlyContinue }
    if (Test-Path -LiteralPath $StopFile) { Remove-Item -LiteralPath $StopFile -Force -ErrorAction SilentlyContinue }
    Write-PortalLog 'AI Learning Lab Portal stopped.'
}
