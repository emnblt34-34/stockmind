param(
    [ValidateSet('Setup', 'CreateAdmin', 'RevokeSessions', 'Test')]
    [string]$Action = 'Setup'
)
$ErrorActionPreference = 'Stop'
$stockmindRepo = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
. (Join-Path $PSScriptRoot 'use-node.ps1')
& (Join-Path $PSScriptRoot 'local-db.ps1') -Action Start
$stockmindAuthRoot = Join-Path $env:LOCALAPPDATA 'StockMind\auth-local'
New-Item -ItemType Directory -Path $stockmindAuthRoot -Force | Out-Null
$stockmindIdentity = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
& icacls.exe $stockmindAuthRoot /inheritance:r /grant:r "${stockmindIdentity}:(OI)(CI)F" | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Cannot restrict local auth directory permissions.' }
$stockmindCredential = Import-Clixml -LiteralPath (Join-Path $env:LOCALAPPDATA 'StockMind\postgresql-17.12\admin.clixml')
$stockmindSavedAdmin = $env:STOCKMIND_DB_ADMIN_PASSWORD
try {
    $env:STOCKMIND_DB_ADMIN_PASSWORD = $stockmindCredential.GetNetworkCredential().Password
    if ($Action -eq 'CreateAdmin') {
        $stockmindEmail = Read-Host 'Yerel yonetici e-posta adresi'
        $stockmindSecure = Read-Host 'Parola (12-128 karakter, ekranda gosterilmez)' -AsSecureString
        $stockmindInput = New-Object System.Management.Automation.PSCredential ($stockmindEmail, $stockmindSecure)
        $env:STOCKMIND_NEW_ADMIN_EMAIL = $stockmindEmail
        $env:STOCKMIND_NEW_ADMIN_PASSWORD = $stockmindInput.GetNetworkCredential().Password
    }
    $stockmindScript = if ($Action -eq 'Test') { 'scripts/check-auth.mjs' } else { 'scripts/local-auth.mjs' }
    Push-Location $stockmindRepo
    try {
        & node $stockmindScript $Action
        if ($LASTEXITCODE -ne 0) { throw 'Local auth operation failed; review the non-secret error above.' }
        if ($Action -eq 'Setup') {
            & (Join-Path $PSScriptRoot 'local-db.ps1') -Action Migrate
        }
    } finally { Pop-Location }
} finally {
    $env:STOCKMIND_DB_ADMIN_PASSWORD = $stockmindSavedAdmin
    $env:STOCKMIND_NEW_ADMIN_EMAIL = $null
    $env:STOCKMIND_NEW_ADMIN_PASSWORD = $null
    $stockmindCredential = $null
    $stockmindInput = $null
}
