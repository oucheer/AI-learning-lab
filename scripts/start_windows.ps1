[CmdletBinding()]
param([switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$Server = Join-Path $PSScriptRoot 'start_portal.ps1'
if ($NoBrowser) { & $Server -NoBrowser }
else { & $Server }
