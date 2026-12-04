@echo off
rem Free the port held by a leftover AI Learning Lab portal process.
rem   free_port.bat            -> inspect and release 8765
rem   free_port.bat 8766       -> inspect and release 8766
rem   free_port.bat -List      -> inspect only, never kill
setlocal
cd /d "%~dp0"
where powershell.exe >nul 2>nul
if errorlevel 1 (
  echo Windows PowerShell is required but was not found.
  pause
  exit /b 1
)
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0free_port.ps1" %*
set "RC=%ERRORLEVEL%"
echo.
if not "%RC%"=="0" (
  echo Port cleanup did not complete. Read the messages above.
)
pause
endlocal & exit /b %RC%
