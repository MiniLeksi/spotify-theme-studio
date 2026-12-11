<#
.SYNOPSIS
  Runs the built-app tests (npm run test:system) as an ordinary, non-administrator Windows user. GitHub's runner only.

.DESCRIPTION
  On GitHub's Windows machine the runner is an administrator, and the app's web view cannot be reached from the test driver
  while the app runs elevated (observed 2026-12-11: "DevToolsActivePort file doesn't exist"; the same app answers within a
  second for an ordinary user, probe run 48884051573). So the job builds everything as administrator first, then this script
  makes a throwaway local user and runs the tests as that user. It refuses to run anywhere but GitHub (it creates a user).
#>
$ErrorActionPreference = 'Stop'
if (-not $env:RUNNER_TEMP) { throw 'This script only runs on GitHub Actions (RUNNER_TEMP is not set): it creates a Windows user.' }
$repo = Split-Path -Parent $PSScriptRoot
$name = 'tsprobe'
$password = [guid]::NewGuid().ToString('N') + 'aA1!'
New-LocalUser -Name $name -Password (ConvertTo-SecureString $password -AsPlainText -Force) -PasswordNeverExpires | Out-Null
Add-LocalGroupMember -Group Users -Member $name
icacls $repo /grant "${name}:(OI)(CI)M" /T /Q | Out-Null   # the tests write their data folder and results inside the checkout
$cred = New-Object System.Management.Automation.PSCredential(".\$name", (ConvertTo-SecureString $password -AsPlainText -Force))
$out = Join-Path $env:RUNNER_TEMP 'system-out.txt'
$err = Join-Path $env:RUNNER_TEMP 'system-err.txt'
icacls $env:RUNNER_TEMP /grant "${name}:(OI)(CI)M" /Q | Out-Null
$env:THEME_STUDIO_PREBUILT = '1'
$p = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', 'npm run test:system' -WorkingDirectory $repo -Credential $cred -LoadUserProfile `
  -RedirectStandardOutput $out -RedirectStandardError $err -PassThru -Wait
Get-Content $out -ErrorAction SilentlyContinue
Get-Content $err -ErrorAction SilentlyContinue
Write-Host "tests exited with code $($p.ExitCode)"
exit $p.ExitCode
