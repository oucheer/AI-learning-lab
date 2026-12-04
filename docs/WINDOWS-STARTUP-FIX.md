# Windows startup fix (v2.2.3)

## Symptom

`start_windows.bat` printed `[started] AI Learning Lab Portal`, then Windows showed
`cmd.exe - Application Error (0xc0000142)`.

## Root cause

The supervisor used `subprocess.Popen(..., shell=True)` for every child process on
Windows. That unnecessarily routed the Python portal process through a second
`cmd.exe`. On some Windows configurations this child command processor fails
while initializing its DLLs (`0xc0000142`). The supervisor could print that a
process was spawned even though the website's HTTP listener never became ready.

## Fix

- Launch Python (`sys.executable`), `uv.exe`, and other executable files directly
  with `shell=False`.
- Use `shell=True` only for Windows `npm.cmd` / `pnpm.cmd` package-manager shims.
- Open the browser with `os.startfile()` on Windows rather than a `webbrowser`
  fallback that may spawn another `cmd.exe`.
- Verify the actual portal HTTP port before printing `[ready]`.
- If the HTTP listener does not become ready, terminate the failed process and
  print the portal error log instead of leaving a misleading running state.

## Update

Replace the old project folder with this v2.2.3 package, then double-click
`start_windows.bat`. If the old portal process is still running, stop it first
with `scripts\stop_windows.ps1` or close its old console window.

Run the regression checks (Python 3.10+):

```powershell
py -3 scripts\test_supervisor.py
py -3 scripts\doctor.py
```

The tests validate Windows command construction, not every possible Windows
runtime configuration. If the error persists, send `logs\portal.err.log` and
`logs\supervisor-state.json` (remove any personal paths if desired).
