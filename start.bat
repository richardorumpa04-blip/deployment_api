@echo off
REM Wrapper to run the PowerShell start script (bypasses ExecutionPolicy)
cd /d %~dp0
powershell -ExecutionPolicy Bypass -File "%~dp0start.ps1" %*
