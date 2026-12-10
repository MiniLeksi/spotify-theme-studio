# 0010. Agents escalate through toast + ring + push notification

- Status: Accepted
- Date: 2026-12-10
- Decided by: owner

## Context
The owner wants to be alerted, with a Windows notification and a sound or phone ring, whenever an implementing agent hits a problem
that needs them.

## Decision
1. Agents ask the owner **only** with the `AskUserQuestion` tool, never by burying a question in chat text.
2. A `PreToolUse` hook on `AskUserQuestion` runs `.claude/hooks/notify.ps1 -Kind question`: a Windows toast with the
   question text and the **looping "incoming call" ringtone** (about 25 s, or until dismissed).
3. A `Notification` hook (Claude waiting for a permission or input) runs `notify.ps1 -Kind attention`: a toast with the normal
   notification sound, no ring.
4. Before a blocking question, agents also call `PushNotification`, which reaches the owner's phone when Remote Control is on.
5. Setting the environment variable `THEME_STUDIO_QUIET=1` silences the hooks, for example during a meeting.

## Consequences
+ The owner can walk away during long builds.
− Over-asking becomes noisy. The `ask-the-human` skill defines when asking is justified.
