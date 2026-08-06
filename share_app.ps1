$ErrorActionPreference = "Stop"

$projectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectDir

$pythonExe = Join-Path $projectDir "..\.venv\Scripts\python.exe"
if (-not (Test-Path $pythonExe)) {
    throw "Python environment not found at $pythonExe"
}

$cloudflaredCommand = Get-Command cloudflared -ErrorAction SilentlyContinue
$cloudflaredExe = if ($cloudflaredCommand) {
    $cloudflaredCommand.Source
} else {
    "C:\Program Files (x86)\cloudflared\cloudflared.exe"
}
if (-not (Test-Path $cloudflaredExe)) {
    throw "cloudflared is not installed. Install Cloudflare.cloudflared with winget first."
}

$port = 8765
$existingListener = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
if ($existingListener) {
    throw "Port $port is already in use. Close the existing Keychain Studio window and try again."
}

Write-Host "Keychain Studio - temporary public sharing" -ForegroundColor Cyan
Write-Host "The password is used only for this session and is not saved."
$securePassword = Read-Host "Choose the password your friends will use" -AsSecureString
$password = [System.Net.NetworkCredential]::new("", $securePassword).Password
if ([string]::IsNullOrWhiteSpace($password)) {
    throw "A non-empty password is required."
}

$env:KEYCHAIN_ACCESS_USERNAME = "studio"
$env:KEYCHAIN_ACCESS_PASSWORD = $password
$env:KEYCHAIN_DATA_DIR = Join-Path $projectDir "data"

$logDir = Join-Path $env:TEMP "keychain-studio-$PID"
New-Item -ItemType Directory -Path $logDir | Out-Null
$appOut = Join-Path $logDir "app-out.log"
$appErr = Join-Path $logDir "app-error.log"
$tunnelOut = Join-Path $logDir "tunnel-out.log"
$tunnelErr = Join-Path $logDir "tunnel-error.log"

$appProcess = $null
$tunnelProcess = $null
try {
    $appProcess = Start-Process -FilePath $pythonExe `
        -ArgumentList @("-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "$port") `
        -WorkingDirectory $projectDir -RedirectStandardOutput $appOut -RedirectStandardError $appErr -PassThru

    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        if ($appProcess.HasExited) {
            throw "Keychain Studio stopped during startup. See $appErr"
        }
        if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
            $ready = $true
            break
        }
        Start-Sleep -Milliseconds 500
    }
    if (-not $ready) {
        throw "Keychain Studio did not start within 15 seconds. See $appErr"
    }

    $tunnelProcess = Start-Process -FilePath $cloudflaredExe `
        -ArgumentList @("tunnel", "--url", "http://127.0.0.1:$port", "--no-autoupdate") `
        -WorkingDirectory $projectDir -RedirectStandardOutput $tunnelOut -RedirectStandardError $tunnelErr -PassThru

    $publicUrl = $null
    for ($attempt = 0; $attempt -lt 60; $attempt++) {
        if ($tunnelProcess.HasExited) {
            throw "Cloudflare Tunnel stopped during startup. See $tunnelErr"
        }
        $logText = (Get-Content $tunnelOut, $tunnelErr -Raw -ErrorAction SilentlyContinue) -join "`n"
        $match = [regex]::Match($logText, "https://[a-z0-9-]+\.trycloudflare\.com")
        if ($match.Success) {
            $publicUrl = $match.Value
            break
        }
        Start-Sleep -Milliseconds 500
    }
    if (-not $publicUrl) {
        throw "Cloudflare did not provide a public URL within 30 seconds. See $tunnelErr"
    }

    Clear-Host
    Write-Host "Keychain Studio is online" -ForegroundColor Green
    Write-Host ""
    Write-Host "Public address: $publicUrl" -ForegroundColor Cyan
    Write-Host "Username:       studio"
    Write-Host "Password:       the password you just chose"
    Write-Host ""
    Write-Host "Keep this window and computer running while the app is being used."
    Write-Host "Press Ctrl+C to stop sharing. The address will then stop working."

    while (-not $appProcess.HasExited -and -not $tunnelProcess.HasExited) {
        Start-Sleep -Seconds 1
    }
    throw "The app or tunnel stopped unexpectedly. Logs are in $logDir"
}
finally {
    if ($tunnelProcess -and -not $tunnelProcess.HasExited) {
        Stop-Process -Id $tunnelProcess.Id -Force -ErrorAction SilentlyContinue
    }
    if ($appProcess -and -not $appProcess.HasExited) {
        Stop-Process -Id $appProcess.Id -Force -ErrorAction SilentlyContinue
    }
    $env:KEYCHAIN_ACCESS_PASSWORD = $null
    $password = $null
}
