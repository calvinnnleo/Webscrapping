# run_app.ps1 - One-Click Startup for SPIL Webscrapping
# Usage: powershell -ExecutionPolicy Bypass -File .\run_app.ps1

$PROJECT_ROOT = Get-Location
$BACKEND_DIR = "$PROJECT_ROOT\backend"
$FRONTEND_DIR = "$PROJECT_ROOT\Frontend\artikel"

Write-Host "===============================================" -ForegroundColor Cyan
Write-Host "   SPIL Webscrapping - Robust Startup System   " -ForegroundColor Cyan
Write-Host "===============================================" -ForegroundColor Cyan

# 1. Kill any existing processes on target ports
Write-Host "[1/4] Cleaning up existing processes..." -ForegroundColor Yellow
$ports = @(8000, 5173)
foreach ($port in $ports) {
    $processes = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
    if ($processes) {
        foreach ($proc in $processes) {
            $procId = $proc.OwningProcess
            if ($procId -gt 0) {
                Write-Host "      Killing process $procId on port $port..."
                Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
            }
        }
    }
}
# Also kill by name just in case
Stop-Process -Name uvicorn -Force -ErrorAction SilentlyContinue
Stop-Process -Name node -Force -ErrorAction SilentlyContinue

# 2. Start Backend
Write-Host "[2/4] Starting Backend (Port 8000)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$BACKEND_DIR'; uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload" -WindowStyle Normal

# 3. Start Frontend
Write-Host "[3/4] Starting Frontend (Port 5173)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$FRONTEND_DIR'; npm run dev" -WindowStyle Normal

# 4. Wait and Open Browser
Write-Host "[4/4] Finalizing..." -ForegroundColor Yellow
Write-Host "Waiting 5 seconds for services to initialize..."
Start-Sleep -Seconds 5

Write-Host "Checking connectivity..." -ForegroundColor Gray
$backendReady = Test-NetConnection -ComputerName 127.0.0.1 -Port 8000 -InformationLevel Quiet
$frontendReady = Test-NetConnection -ComputerName 127.0.0.1 -Port 5173 -InformationLevel Quiet

if ($frontendReady) {
    Write-Host "SUCCESS: Frontend is up at http://localhost:5173" -ForegroundColor Green
    Start-Process "http://localhost:5173/analytics"
} else {
    Write-Host "WARNING: Frontend is taking longer than expected. Please check the new terminal windows." -ForegroundColor Magenta
}

Write-Host "`nSystem is now managed. Keep the other two PowerShell windows open!" -ForegroundColor Cyan
Write-Host "Press any key to close this manager window..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
