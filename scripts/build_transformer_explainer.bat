@echo off
setlocal EnableExtensions
chcp 65001 >nul
set "ROOT=%~dp0.."
set "VENDOR=%ROOT%\vendor\transformer-explainer"
set "OUT=%ROOT%\transformer-explainer"
set "LOG_DIR=%ROOT%\logs"
set "LOG=%LOG_DIR%\transformer-build.log"
if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"
> "%LOG%" echo AI Learning Lab - Transformer Explainer build log
>> "%LOG%" echo Started: %date% %time%
>> "%LOG%" echo Project: %ROOT%

where node >nul 2>nul
if errorlevel 1 (
  echo [error] Node.js is required. Install Node.js 20.19+, 22.12+, or 24+.
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo [error] npm 10 or newer is required.
  pause
  exit /b 1
)

for /f "tokens=1,2 delims=." %%a in ('node -p "process.versions.node"') do (
  set "NODE_MAJOR=%%a"
  set "NODE_MINOR=%%b"
)
for /f "tokens=1 delims=." %%v in ('npm -v') do set "NPM_MAJOR=%%v"
set "NODE_OK=0"
if %NODE_MAJOR% GEQ 24 set "NODE_OK=1"
if %NODE_MAJOR% EQU 22 if %NODE_MINOR% GEQ 12 set "NODE_OK=1"
if %NODE_MAJOR% EQU 20 if %NODE_MINOR% GEQ 19 set "NODE_OK=1"
if "%NODE_OK%"=="0" (
  echo [error] Node.js 20.19+, 22.12+, or 24+ is required. Current: %NODE_MAJOR%.%NODE_MINOR%
  pause
  exit /b 1
)
if %NPM_MAJOR% LSS 10 (
  echo [error] npm 10 or newer is required. Current major: %NPM_MAJOR%
  pause
  exit /b 1
)
if not exist "%VENDOR%\package.json" (
  echo [error] Original Transformer Explainer source folder was not found:
  echo         %VENDOR%
  pause
  exit /b 1
)

pushd "%VENDOR%"
if errorlevel 1 (
  >> "%LOG%" echo [error] Failed to enter vendor source directory.
  echo [error] Failed to enter vendor source directory.
  pause
  exit /b 1
)
>> "%LOG%" echo Node: %NODE_MAJOR%.%NODE_MINOR%
>> "%LOG%" echo npm major: %NPM_MAJOR%
if exist ".\node_modules\.bin\vite.cmd" if exist ".\node_modules\.bin\svelte-kit.cmd" goto :dependencies_ready

echo [lock] Refreshing package-lock.json for compatible Vite 6.4.6...
>> "%LOG%" echo [lock] Refreshing package-lock.json for compatible Vite 6.4.6...
call npm install --package-lock-only --ignore-scripts --no-audit --no-fund >> "%LOG%" 2>&1
if errorlevel 1 goto :failed

echo [install] Installing dependencies...
>> "%LOG%" echo [install] Installing dependencies...
call npm ci --no-audit --no-fund >> "%LOG%" 2>&1
if errorlevel 1 goto :failed
goto :after_dependencies

:dependencies_ready
echo [install] Existing Vite and SvelteKit dependencies found; skipping npm ci.
>> "%LOG%" echo [install] Existing Vite and SvelteKit dependencies found; skipping npm ci.

:after_dependencies

rem SvelteKit must generate .svelte-kit/tsconfig.json before Vite can build.
echo [sync] Generating SvelteKit files...
>> "%LOG%" echo [sync] Generating SvelteKit files...
if not exist ".\node_modules\.bin\svelte-kit.cmd" (
  >> "%LOG%" echo [error] svelte-kit.cmd was not installed by npm ci.
  set "ERR=3"
  goto :failed
)
call ".\node_modules\.bin\svelte-kit.cmd" sync >> "%LOG%" 2>&1
if errorlevel 1 goto :failed
if not exist ".\.svelte-kit\tsconfig.json" (
  >> "%LOG%" echo [error] SvelteKit sync completed but .svelte-kit\tsconfig.json is missing.
  set "ERR=4"
  goto :failed
)

rem Legacy svelte-check diagnostics are available separately and do not gate bundle compilation.
echo [build] Building the original Transformer Explainer source...
>> "%LOG%" echo [build] Building the original Transformer Explainer source...
call npm run build:offline >> "%LOG%" 2>&1
if errorlevel 1 goto :failed

if not exist "%VENDOR%\build\index.html" (
  echo [error] Build command completed but build\index.html was not generated.
  set "ERR=2"
  goto :failed
)
if not exist "%OUT%" mkdir "%OUT%"
echo [copy] Copying generated build output...
>> "%LOG%" echo [copy] Copying generated build output...
robocopy "%VENDOR%\build" "%OUT%" /E /R:2 /W:1 /NFL /NDL /NP >> "%LOG%" 2>&1
if errorlevel 8 goto :failed
popd
>> "%LOG%" echo Build completed: %date% %time%
echo [ready] Original Transformer Explainer is available at http://127.0.0.1:8765/transformer-explainer/
echo [log] Full build log: "%LOG%"
echo [note] The page uses bundled teaching examples; no GPT-2 model download or inference is performed.
echo [note] Build is one-time. The local training website runs without Node.js after this step.
pause
exit /b 0

:failed
if not defined ERR set "ERR=%ERRORLEVEL%"
popd
echo [error] Build failed with exit code %ERR%.
echo [log] Full build log saved to: "%LOG%"
echo.
echo [log] Last 60 log lines:
powershell -NoProfile -Command "Get-Content -LiteralPath '%LOG%' -Tail 60"
echo.
echo [hint] Keep this window open and upload logs\transformer-build.log if it fails again.
pause
exit /b %ERR%
