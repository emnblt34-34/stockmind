param(
    [ValidateSet('Setup', 'CreateAdmin', 'DemoLogin', 'RevokeSessions', 'Demo', 'TestAuth', 'TestCategories', 'TestProducts', 'TestMovements', 'TestLists', 'TestDashboard', 'TestAnalysis', 'TestReports', 'TestUsability', 'TestBusiness', 'TestSecurity', 'TestIntegration')]
    [string]$Action = 'Setup',
    [ValidateSet('Dev', 'Test')]
    [string]$Environment = 'Dev'
)
$ErrorActionPreference = 'Stop'
if ($Action -like 'Test*' -and $Environment -ne 'Test') { throw 'Acceptance checks run only with -Environment Test; use scripts/local-test.ps1.' }
$stockmindRepo = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
. (Join-Path $PSScriptRoot 'use-node.ps1')
& (Join-Path $PSScriptRoot 'local-db.ps1') -Action Start -Environment $Environment
$stockmindSuffix = if ($Environment -eq 'Test') { '-test' } else { '' }
$stockmindAuthFolder = if ($Environment -eq 'Test') { 'auth-test' } else { 'auth-local' }
$stockmindAuthRoot = Join-Path $env:LOCALAPPDATA "StockMind\$stockmindAuthFolder"
New-Item -ItemType Directory -Path $stockmindAuthRoot -Force | Out-Null
$stockmindIdentity = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
& icacls.exe $stockmindAuthRoot /inheritance:r /grant:r "${stockmindIdentity}:(OI)(CI)F" | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Cannot restrict local auth directory permissions.' }
$stockmindCredential = Import-Clixml -LiteralPath (Join-Path $env:LOCALAPPDATA "StockMind\postgresql-17.12$stockmindSuffix\admin.clixml")
$stockmindSavedAdmin = $env:STOCKMIND_DB_ADMIN_PASSWORD
$stockmindSavedEnvironment = $env:STOCKMIND_LOCAL_ENV
try {
    $env:STOCKMIND_LOCAL_ENV = $Environment.ToLowerInvariant()
    $env:STOCKMIND_DB_ADMIN_PASSWORD = $stockmindCredential.GetNetworkCredential().Password
    if ($Action -eq 'CreateAdmin') {
        # Ask again here: the provider would only answer with a generic refusal.
        while ($true) {
            $stockmindEmail = ([string](Read-Host 'Yerel yonetici e-posta adresi')).Trim()
            if ($stockmindEmail -match '^[^\s@]+@[^\s@]+\.[^\s@]+$') { break }
            Write-Host 'E-posta gecersiz. Bosluk birakmadan ad@ornek.com biciminde yazin.' -ForegroundColor Yellow
        }
        while ($true) {
            $stockmindSecure = Read-Host 'Parola (12-128 karakter, ekranda gosterilmez)' -AsSecureString
            if ($stockmindSecure.Length -lt 12 -or $stockmindSecure.Length -gt 128) {
                Write-Host "Parola 12-128 karakter olmali; $($stockmindSecure.Length) karakter girildi." -ForegroundColor Yellow
                continue
            }
            $stockmindInput = New-Object System.Management.Automation.PSCredential ($stockmindEmail, $stockmindSecure)
            $stockmindAgain = New-Object System.Management.Automation.PSCredential ($stockmindEmail, (Read-Host 'Ayni parolayi tekrar yazin' -AsSecureString))
            # -ceq: a different letter case is a different password.
            if ($stockmindInput.GetNetworkCredential().Password -ceq $stockmindAgain.GetNetworkCredential().Password) { break }
            Write-Host 'Iki parola ayni degil. Yeniden yazin.' -ForegroundColor Yellow
        }
        $env:STOCKMIND_NEW_ADMIN_EMAIL = $stockmindEmail
        $env:STOCKMIND_NEW_ADMIN_PASSWORD = $stockmindInput.GetNetworkCredential().Password
    }
    $stockmindScript = switch ($Action) {
        'TestAuth' { 'scripts/check-auth.mjs' }
        'TestCategories' { 'scripts/check-categories.mjs' }
        'TestProducts' { 'scripts/check-products.mjs' }
        'TestMovements' { 'scripts/check-movements.mjs' }
        'TestLists' { 'scripts/check-lists.mjs' }
        'TestDashboard' { 'scripts/check-dashboard.mjs' }
        'TestAnalysis' { 'scripts/check-analysis.mjs' }
        'TestReports' { 'scripts/check-reports.mjs' }
        'TestUsability' { 'scripts/check-usability.mjs' }
        'TestBusiness' { 'scripts/check-business.mjs' }
        'TestSecurity' { 'scripts/check-security.mjs' }
        'Demo' { 'scripts/demo-data.mjs' }
        'TestIntegration' { 'scripts/check-integration.mjs' }
        default { 'scripts/local-auth.mjs' }
    }
    Push-Location $stockmindRepo
    try {
        & node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON $stockmindScript $Action
        if ($LASTEXITCODE -ne 0) { throw 'Local auth operation failed; review the non-secret error above.' }
        if ($Action -eq 'Setup') {
            & (Join-Path $PSScriptRoot 'local-db.ps1') -Action Migrate -Environment $Environment
            & node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON $stockmindScript Harden
            if ($LASTEXITCODE -ne 0) { throw 'Local database hardening failed.' }
        }
    } finally { Pop-Location }
} finally {
    $env:STOCKMIND_DB_ADMIN_PASSWORD = $stockmindSavedAdmin
    $env:STOCKMIND_LOCAL_ENV = $stockmindSavedEnvironment
    $env:STOCKMIND_NEW_ADMIN_EMAIL = $null
    $env:STOCKMIND_NEW_ADMIN_PASSWORD = $null
    $stockmindCredential = $null
    $stockmindInput = $null
    $stockmindAgain = $null
}
