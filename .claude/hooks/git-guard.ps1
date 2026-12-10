<#
.SYNOPSIS
  Blocks unsafe git commands before Claude runs them (ADR-0008: main branch only, no history rewriting).
.DESCRIPTION
  PreToolUse hook for the Bash and PowerShell tools. Reads the hook JSON from stdin.
  Exit 2 = block (the message on stderr goes back to the agent). Exit 0 = allow.
  The escape hatch is the owner running the command themselves, never unlocking it for agents.
#>
$ErrorActionPreference = 'SilentlyContinue'
try { $cmd = [string](([Console]::In.ReadToEnd() | ConvertFrom-Json).tool_input.command) } catch { exit 0 }
if ([string]::IsNullOrWhiteSpace($cmd)) { exit 0 }

$rules = @(
    @{ p = 'git\s+push\b[^\n;|]*(\s--force\b|\s--force-with-lease\b|\s-f\b|\s\+\S)'; m = 'force push rewrites history. Make a new commit (git revert) instead.' }
    @{ p = 'git\s+reset\s+[^\n;|]*--hard'; m = 'reset --hard throws work away. Use git stash, or git revert for commits.' }
    @{ p = 'git\s+clean\s+[^\n;|]*-\w*f'; m = 'git clean -f deletes untracked files permanently. Ask the owner.' }
    @{ p = 'git\s+(checkout|switch)\b[^\n;|]*\s(-b|-B|-c|-C|--orphan|--create|--force-create)\b'; m = 'this project uses ONLY the main branch (ADR-0008). Commit on main.' }
    @{ p = 'git\s+branch\s+(?!(-a|-r|-l|-v|-vv|--list|--show-current|--contains|--merged)\b)[^-\s]'; m = 'creating branches is not allowed: main only (ADR-0008).' }
    @{ p = 'git\s+branch\b[^\n;|]*\s(-[dDmMcC]|--delete|--move|--copy)\b'; m = 'deleting, renaming or copying branches is not allowed (ADR-0008).' }
    @{ p = 'git\s+worktree\s+add'; m = 'worktrees create branches: main only (ADR-0008).' }
    @{ p = 'git\s+rebase\b'; m = 'no rebasing; history on main is never rewritten (ADR-0008).' }
    @{ p = 'git\s+commit\s+[^\n;|]*--amend'; m = 'no amending; pushed history is never rewritten. Make a follow-up commit.' }
    @{ p = 'git\s+(checkout|restore)\s+(--\s+)?\.(\s|$)'; m = 'bulk discard of working changes. Stash instead, or ask the owner.' }
    @{ p = '--no-verify'; m = 'skipping hooks is not allowed. Fix the failing check.' }
    @{ p = 'git\s+filter-(branch|repo)'; m = 'history rewriting is not allowed.' }
    @{ p = '(rm\s+-\w*r\w*\s+[^\n;|]*\.git(\s|/|$))|(Remove-Item[^\n;|]*\.git(\s|\\|/|"|''|$))'; m = 'deleting the .git folder destroys the repository.' }
    @{ p = 'gh\s+repo\s+(delete|archive)'; m = 'deleting/archiving the GitHub repo is the owner''s call. Ask them.' }
)

foreach ($r in $rules) {
    if ($cmd -match $r.p) {
        [Console]::Error.WriteLine("BLOCKED by .claude/hooks/git-guard.ps1: $($r.m) See CLAUDE.md section 6.")
        exit 2
    }
}
exit 0
