param(
    [string]$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
)

Set-Location $ProjectDir

$pidFile = Join-Path $ProjectDir ".crud-app.pid"

if (-not (Test-Path $pidFile)) {
    Write-Output "No PID file found. Server may not have been started via this script."
    exit 0
}

try {
    $pid = Get-Content $pidFile -ErrorAction Stop
} catch {
    Write-Output "Could not read PID file. Removing it.";
    Remove-Item $pidFile -ErrorAction SilentlyContinue
    exit 0
}

if (Get-Process -Id $pid -ErrorAction SilentlyContinue) {
    Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
    Write-Output "Stopped server (PID $pid)."
} else {
    Write-Output "No process with PID $pid running. Removing stale pid file."
}

Remove-Item $pidFile -ErrorAction SilentlyContinue
