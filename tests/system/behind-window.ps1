# The launch case of the Spotify button (tests/system/button.spec.ts): Morphfy JS Atelier is closed, another program's window is in
# front and had the last key press (as Spotify does after a click), and the helper starts the app. Says whether the app's
# window ends up in front. Works on a copy of the program with its own port and empty data folder, so it never meets an open
# Morphfy JS Atelier, and stops only what it started.
param([Parameter(Mandatory)][string]$App, [Parameter(Mandatory)][string]$Work, [int]$Port = 4019)
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class W {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern IntPtr GetTopWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetWindow(IntPtr h, uint c);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern IntPtr FindWindowEx(IntPtr p, IntPtr a, string c, string t);
  [DllImport("user32.dll")] public static extern int GetWindowThreadProcessId(IntPtr h, out int id);
  public static int Depth(IntPtr wanted) { var h = GetTopWindow(IntPtr.Zero); int z = 0; while (h != IntPtr.Zero) { z++; if (h == wanted) return z; h = GetWindow(h, 2); } return -1; }
  public static IntPtr Of(int pid) { var h = IntPtr.Zero; while ((h = FindWindowEx(IntPtr.Zero, h, "Tauri Window", "Morphfy JS Atelier")) != IntPtr.Zero) { int id; GetWindowThreadProcessId(h, out id); if (id == pid && IsWindowVisible(h)) return h; } return IntPtr.Zero; }
}
'@
New-Item -ItemType Directory -Force "$Work\data" | Out-Null
$copy = "$Work\theme-studio-probe.exe"
Copy-Item $App $copy -Force
$env:THEME_STUDIO_BUTTON_PORT = "$Port"
$env:THEME_STUDIO_DATA_DIR = "$Work\data"
# Its own web profile: with a copy of the app already open (the owner's), one that starts with other web engine options
# cannot share that profile and gets no window at all (seen 2026-12-13).
$env:WEBVIEW2_USER_DATA_FOLDER = "$Work\webview"
# The stand-in for Spotify runs as its own process, so the helper is not "started by the program in front".
@'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -Name K -Namespace N -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetForegroundWindow(System.IntPtr h); [DllImport("user32.dll")] public static extern System.IntPtr GetForegroundWindow(); [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, System.UIntPtr e);'
$form = New-Object System.Windows.Forms.Form
$form.Text = 'Morphfy JS Atelier test: stand-in for Spotify'
$form.WindowState = 'Maximized'
# A busy machine can refuse the front the first time (seen on the build machine), so ask again for a few seconds.
$script:tries = 0
$take = New-Object System.Windows.Forms.Timer
$take.Interval = 300
$take.Add_Tick({
  $script:tries++
  [N.K]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero); [void][N.K]::SetForegroundWindow($form.Handle); [N.K]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
  if ([N.K]::GetForegroundWindow() -ne $form.Handle -and $script:tries -lt 20) { return }
  $take.Stop()
  [N.K]::keybd_event(0x7E, 0, 0, [UIntPtr]::Zero); [N.K]::keybd_event(0x7E, 0, 2, [UIntPtr]::Zero)
  Set-Content "$PSScriptRoot\stand-in.txt" $form.Handle.ToInt64()
})
$form.Add_Shown({ $take.Start() })
$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 20000
$timer.Add_Tick({ $form.Close() })
$timer.Start()
[System.Windows.Forms.Application]::Run($form)
'@ | Set-Content "$Work\stand-in.ps1"
Remove-Item "$Work\stand-in.txt" -ErrorAction SilentlyContinue
$started = @()
try {
  $helper = Start-Process $copy -ArgumentList '--listen' -PassThru -WindowStyle Hidden
  $started += $helper.Id
  Start-Sleep -Seconds 3
  $standIn = Start-Process powershell.exe -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$Work\stand-in.ps1`"" -PassThru -WindowStyle Hidden
  $started += $standIn.Id
  foreach ($i in 1..150) { if (Test-Path "$Work\stand-in.txt") { break }; Start-Sleep -Milliseconds 100 }
  Start-Sleep -Milliseconds 500
  $front = [IntPtr][long](Get-Content "$Work\stand-in.txt")
  if ([W]::GetForegroundWindow() -ne $front) { 'inconclusive: the stand-in did not get the front'; return }
  Invoke-WebRequest -UseBasicParsing -Method Post -Headers @{ Origin = 'https://xpui.app.spotify.com' } "http://127.0.0.1:$Port/open" | Out-Null
  $window = [IntPtr]::Zero
  foreach ($i in 1..80) {
    $child = Get-CimInstance Win32_Process -Filter "ParentProcessId=$($helper.Id) AND Name='theme-studio-probe.exe'" | Select-Object -First 1
    if ($child) { $window = [W]::Of([int]$child.ProcessId) }
    if ($window -ne [IntPtr]::Zero) { break }
    Start-Sleep -Milliseconds 100
  }
  if ($window -eq [IntPtr]::Zero) { 'no window'; return }
  # Watched for three seconds, not only looked at afterwards: the stand-in fills the screen, so a click by whoever is at the
  # PC brings it back over an app that did open in front (that once made a good build fail). "In front" is: it had the
  # keyboard above the stand-in at some moment, or it is still above it and the stand-in does not have the keyboard.
  $opened = $false
  foreach ($i in 1..30) {
    Start-Sleep -Milliseconds 100
    if ([W]::GetForegroundWindow() -eq $window -and [W]::Depth($window) -lt [W]::Depth($front)) { $opened = $true }
  }
  $app = [W]::Depth($window); $other = [W]::Depth($front); $typing = [W]::GetForegroundWindow() -eq $front
  if ($opened -or ($app -lt $other -and -not $typing)) { 'in front' } else { "behind (app $app, stand-in $other, stand-in has the keyboard: $typing)" }
} finally {
  # The app's own start replaces the helper with a new one, so stop every copy of the probe program.
  Get-Process theme-studio-probe -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $copy } | Stop-Process -Force
  foreach ($id in $started) { Stop-Process -Id $id -Force -ErrorAction SilentlyContinue }
}
