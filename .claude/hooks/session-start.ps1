<#
.SYNOPSIS
  SessionStart hook: tells every new session where to start, and shows git state. Stdout is added to the agent's context.
#>
$ErrorActionPreference = 'SilentlyContinue'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Set-Location -LiteralPath $root
$branch = git rev-parse --abbrev-ref HEAD 2>$null
$dirty = (git status --porcelain 2>$null | Measure-Object).Count
$last = git log -1 --format='%h %s (%cr)' 2>$null
Write-Output @"
[Theme Studio session start] Before anything else read, in order: HANDOFF.md, CLAUDE.md, owner-log/preferences.md,
the latest owner-log/<date>.md, intents/README.md. Git: branch=$branch, uncommitted files=$dirty, last commit: $last.
Owner is NOT a software engineer: decide technical questions yourself; ask only via AskUserQuestion (it rings their PC).
"@
exit 0
