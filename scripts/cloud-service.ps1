param(
  [Parameter(Mandatory)][ValidateSet('Start','Stop')][string]$Action,
  [switch]$IncludeNginx
)
$ErrorActionPreference = 'Stop'
$target = $env:WEB_PVP_SSH_TARGET
if (-not $target -or $target.StartsWith('-') -or $target -match '[\s\x00-\x1f]') {
  throw 'Set WEB_PVP_SSH_TARGET to your SSH host or user@host.'
}
# Other sites may share Nginx. Only an explicit switch opts into managing it.
if ($Action -eq 'Start') {
  $units = if ($IncludeNginx) { 'nginx rf-pvp' } else { 'rf-pvp' }
  $command = "sudo systemctl start $units && sudo systemctl is-active $units"
} else {
  $units = if ($IncludeNginx) { 'rf-pvp nginx' } else { 'rf-pvp' }
  $command = "sudo systemctl stop $units && sudo systemctl show -p ActiveState --value $units"
}
& ssh -t -- $target $command
exit $LASTEXITCODE
