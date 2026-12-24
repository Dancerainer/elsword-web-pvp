param([int]$Port=4207)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Join-Path $PSScriptRoot '..')
if (!(Test-Path -LiteralPath 'dist/game.js') -or !(Test-Path -LiteralPath 'artifacts/minimal/manifest.json')) { throw 'Prepare this experiment using docs/MINIMAL_RUNTIME_EXPERIMENT.md first.' }
$previousPort = $env:WEB_PVP_PORT
$legacyPort = $env:RF_PORT
try {
  $env:WEB_PVP_PORT = $env:RF_PORT = [string]$Port
  node apps/server/dev-server.mjs
} finally {
  $env:WEB_PVP_PORT = $previousPort
  $env:RF_PORT = $legacyPort
}
