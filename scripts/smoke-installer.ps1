<#
.SYNOPSIS
  Installs a PUBLISHED Morphfy JS Atelier release the way the owner does, starts it, and uninstalls it (I-012 U-02, ADR-0020).

.DESCRIPTION
  Runs on GitHub's clean Windows machine only (.github/workflows/installer-smoke.yml). NEVER run it on the owner's PC: it uninstalls
  Morphfy JS Atelier. Checks, in order: the silent install works and needs no administrator question, the app and its uninstaller are where
  they should be, Windows lists the right version, the app starts and stays running for several seconds on a throwaway data folder,
  and the silent uninstall removes the program, its Start-menu shortcut and its Windows entry.

.PARAMETER Tag
  The release to test, e.g. v0.4.1.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts/smoke-installer.ps1 -Tag v0.4.1
#>
param([Parameter(Mandatory = $true)][string]$Tag)
$ErrorActionPreference = 'Stop'
$version = $Tag.TrimStart('v')
$problems = New-Object System.Collections.Generic.List[string]
function Check([bool]$ok, [string]$what) {
  if ($ok) { Write-Host "ok   $what" } else { Write-Host "FAIL $what"; $script:problems.Add($what) }
}

$work = Join-Path $env:RUNNER_TEMP 'smoke'
if (-not $env:RUNNER_TEMP) { throw 'This script only runs on GitHub Actions (RUNNER_TEMP is not set). It would uninstall the real app on a real PC.' }
New-Item -ItemType Directory -Force $work | Out-Null
gh release download $Tag --pattern '*setup.exe' --dir $work --clobber
$setup = Get-ChildItem $work -Filter '*setup.exe' | Select-Object -First 1
Check ($null -ne $setup) "the release has an installer ($($setup.Name))"

# 1. Install, silently.
$install = Start-Process -FilePath $setup.FullName -ArgumentList '/S' -PassThru -Wait
Check ($install.ExitCode -eq 0) "silent install finished without an error (exit code $($install.ExitCode))"
$dir = Join-Path $env:LOCALAPPDATA 'Morphfy JS Atelier'
$exe = Join-Path $dir 'theme-studio.exe'
$uninstaller = Join-Path $dir 'uninstall.exe'
Check (Test-Path $exe) 'the app is installed for this user, in their own folder'
Check (Test-Path $uninstaller) 'the uninstaller is installed beside it'
$shortcut = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Morphfy JS Atelier.lnk'
Check (Test-Path $shortcut) 'the Start menu has a Morphfy JS Atelier shortcut'

$entry = Get-ChildItem 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall' -ErrorAction SilentlyContinue |
  ForEach-Object { Get-ItemProperty $_.PSPath } | Where-Object { $_.DisplayName -eq 'Morphfy JS Atelier' }
Check ($null -ne $entry) 'Windows lists Morphfy JS Atelier under installed apps'
Check ($entry.DisplayVersion -eq $version) "Windows lists version $version (it says '$($entry.DisplayVersion)')"
if (Test-Path $exe) {
  $fileVersion = (Get-Item $exe).VersionInfo.ProductVersion
  Check ($fileVersion -eq $version) "the program file says version $version (it says '$fileVersion')"
}

# 2. Start it on a throwaway data folder, with the update check pointed at nothing, and watch that it keeps running.
if (Test-Path $exe) {
  $env:THEME_STUDIO_DATA_DIR = Join-Path $work 'data'
  $env:THEME_STUDIO_UPDATE_URL = 'http://127.0.0.1:9/never'
  $app = Start-Process -FilePath $exe -PassThru
  Start-Sleep -Seconds 12
  $app.Refresh()
  Check (-not $app.HasExited) 'the app is still running 12 seconds after it started (no crash on start)'
  if (-not $app.HasExited) {
    Write-Host "info window title: '$($app.MainWindowTitle)'"
    Stop-Process -Id $app.Id -Force
    Start-Sleep -Seconds 2
  }
}

# 3. Uninstall, silently. `_?=` makes the uninstaller run in place and be waited for (otherwise it copies itself and returns at once).
if (Test-Path $uninstaller) {
  $un = Start-Process -FilePath $uninstaller -ArgumentList "/S _?=$dir" -PassThru -Wait
  Check ($un.ExitCode -eq 0) "silent uninstall finished without an error (exit code $($un.ExitCode))"
  Remove-Item $uninstaller -Force -ErrorAction SilentlyContinue # left behind by design when run in place
}
Check (-not (Test-Path $exe)) 'the program file is gone after uninstall'
Check (-not (Test-Path $shortcut)) 'the Start menu shortcut is gone after uninstall'
$left = Get-ChildItem 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall' -ErrorAction SilentlyContinue |
  ForEach-Object { Get-ItemProperty $_.PSPath } | Where-Object { $_.DisplayName -eq 'Morphfy JS Atelier' }
Check ($null -eq $left) 'Windows no longer lists Morphfy JS Atelier after uninstall'

if ($problems.Count -gt 0) { Write-Host "`n$($problems.Count) problem(s)."; exit 1 }
Write-Host "`nInstall, start and uninstall of $Tag all worked."
