# Dot-source: . .\scripts\use-node.ps1
# Changes PATH only in this PowerShell session; no global installation.
$stockmindNodeVersion = (Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot '..\.nvmrc')).Trim()
$stockmindEvidence = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot '..\docs\dogrulama\asama-C-surumler.json') | ConvertFrom-Json
if ($stockmindNodeVersion -ne $stockmindEvidence.runtime.selectedNode) {
    throw 'Node target and C version record differ.'
}
$stockmindTools = Join-Path $env:LOCALAPPDATA 'StockMind\tools'
$stockmindNodePath = Join-Path $stockmindTools "node-v$stockmindNodeVersion-win-x64"
if (-not (Test-Path -LiteralPath (Join-Path $stockmindNodePath 'node.exe'))) {
    New-Item -ItemType Directory -Path $stockmindTools -Force | Out-Null
    $stockmindArchive = Join-Path $stockmindTools "node-v$stockmindNodeVersion-win-x64.zip"
    Invoke-WebRequest -UseBasicParsing -Uri $stockmindEvidence.runtime.nodeArtifact.source -OutFile $stockmindArchive -ErrorAction Stop
    $stockmindHash = (Get-FileHash -LiteralPath $stockmindArchive -Algorithm SHA256).Hash
    if ($stockmindHash -ne $stockmindEvidence.runtime.nodeArtifact.sha256) {
        throw 'Node archive SHA-256 verification failed.'
    }
    Expand-Archive -LiteralPath $stockmindArchive -DestinationPath $stockmindTools -Force -ErrorAction Stop
}
$stockmindActualNode = & (Join-Path $stockmindNodePath 'node.exe') --version
$stockmindActualNpm = & (Join-Path $stockmindNodePath 'node.exe') (Join-Path $stockmindNodePath 'node_modules\npm\bin\npm-cli.js') --version
if ($stockmindActualNode -ne "v$stockmindNodeVersion" -or $stockmindActualNpm -ne $stockmindEvidence.runtime.selectedNpm) {
    throw 'Portable Node/npm versions do not match the project targets.'
}
$env:PATH = "$stockmindNodePath;$env:PATH"
# Next.js reports anonymous usage to its maker unless this is set.
$env:NEXT_TELEMETRY_DISABLED = '1'
Write-Output "StockMind session: Node $stockmindActualNode / npm $stockmindActualNpm"
