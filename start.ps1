param(
    [string]$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
)

Set-Location $ProjectDir

$pidFile = Join-Path $ProjectDir ".crud-app.pid"
$port = 3000

function Test-PortOpen {
    param($port)
    try {
        $conn = Test-NetConnection -ComputerName '127.0.0.1' -Port $port -WarningAction SilentlyContinue
        return $conn.TcpTestSucceeded
    } catch {
        return $false
    }
}

if (-not (Test-Path (Join-Path $ProjectDir 'node_modules'))) {
    Write-Output "node_modules not found. Running npm install..."
    npm install
}

if (Test-Path $pidFile) {
    try {
        $oldPid = Get-Content $pidFile -ErrorAction Stop
        if (Get-Process -Id $oldPid -ErrorAction SilentlyContinue) {
            Write-Output "Server already running (PID $oldPid). To restart, run .\stop.ps1 then run this script again."
            exit 0
        } else {
            Remove-Item $pidFile -ErrorAction SilentlyContinue
        }
    } catch {
        Remove-Item $pidFile -ErrorAction SilentlyContinue
    }
}

Write-Output "Starting server in background (npm start)..."
# Start npm start in a new process and capture PID
$proc = Start-Process -FilePath "npm" -ArgumentList "start" -WorkingDirectory $ProjectDir -PassThru
$procId = $proc.Id
Set-Content -Path $pidFile -Value $procId
Write-Output "Started server (PID $procId). Use .\stop.ps1 to stop it."
