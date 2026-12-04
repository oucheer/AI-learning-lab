[CmdletBinding()]
param(
    [switch]$IncludeAgent,
    [switch]$SkipInstall
)

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$EngineRoot = Join-Path $Root 'engines'
New-Item -ItemType Directory -Force -Path $EngineRoot | Out-Null

function Require-Command {
    param(
        [Parameter(Mandatory = $true)][string]$Name,
        [Parameter(Mandatory = $true)][string]$Hint
    )

    if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
        throw ('Required command not found: {0}. {1}' -f $Name, $Hint)
    }
}

function Clone-Repo {
    param(
        [Parameter(Mandatory = $true)][string]$Name,
        [Parameter(Mandatory = $true)][string]$Url
    )

    $Path = Join-Path $EngineRoot $Name
    if (Test-Path (Join-Path $Path '.git')) {
        Write-Host ('SKIP: {0} already exists at {1}' -f $Name, $Path) -ForegroundColor Yellow
        return $Path
    }

    if (Test-Path $Path) {
        throw ('Directory exists but is not a Git repository: {0}. Inspect it before retrying; it will not be overwritten.' -f $Path)
    }

    Write-Host ('CLONE: {0}' -f $Name) -ForegroundColor Cyan
    & git clone --depth 1 $Url $Path
    if ($LASTEXITCODE -ne 0) {
        throw ('Git clone failed for {0}. Check GitHub connectivity and permissions.' -f $Name)
    }

    return $Path
}

function Run-Install {
    param(
        [Parameter(Mandatory = $true)][string]$Path,
        [Parameter(Mandatory = $true)][string]$Exe,
        [Parameter(Mandatory = $true)][string[]]$CommandArgs
    )

    Write-Host ('INSTALL: {0}' -f $Path) -ForegroundColor Cyan
    Push-Location $Path
    try {
        & $Exe @CommandArgs
        if ($LASTEXITCODE -ne 0) {
            throw ('Dependency installation failed in {0}' -f $Path)
        }
    }
    finally {
        Pop-Location
    }
}

Require-Command -Name 'git' -Hint 'Install Git for Windows and make sure git.exe is on PATH.'
Require-Command -Name 'node' -Hint 'Install Node.js LTS (22.12+ or 24.x recommended).'
Require-Command -Name 'npm' -Hint 'Install Node.js and make sure npm is on PATH.'

$NodeRaw = (& node -p 'process.versions.node').Trim()
$NodeVersion = [version]$NodeRaw
$NodeSupported = (($NodeVersion.Major -eq 22 -and $NodeVersion.Minor -ge 12) -or ($NodeVersion.Major -eq 24) -or ($NodeVersion.Major -eq 26))
if (-not $NodeSupported) {
    throw ('Unsupported Node.js version: {0}. Use Node 22.12+, 24.x, or 26.x (24.x LTS recommended).' -f $NodeVersion)
}

$NpmRaw = (& npm -v).Trim()
$NpmVersion = [version]$NpmRaw
if ($NpmVersion.Major -lt 10) {
    throw ('Unsupported npm version: {0}. npm 10 or newer is required.' -f $NpmVersion)
}

$Transformer = Clone-Repo -Name 'transformer-explainer' -Url 'https://github.com/poloclub/transformer-explainer.git'
$Rag = Clone-Repo -Name 'rag-play' -Url 'https://github.com/Kain-90/RAG-Play.git'
$Inference = Clone-Repo -Name 'llm-inference-explained' -Url 'https://github.com/BrendanJamesLynskey/llm-inference-explained.git'

if (-not $SkipInstall) {
    Run-Install -Path $Transformer -Exe 'npm' -CommandArgs @('ci', '--no-audit', '--no-fund')
    Run-Install -Path $Rag -Exe 'npm' -CommandArgs @('install', '--no-audit', '--no-fund')

    if (-not (Get-Command 'pnpm' -ErrorAction SilentlyContinue)) {
        if (Get-Command 'corepack' -ErrorAction SilentlyContinue) {
            & corepack enable
            if ($LASTEXITCODE -ne 0) {
                throw 'corepack enable failed. Install pnpm 9+ manually and retry.'
            }
            & corepack prepare pnpm@9.12.0 --activate
            if ($LASTEXITCODE -ne 0) {
                throw 'corepack could not activate pnpm 9.12.0. Install pnpm 9+ manually and retry.'
            }
        }
    }

    Require-Command -Name 'pnpm' -Hint 'Install pnpm 9+ (for example: corepack enable; corepack prepare pnpm@9.12.0 --activate).'
    $PnpmRaw = (& pnpm --version).Trim()
    $PnpmVersion = [version]$PnpmRaw
    if ($PnpmVersion.Major -lt 9) {
        throw ('Unsupported pnpm version: {0}. pnpm 9 or newer is required.' -f $PnpmVersion)
    }
    Run-Install -Path $Inference -Exe 'pnpm' -CommandArgs @('install', '--frozen-lockfile')
}

if ($IncludeAgent) {
    Require-Command -Name 'uv' -Hint 'Install uv and Python 3.11+. Agent Loop Visualizer also downloads large ML dependencies.'
    $Agent = Clone-Repo -Name 'agent-loop-visualizer' -Url 'https://github.com/Agentic-System-Lab/agent-loop-visualizer.git'

    Push-Location $Agent
    try {
        Write-Host 'INSTALL: Agent Loop Visualizer Python dependencies (PyTorch may require a large download).' -ForegroundColor Yellow
        & uv sync --locked --no-dev
        if ($LASTEXITCODE -ne 0) {
            throw 'Agent Loop Visualizer dependency installation failed.'
        }
        Set-Content -Path (Join-Path $Agent '.ailab-ready') -Value 'uv sync --locked --no-dev completed' -Encoding UTF8
    }
    finally {
        Pop-Location
    }
}
else {
    Write-Host 'INFO: Agent Loop Visualizer was not installed. Run this script with -IncludeAgent when needed.' -ForegroundColor Yellow
}

Write-Host ''
Write-Host 'Bootstrap completed. Next run start_windows.bat.' -ForegroundColor Green
Write-Host 'RAG-Play is loopback-only until its upstream Next.js dependency is upgraded and retested.' -ForegroundColor Yellow
Write-Host 'The first Transformer demo launch may download GPT-2 / ONNX model files.' -ForegroundColor Yellow
