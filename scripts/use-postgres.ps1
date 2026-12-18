# Dot-source: . .\scripts\use-postgres.ps1
# Portable PostgreSQL; no Windows service or global PATH change.
$ErrorActionPreference = 'Stop'
$stockmindPgVersion = '17.12'
$stockmindPgBundle = 'postgresql-17.12-4-windows-x64-binaries.zip'
$stockmindPgSha256 = 'a8cc32b7b87f849fe02f53a07a08f5f3fea1941bd607d347f1454e0502806a08'
$stockmindPgToolsRoot = Join-Path $env:LOCALAPPDATA 'StockMind\tools'
$stockmindPgArchivePath = Join-Path $stockmindPgToolsRoot $stockmindPgBundle
$stockmindPgExtractRoot = Join-Path $stockmindPgToolsRoot 'postgresql-17.12-4'
$stockmindPostgresBin = Join-Path $stockmindPgExtractRoot 'pgsql\bin'

if (-not (Test-Path -LiteralPath (Join-Path $stockmindPostgresBin 'postgres.exe'))) {
    New-Item -ItemType Directory -Path $stockmindPgToolsRoot -Force | Out-Null
    if (-not (Test-Path -LiteralPath $stockmindPgArchivePath)) {
        & curl.exe --fail --location --silent --show-error --output $stockmindPgArchivePath "https://get.enterprisedb.com/postgresql/$stockmindPgBundle"
        if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL archive download failed.' }
    }
    $stockmindPgActualHash = (Get-FileHash -LiteralPath $stockmindPgArchivePath -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($stockmindPgActualHash -ne $stockmindPgSha256) { throw 'PostgreSQL archive SHA-256 mismatch.' }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $stockmindPgZip = [System.IO.Compression.ZipFile]::OpenRead($stockmindPgArchivePath)
    try {
        $stockmindPgResolvedRoot = [System.IO.Path]::GetFullPath($stockmindPgExtractRoot) + [System.IO.Path]::DirectorySeparatorChar
        foreach ($stockmindPgEntry in $stockmindPgZip.Entries) {
            if ($stockmindPgEntry.FullName -notmatch '^pgsql/(bin|lib|share)/' -or $stockmindPgEntry.Name -eq '') { continue }
            $stockmindPgDestination = [System.IO.Path]::GetFullPath((Join-Path $stockmindPgExtractRoot $stockmindPgEntry.FullName))
            if (-not $stockmindPgDestination.StartsWith($stockmindPgResolvedRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
                throw 'Archive entry is outside the PostgreSQL tools directory.'
            }
            New-Item -ItemType Directory -Path ([System.IO.Path]::GetDirectoryName($stockmindPgDestination)) -Force | Out-Null
            [System.IO.Compression.ZipFileExtensions]::ExtractToFile($stockmindPgEntry, $stockmindPgDestination, $true)
        }
    } finally { $stockmindPgZip.Dispose() }
}
$stockmindPgActualVersion = & (Join-Path $stockmindPostgresBin 'postgres.exe') --version
if ($LASTEXITCODE -ne 0 -or $stockmindPgActualVersion -ne "postgres (PostgreSQL) $stockmindPgVersion") {
    throw 'Portable PostgreSQL does not match the selected 17.12 version.'
}
Write-Output "StockMind local PostgreSQL: $stockmindPgActualVersion"
