# Windows native startup (v2.3.3)

## What was wrong

The v2.3.2 launcher called Python to host the portal. On the reported machine, `python.exe` failed during process initialization with Windows error `0xc0000142`. The `.bat` file also started with a UTF-8 BOM, which CMD displayed as extra characters before `@echo off`.

## New behavior

`start_windows.bat` is now plain ASCII with CRLF and no BOM. It invokes the Windows inbox `powershell.exe`, which runs `scripts/start_portal.ps1`. The PowerShell script uses .NET `TcpListener` directly; it does not invoke Python, Node, npm, `cmd.exe`, or third-party libraries to serve the offline portal.

The listener binds only to `127.0.0.1`, tries ports 8765–8790, serves the existing static assets, and implements `/api/status` and `/api/health`. It blocks access to `.git`, `scripts`, `logs`, `engines`, `node_modules`, `.venv`, and other hidden/private paths.

## Start and stop

- Start: double-click `start_windows.bat`.
- Stop: double-click `stop_windows.bat`, or press `Ctrl+C` in the server console.
- Logs: `logs/portal.log`.
- URL: `http://127.0.0.1:<selected-port>/`.

## Requirements

Windows 10/11 with Windows PowerShell 5.1 (built in). No Python, Node.js, model weights, API key, GPU, administrator rights, or network access is required to launch the offline teaching portal.

## Validation boundary

The batch-file encoding and source-level checks were performed in the build environment. This environment does not provide Windows PowerShell, so the PowerShell server still requires a real Windows 10/11 smoke test. The expected startup banner includes the selected website URL.
