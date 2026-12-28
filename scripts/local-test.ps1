# Builds the app and runs acceptance checks against the separate Test cluster.
# Dev data (127.0.0.1:54329) and the Dev server (port 3000) are never used.
param(
    [ValidateSet('TestAuth', 'TestCategories', 'TestProducts', 'TestMovements', 'TestLists', 'TestDashboard', 'TestAnalysis', 'TestReports', 'TestUsability', 'TestBusiness', 'TestSecurity', 'TestIntegration')]
    [string[]]$Suite = @('TestAuth', 'TestCategories', 'TestProducts', 'TestMovements', 'TestLists', 'TestDashboard', 'TestAnalysis', 'TestReports', 'TestUsability', 'TestBusiness', 'TestSecurity', 'TestIntegration'),
    [switch]$SkipBuild
)
$ErrorActionPreference = 'Stop'
$stockmindRepo = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
. (Join-Path $PSScriptRoot 'use-node.ps1')
$stockmindSavedEnvironment = $env:STOCKMIND_LOCAL_ENV
$stockmindServer = $null
Push-Location $stockmindRepo
try {
    if (Get-NetTCPConnection -State Listen -LocalPort 3100 -ErrorAction SilentlyContinue) {
        throw 'Port 3100 is in use; the checks must own their server.'
    }
    if (-not $SkipBuild) {
        & npm run build
        if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
    }
    & (Join-Path $PSScriptRoot 'local-auth.ps1') -Action Setup -Environment Test
    $stockmindLogs = Join-Path $stockmindRepo 'test-results\server'
    New-Item -ItemType Directory -Path $stockmindLogs -Force | Out-Null
    $env:STOCKMIND_LOCAL_ENV = 'test'
    $stockmindServer = Start-Process -FilePath (Get-Command node).Source -PassThru -WindowStyle Hidden `
        -ArgumentList 'node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', '3100' `
        -RedirectStandardOutput (Join-Path $stockmindLogs 'out.log') -RedirectStandardError (Join-Path $stockmindLogs 'err.log')
    $stockmindDeadline = (Get-Date).AddSeconds(30)
    while (-not (Get-NetTCPConnection -State Listen -LocalPort 3100 -ErrorAction SilentlyContinue)) {
        if ($stockmindServer.HasExited -or (Get-Date) -gt $stockmindDeadline) { throw 'Test server did not start; see test-results/server.' }
        Start-Sleep -Milliseconds 250
    }
    # Suites share one database and require it empty, so they run in sequence.
    # The integration suite replaces this server by its own, so it comes last.
    $env:STOCKMIND_TEST_SERVER_PID = $stockmindServer.Id
    foreach ($stockmindSuite in @($Suite -ne 'TestIntegration') + @($Suite -eq 'TestIntegration')) {
        & (Join-Path $PSScriptRoot 'local-auth.ps1') -Action $stockmindSuite -Environment Test
    }
} finally {
    if ($stockmindServer -and -not $stockmindServer.HasExited) {
        & taskkill.exe /PID $stockmindServer.Id /T /F | Out-Null
    }
    $env:STOCKMIND_LOCAL_ENV = $stockmindSavedEnvironment
    $env:STOCKMIND_TEST_SERVER_PID = $null
    & (Join-Path $PSScriptRoot 'local-db.ps1') -Action Stop -Environment Test
    Pop-Location
}
