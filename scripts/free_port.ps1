#!/usr/bin/env pwsh
<#
    Free the TCP port used by the AI Learning Lab portal (default 8765).

    Why this exists: the portal server is a plain console process. If it is left
    running from an older copy of this folder, a newly started copy silently
    binds the next free port (8766, 8767, ...) while the browser bookmark on
    8765 keeps serving the OLD files. This script finds whatever owns the port,
    shows which folder that process was started from, and stops it.

    Usage:
      scripts\free_port.bat                # ask before killing 8765
      scripts\free_port.bat 8766           # ask before killing 8766
      scripts\free_port.bat -Force         # no prompt
      scripts\free_port.bat -List          # only show, never kill
#>
[CmdletBinding()]
param(
    [int]$Port = 8765,
    [switch]$Force,
    [switch]$List
)

$ErrorActionPreference = 'Stop'

function Get-PortOwner {
    param([int]$LocalPort)

    $owners = @()
    try {
        $conns = @(Get-NetTCPConnection -LocalPort $LocalPort -State Listen -ErrorAction Stop)
        foreach ($c in $conns) { $owners += [int]$c.OwningProcess }
    }
    catch {
        # Older Windows / no NetTCPIP module: parse netstat instead.
        foreach ($line in (netstat -ano -p TCP)) {
            if ($line -match "^\s*TCP\s+\S+:(\d+)\s+\S+\s+LISTENING\s+(\d+)\s*$" -and [int]$matches[1] -eq $LocalPort) {
                $owners += [int]$matches[2]
            }
        }
    }
    return ($owners | Sort-Object -Unique)
}

function Show-Owner {
    param([int]$ProcessId)

    $proc = Get-CimInstance Win32_Process -Filter "ProcessId = $ProcessId" -ErrorAction SilentlyContinue
    if ($null -eq $proc) {
        Write-Host ("  PID {0}  (already gone)" -f $ProcessId)
        return $null
    }
    $path = ''
    try { $path = (Get-Process -Id $ProcessId -ErrorAction Stop).Path } catch { $path = '(access denied)' }
    Write-Host ("  PID {0}  {1}" -f $ProcessId, $proc.Name)
    Write-Host ("     started : {0}" -f $proc.CreationDate)
    Write-Host ("     exe     : {0}" -f $path)
    Write-Host ("     cmdline : {0}" -f ($proc.CommandLine -replace '\s+', ' '))
    Write-Host ''
    return $proc
}

Write-Host ''
Write-Host ("AI Learning Lab - port {0} status" -f $Port)
Write-Host '------------------------------------------------------------'

$owners = @(Get-PortOwner -LocalPort $Port)
if ($owners.Count -eq 0) {
    Write-Host ("Port {0} is free. Nothing to stop." -f $Port)
    Write-Host ''
    exit 0
}

Write-Host ("Port {0} is held by:" -f $Port)
foreach ($ownerPid in $owners) { [void](Show-Owner -ProcessId $ownerPid) }

if ($List) {
    Write-Host 'List only (-List). No process was stopped.'
    Write-Host ''
    exit 0
}

$killable = @($owners | Where-Object { $_ -gt 4 })
if ($killable.Count -eq 0) {
    Write-Host 'Only system processes hold this port; refusing to touch them.'
    Write-Host 'Reboot the PC or change the portal port (start_portal.ps1 -StartPort).'
    exit 1
}

if (-not $Force) {
    $answer = Read-Host 'Stop the process(es) above and free the port? [y/N]'
    if ($answer -notmatch '^(?i)y(es)?$') {
        Write-Host 'Cancelled. Nothing was stopped.'
        exit 0
    }
}

foreach ($ownerPid in $killable) {
    try {
        Stop-Process -Id $ownerPid -Force -ErrorAction Stop
        Write-Host ("[stopped] PID {0}" -f $ownerPid)
    }
    catch {
        Write-Host ("[failed]  PID {0}: {1}" -f $ownerPid, $_.Exception.Message)
    }
}

# Give the socket a moment to be released, then confirm.
$released = $false
for ($i = 0; $i -lt 25; $i++) {
    Start-Sleep -Milliseconds 200
    if (@(Get-PortOwner -LocalPort $Port).Count -eq 0) { $released = $true; break }
}

Write-Host '------------------------------------------------------------'
if ($released) {
    Write-Host ("Port {0} is now free. Start the portal again with start_windows.bat." -f $Port)
    exit 0
}
Write-Host ("Port {0} is still held. Another process may have grabbed it." -f $Port)
exit 1
