@echo off
REM Wrapper to run the PowerShell stop script
cd /d %~dp0
powershell -ExecutionPolicy Bypass -File "%~dp0stop.ps1" %*
