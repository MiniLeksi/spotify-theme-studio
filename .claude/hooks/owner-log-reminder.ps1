<#
.SYNOPSIS
  UserPromptSubmit hook: reminds the agent, on every owner message, to log it in owner-log/ (CLAUDE.md section 8).
  Whatever this prints to stdout is added to the agent's context for that turn.
#>
$today = Get-Date -Format 'yyyy-MM-dd'
Write-Output @"
[owner-log rule, CLAUDE.md section 8] The owner just wrote a message. If it carries ANY idea, preference, decision,
correction, complaint, question or context about the project, append it to owner-log/$today.md (create the file if missing,
format in owner-log/README.md): quote it, then Type, Meaning, Applied in. Update owner-log/preferences.md for standing
preferences, owner-log/ideas.md for unscheduled ideas, and the matching docs/ADR/intent. Commit the log together with the work it caused.
"@
exit 0
