<#
.SYNOPSIS
  Alerts the owner with a Windows toast. -Kind question also plays the looping "incoming call" ringtone.
.DESCRIPTION
  Wired in .claude/settings.json (ADR-0010):
    PreToolUse  matcher AskUserQuestion -> -Kind question   (toast + ~25 s ring)
    Notification                         -> -Kind attention  (toast + normal sound)
  Reads the hook JSON from stdin to show the actual question/message.
  Silence with env var THEME_STUDIO_QUIET=1. Never blocks the tool call: always exits 0.
#>
param([ValidateSet('question', 'attention')][string]$Kind = 'attention')

$ErrorActionPreference = 'SilentlyContinue'
if ($env:THEME_STUDIO_QUIET -eq '1') { exit 0 }

# --- Work out what to say -------------------------------------------------------------
$title = 'Theme Studio: Claude needs you'
$body = 'Claude is waiting for you.'
try {
    $raw = [Console]::In.ReadToEnd()
    if ($raw) {
        $payload = $raw | ConvertFrom-Json
        if ($payload.tool_name -eq 'AskUserQuestion' -and $payload.tool_input.questions) {
            $body = [string]$payload.tool_input.questions[0].question
            $title = 'Theme Studio: question for you'
        }
        elseif ($payload.message) {
            $body = [string]$payload.message
        }
    }
}
catch { }
if ($body.Length -gt 200) { $body = $body.Substring(0, 197) + '...' }
$esc = { param($s) [System.Security.SecurityElement]::Escape($s) }

# --- Build the toast -------------------------------------------------------------------
if ($Kind -eq 'question') {
    # Looping call sound needs duration="long"; scenario="reminder" keeps it on screen until dismissed.
    $audio = '<audio src="ms-winsoundevent:Notification.Looping.Call" loop="true"/>'
    $head = '<toast scenario="reminder" duration="long">'
    $actions = '<actions><action activationType="system" arguments="dismiss" content="Got it"/></actions>'
}
else {
    $audio = '<audio src="ms-winsoundevent:Notification.Default"/>'
    $head = '<toast>'
    $actions = ''
}
$xml = @"
$head
  <visual><binding template="ToastGeneric">
    <text>$(& $esc $title)</text>
    <text>$(& $esc $body)</text>
  </binding></visual>
  $audio
  $actions
</toast>
"@

try {
    [void][Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime]
    [void][Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime]
    $doc = New-Object Windows.Data.Xml.Dom.XmlDocument
    $doc.LoadXml($xml)
    # Windows PowerShell's registered AppUserModelID, so the toast is allowed without registering our own app.
    $appId = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'
    [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($appId).Show(
        [Windows.UI.Notifications.ToastNotification]::new($doc))
}
catch {
    # Fallback when toasts are unavailable: at least make a sound.
    [System.Media.SystemSounds]::Exclamation.Play()
}
exit 0
