param (
    [string]$Task = "assembleDebug"
)

$ErrorActionPreference = "Stop"

$env:JAVA_HOME = "C:\Users\SIAM\.jdks\jbr-21.0.11"
$env:Path = "C:\Users\SIAM\.jdks\jbr-21.0.11\bin;$env:Path"
$env:ANDROID_HOME = "C:\Users\SIAM\AppData\Local\Android\Sdk"
$env:ANDROID_SDK_ROOT = "C:\Users\SIAM\AppData\Local\Android\Sdk"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host " ScholasticBase Native Android Build Tool " -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

Write-Host "`n>>> [1/3] Building React Frontend with Vite..." -ForegroundColor Yellow
npm run build

Write-Host "`n>>> [2/3] Syncing Capacitor Assets & Config..." -ForegroundColor Yellow
npx cap sync android

Write-Host "`n>>> [3/3] Running Gradle: $Task..." -ForegroundColor Yellow
Set-Location "$PSScriptRoot\android"
.\gradlew.bat $Task

Set-Location $PSScriptRoot
Write-Host "`n>>> Build Completed Successfully!" -ForegroundColor Green
