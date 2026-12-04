[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$Root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$Logs = Join-Path $Root 'logs'
$PidFile = Join-Path $Logs 'portal.pid'
$UrlFile = Join-Path $Logs 'portal.url'
$StopFile = Join-Path $Logs 'portal.stop'

if (-not (Test-Path -LiteralPath $PidFile -PathType Leaf)) {
    Write-Host 'No AI Learning Lab portal PID file was found.'
    Write-Host 'If the server is running in a console, press Ctrl+C in that window.'
    exit 0
}

$targetPid = 0
try { $targetPid = [int]([System.IO.File]::ReadAllText($PidFile).Trim()) }
catch { Write-Host 'The portal PID file is invalid.'; exit 1 }

try {
    $processInfo = Get-CimInstance Win32_Process -Filter "ProcessId = $targetPid" -ErrorAction Stop
    if ($null -eq $processInfo -or $processInfo.Name -notmatch '^(powershell|pwsh)\.exe$' -or $processInfo.CommandLine -notlike '*start_portal.ps1*') {
        Write-Host 'The recorded PID does not match the AI Learning Lab portal process; refusing to signal it.'
        Remove-Item -LiteralPath $PidFile -Force -ErrorAction SilentlyContinue
        Remove-Item -LiteralPath $UrlFile -Force -ErrorAction SilentlyContinue
        exit 0
    }
}
catch {
    Write-Host "Could not verify the managed portal process: $($_.Exception.Message)"
    Write-Host 'For safety, no process was stopped. Press Ctrl+C in the portal server window.'
    exit 1
}

[System.IO.File]::WriteAllText($StopFile, 'stop', [System.Text.UTF8Encoding]::new($false))
Write-Host "[stop-requested] AI Learning Lab Portal (PID $targetPid)"
for ($i = 0; $i -lt 50; $i++) {
    if (-not (Get-Process -Id $targetPid -ErrorAction SilentlyContinue)) { break }
    Start-Sleep -Milliseconds 200
}
if (Get-Process -Id $targetPid -ErrorAction SilentlyContinue) {
    Write-Host 'The portal did not stop within 10 seconds. Press Ctrl+C in its server window.'
    exit 1
}
Remove-Item -LiteralPath $PidFile -Force -ErrorAction SilentlyContinue
Remove-Item -LiteralPath $UrlFile -Force -ErrorAction SilentlyContinue
Write-Host '[stopped] AI Learning Lab Portal'
