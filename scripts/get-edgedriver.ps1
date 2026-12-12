<#
.SYNOPSIS
  Downloads the Microsoft Edge WebDriver (msedgedriver.exe) that matches the installed WebView2 runtime.

.DESCRIPTION
  tauri-driver drives Morphfy JS Atelier's window through msedgedriver, and msedgedriver must have the SAME
  version as the WebView2 runtime, or the session fails to start. WebView2 updates itself with Edge, so
  this script reads the installed version and fetches the matching driver into .tools/ (git-ignored).
  Owner approved this download on 2026-12-10 (owner-log, "Test helper downloads").
  Already present → does nothing. Prints the driver path on success.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts/get-edgedriver.ps1
#>
$ErrorActionPreference = 'Stop'

$key = 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
$version = (Get-ItemProperty $key -ErrorAction SilentlyContinue).pv
if (-not $version) { throw 'WebView2 runtime not found (registry key missing). Morphfy JS Atelier needs it anyway: install it from Microsoft.' }
if ($version -notmatch '^\d+(\.\d+){3}$') { throw "Unexpected WebView2 version text: '$version'" }

$repo = Split-Path -Parent $PSScriptRoot
$dir = Join-Path $repo ".tools\msedgedriver-$version"
$exe = Join-Path $dir 'msedgedriver.exe'
if (Test-Path $exe) { Write-Output $exe; return }

# Download into its own new, empty folder (downloaded files are untrusted until checked).
New-Item -ItemType Directory -Force $dir | Out-Null
$zip = Join-Path $dir 'edgedriver_win64.zip'
$url = "https://msedgedriver.microsoft.com/$version/edgedriver_win64.zip"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $zip
# Plain .NET unzip: Expand-Archive fails on GitHub's runners (Windows PowerShell 5.1 meets a newer .NET: "no overload for ExtractToDirectory").
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::ExtractToDirectory($zip, $dir)
Remove-Item $zip

# Check what we got before anyone runs it: right file, signed by Microsoft, right version.
$sig = Get-AuthenticodeSignature $exe
if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch 'O=Microsoft Corporation') {
  Remove-Item -Recurse -Force $dir
  throw "msedgedriver.exe is not validly signed by Microsoft (status: $($sig.Status)); deleted."
}
$got = (Get-Item $exe).VersionInfo.ProductVersion
if ($got -ne $version) { throw "Downloaded driver is $got but WebView2 is $version." }
Write-Output $exe
