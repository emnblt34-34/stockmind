param(
    [ValidateSet('Start', 'Stop', 'Status', 'Migrate', 'Test', 'Inspect', 'TestAnonymous')]
    [string]$Action = 'Start',
    # Test is a separate cluster/port; acceptance checks never touch Dev data.
    [ValidateSet('Dev', 'Test')]
    [string]$Environment = 'Dev'
)

$ErrorActionPreference = 'Stop'
$stockmindRepo = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
. (Join-Path $PSScriptRoot 'use-postgres.ps1')
$stockmindDbFolder = if ($Environment -eq 'Test') { 'StockMind\postgresql-17.12-test' } else { 'StockMind\postgresql-17.12' }
$stockmindDbRoot = Join-Path $env:LOCALAPPDATA $stockmindDbFolder
$stockmindData = Join-Path $stockmindDbRoot 'data'
$stockmindCredentialPath = Join-Path $stockmindDbRoot 'admin.clixml'
$stockmindPgCtl = Join-Path $stockmindPostgresBin 'pg_ctl.exe'
$stockmindPsql = Join-Path $stockmindPostgresBin 'psql.exe'
$stockmindPort = if ($Environment -eq 'Test') { 54330 } else { 54329 }
$stockmindDatabase = 'stockmind_dev'
$stockmindBootstrapPath = Join-Path $stockmindRepo 'supabase\local\bootstrap.sql'
$stockmindSchemaTestPath = Join-Path $stockmindRepo 'supabase\tests\phase3-schema.sql'

if ($Action -eq 'Stop') {
    if (Test-Path -LiteralPath (Join-Path $stockmindData 'PG_VERSION')) {
        & $stockmindPgCtl -D $stockmindData -m fast -w stop
        if ($LASTEXITCODE -ne 0) { throw 'Local PostgreSQL stop failed.' }
    }
    return
}
if ($Action -eq 'Status') {
    & $stockmindPgCtl -D $stockmindData status
    return
}

New-Item -ItemType Directory -Path $stockmindDbRoot -Force | Out-Null
if (-not (Test-Path -LiteralPath (Join-Path $stockmindData 'PG_VERSION'))) {
    if (Test-Path -LiteralPath $stockmindData) {
        throw 'A data directory already exists without PG_VERSION; inspect it instead of resetting it.'
    }
    # The credential stays outside Git, encrypted by Windows DPAPI for this user.
    $stockmindRandomBytes = New-Object byte[] 32
    $stockmindRng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $stockmindRng.GetBytes($stockmindRandomBytes) } finally { $stockmindRng.Dispose() }
    $stockmindPassword = [Convert]::ToBase64String($stockmindRandomBytes)
    $stockmindCredential = New-Object System.Management.Automation.PSCredential ('postgres', (ConvertTo-SecureString $stockmindPassword -AsPlainText -Force))
    $stockmindCredential | Export-Clixml -LiteralPath $stockmindCredentialPath
    $stockmindIdentity = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
    & icacls.exe $stockmindDbRoot /inheritance:r /grant:r "${stockmindIdentity}:(OI)(CI)F" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Cannot restrict permissions on the local database directory.' }
    $stockmindPwFile = Join-Path $stockmindDbRoot 'init-password.tmp'
    try {
        [System.IO.File]::WriteAllText($stockmindPwFile, $stockmindPassword, [System.Text.Encoding]::ASCII)
        & (Join-Path $stockmindPostgresBin 'initdb.exe') -D $stockmindData --username=postgres --encoding=UTF8 --locale=C --locale-provider=icu --icu-locale=tr-TR --auth-host=scram-sha-256 --auth-local=scram-sha-256 --data-checksums "--pwfile=$stockmindPwFile"
        if ($LASTEXITCODE -ne 0) { throw 'Local PostgreSQL initialization failed; existing files were not reset.' }
    } finally {
        Remove-Item -LiteralPath $stockmindPwFile -Force -ErrorAction SilentlyContinue
        $stockmindPassword = $null
    }
}
if ((Get-Content -Raw -LiteralPath (Join-Path $stockmindData 'PG_VERSION')).Trim() -ne '17') {
    throw 'Existing local cluster has a different PostgreSQL major version.'
}
if (-not (Test-Path -LiteralPath $stockmindCredentialPath)) { throw 'Local encrypted credential is missing; do not reset the database.' }

& $stockmindPgCtl -D $stockmindData status | Out-Null
if ($LASTEXITCODE -ne 0) {
    # Own hidden console: closing the calling terminal must not crash the server,
    # and the server must not hold the caller's output pipe open.
    $stockmindStartArguments = '-D "{0}" -l "{1}" -o "-h 127.0.0.1 -p {2}" -w start' -f $stockmindData, (Join-Path $stockmindDbRoot 'postgresql.log'), $stockmindPort
    $stockmindStart = Start-Process -FilePath $stockmindPgCtl -ArgumentList $stockmindStartArguments -WindowStyle Hidden -PassThru
    # Not Start-Process -Wait: that would also wait for the server itself.
    $stockmindStart.WaitForExit()
    & $stockmindPgCtl -D $stockmindData status | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Local PostgreSQL start failed; see postgresql.log.' }
}

$stockmindOldPassword = $env:PGPASSWORD
$stockmindOldEncoding = $env:PGCLIENTENCODING
$stockmindCredential = Import-Clixml -LiteralPath $stockmindCredentialPath
$env:PGPASSWORD = $stockmindCredential.GetNetworkCredential().Password
$env:PGCLIENTENCODING = 'UTF8'
try {
    $stockmindConnection = @('-X', '--no-password', '--host=127.0.0.1', "--port=$stockmindPort", '--username=postgres', '--set=ON_ERROR_STOP=1')
    $stockmindExists = & $stockmindPsql @stockmindConnection --dbname=postgres -At -c "select count(*) from pg_database where datname = 'stockmind_dev'"
    if ($LASTEXITCODE -ne 0) { throw 'Cannot inspect the local development database.' }
    if ($stockmindExists.Trim() -eq '0') {
        & $stockmindPsql @stockmindConnection --dbname=postgres -c 'create database stockmind_dev'
        if ($LASTEXITCODE -ne 0) { throw 'Local database creation failed.' }
        & $stockmindPsql @stockmindConnection "--dbname=$stockmindDatabase" --single-transaction "--file=$stockmindBootstrapPath"
        if ($LASTEXITCODE -ne 0) { throw 'Local-only bootstrap failed; inspect the database before retrying.' }
    }
    $stockmindMarker = & $stockmindPsql @stockmindConnection "--dbname=$stockmindDatabase" -At -c "select project from stockmind_local.environment where id"
    if ($LASTEXITCODE -ne 0 -or $stockmindMarker.Trim() -ne 'stockmind-local-phase3') {
        throw 'Target is not the marked StockMind local database; no migration was applied.'
    }
    $stockmindServerVersion = & $stockmindPsql @stockmindConnection "--dbname=$stockmindDatabase" -At -c "select current_setting('server_version')"
    if ($LASTEXITCODE -ne 0 -or $stockmindServerVersion.Trim() -ne '17.12') { throw 'Local server version is not 17.12.' }
    Write-Output "Local $Environment DB ready: 127.0.0.1:$stockmindPort/$stockmindDatabase (17.12)"

    if ($Action -eq 'Migrate') {
        foreach ($stockmindMigration in Get-ChildItem -LiteralPath (Join-Path $stockmindRepo 'supabase\migrations') -Filter '*.sql' | Sort-Object Name) {
            if ($stockmindMigration.BaseName -notmatch '^([0-9]{14})_[a-z0-9_]+$') { throw 'Unexpected migration filename.' }
            $stockmindMigrationVersion = $Matches[1]
            $stockmindMigrationHash = (Get-FileHash -LiteralPath $stockmindMigration.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
            $stockmindExtraFiles = @()
            $stockmindExtraRecord = ''
            if ($stockmindMigrationVersion -eq '20261218010000') {
                $stockmindAuthContract = Join-Path $stockmindRepo 'supabase\local\phase4-auth-contract.sql'
                $stockmindContractHash = (Get-FileHash -LiteralPath $stockmindAuthContract -Algorithm SHA256).Hash.ToLowerInvariant()
                $stockmindExtraFiles = @("--file=$stockmindAuthContract")
                $stockmindExtraRecord = "insert into stockmind_local.migrations(version, sha256) values ('local-phase4-contract-v1', '$stockmindContractHash');"
            }
            $stockmindAppliedHash = & $stockmindPsql @stockmindConnection "--dbname=$stockmindDatabase" -At -c "select sha256 from stockmind_local.migrations where version = '$stockmindMigrationVersion'"
            if ($LASTEXITCODE -ne 0) { throw 'Cannot read local migration history.' }
            if ($stockmindAppliedHash) {
                if ($stockmindAppliedHash.Trim() -ne $stockmindMigrationHash) { throw 'Applied migration hash changed; create a new migration instead.' }
                if ($stockmindExtraFiles.Count -gt 0) {
                    $stockmindStoredContract = & $stockmindPsql @stockmindConnection "--dbname=$stockmindDatabase" -At -c "select sha256 from stockmind_local.migrations where version = 'local-phase4-contract-v1'"
                    if ($LASTEXITCODE -ne 0 -or $stockmindStoredContract -ne $stockmindContractHash) { throw 'Applied local Auth contract hash changed.' }
                }
                Write-Output "Already applied: $($stockmindMigration.Name)"
                continue
            }
            if ($stockmindMigrationVersion -eq '20261218000000') {
                $stockmindPreflightPath = Join-Path $stockmindRepo 'supabase\verification\phase3-preflight.sql'
                & $stockmindPsql @stockmindConnection "--dbname=$stockmindDatabase" "--file=$stockmindPreflightPath"
                if ($LASTEXITCODE -ne 0) { throw 'Initial migration preflight failed; existing data was not reset.' }
            }
            & $stockmindPsql @stockmindConnection "--dbname=$stockmindDatabase" --single-transaction @stockmindExtraFiles "--file=$($stockmindMigration.FullName)" -c "$stockmindExtraRecord insert into stockmind_local.migrations (version, sha256) values ('$stockmindMigrationVersion', '$stockmindMigrationHash')"
            if ($LASTEXITCODE -ne 0) { throw 'Migration failed; its transaction was rolled back.' }
        }
    }
    if ($Action -eq 'Test') {
        $stockmindTestOutput = & $stockmindPsql @stockmindConnection "--dbname=$stockmindDatabase" "--file=$stockmindSchemaTestPath"
        if ($LASTEXITCODE -ne 0) { throw 'Local database checks failed; the psql connection has closed and rolled back.' }
        $stockmindTestDir = Join-Path $stockmindRepo 'test-results\faz-3'
        New-Item -ItemType Directory -Path $stockmindTestDir -Force | Out-Null
        $stockmindTestOutput | Set-Content -LiteralPath (Join-Path $stockmindTestDir 'local-schema.txt') -Encoding UTF8
        $stockmindTestOutput | Select-Object -Last 7
        $stockmindRows = & $stockmindPsql @stockmindConnection "--dbname=$stockmindDatabase" -At -c 'select (select count(*) from public.allowed_users) + (select count(*) from public.categories) + (select count(*) from public.products) + (select count(*) from public.stock_movements) + (select count(*) from auth.users)'
        if ($LASTEXITCODE -ne 0 -or $stockmindRows.Trim() -ne '0') { throw 'Synthetic fixtures were not fully rolled back.' }
        Write-Output 'Fixture rollback verified: all five local data tables are empty.'
    }
    if ($Action -eq 'Inspect') {
        $stockmindInspectPath = Join-Path $stockmindRepo 'supabase\verification\phase3-local-inspect.sql'
        $stockmindInspectOutput = & $stockmindPsql @stockmindConnection "--dbname=$stockmindDatabase" -At "--file=$stockmindInspectPath"
        if ($LASTEXITCODE -ne 0) { throw 'Local database inspection failed.' }
        $stockmindInspectDir = Join-Path $stockmindRepo 'test-results\faz-3'
        New-Item -ItemType Directory -Path $stockmindInspectDir -Force | Out-Null
        [System.IO.File]::WriteAllText((Join-Path $stockmindInspectDir 'local-database.json'), ($stockmindInspectOutput -join "`n") + "`n", (New-Object System.Text.UTF8Encoding($false)))
        Write-Output 'Local database metadata saved to test-results/faz-3/local-database.json (no credentials).'
    }
    if ($Action -eq 'TestAnonymous') {
        $stockmindSavedPassfile = $env:PGPASSFILE
        $stockmindSavedErrorPreference = $ErrorActionPreference
        try {
            $env:PGPASSWORD = ''
            $env:PGPASSFILE = Join-Path $stockmindDbRoot 'nonexistent-anonymous-check-passfile'
            if (Test-Path -LiteralPath $env:PGPASSFILE) { throw 'Anonymous check passfile unexpectedly exists.' }
            $ErrorActionPreference = 'Continue'
            $stockmindAnonymousOutput = & $stockmindPsql -X --no-password --host=127.0.0.1 "--port=$stockmindPort" --username=anon "--dbname=$stockmindDatabase" -c 'select count(*) from public.products' 2>&1
            $stockmindAnonymousExit = $LASTEXITCODE
            $ErrorActionPreference = $stockmindSavedErrorPreference
            if ($stockmindAnonymousExit -eq 0 -or ($stockmindAnonymousOutput | Out-String) -notmatch 'no password supplied') {
                throw 'Unauthenticated TCP denial was not confirmed.'
            }
            $stockmindAccessDir = Join-Path $stockmindRepo 'test-results\faz-3'
            New-Item -ItemType Directory -Path $stockmindAccessDir -Force | Out-Null
            [ordered]@{ checkedAt = (Get-Date).ToUniversalTime().ToString('o'); target = "127.0.0.1:$stockmindPort/$stockmindDatabase"; role = 'anon'; exitCode = $stockmindAnonymousExit; result = 'PASS'; reason = 'fe_sendauth: no password supplied'; scope = 'Unauthenticated PostgreSQL TCP connection; not an HTTP/Supabase Auth test' } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $stockmindAccessDir 'local-anonymous-tcp.json') -Encoding UTF8
            Write-Output "Unauthenticated local TCP access rejected; exit code $stockmindAnonymousExit"
        } finally {
            $env:PGPASSFILE = $stockmindSavedPassfile
            $ErrorActionPreference = $stockmindSavedErrorPreference
        }
    }
} finally {
    $env:PGPASSWORD = $stockmindOldPassword
    $env:PGCLIENTENCODING = $stockmindOldEncoding
    $stockmindCredential = $null
}
