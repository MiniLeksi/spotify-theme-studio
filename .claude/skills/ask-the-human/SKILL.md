---
name: ask-the-human
description: How and when Theme Studio agents interrupt the owner - blockers, owner-only actions, look/behaviour decisions, risky or irreversible steps. Use whenever you are about to ask the owner anything, are blocked, or hit a problem you cannot solve after two honest attempts.
---

# Asking the owner

The owner is **not a software engineer** (owner-log/preferences.md P1). Their attention is expensive, and each question rings their PC.

## Ask only when
- You're **blocked** by something only they can do: sign in, uninstall or install an app, click a UAC prompt, approve a download or install, confirm something on their screen.
- It's a **look, feel or behaviour** choice with no clear answer in the docs or the owner log.
- An action is **destructive, irreversible, or restarts Spotify** without a go-ahead this session.
- A **milestone needs their confirmation** (M1–M4 acceptance).
- You've failed at the same problem **twice** with different approaches (debugging-protocol), and it's stopping the intent.

## Never ask about
Technical choices (libraries, structure, algorithms, naming, tests). Decide, record (bolt log or ADR), and mention it in plain words afterwards.

## How
1. **Phone first, if they may be away:** call `PushNotification` with one line under 200 chars that leads with the action,
   e.g. `Theme Studio: need you to click Yes on a Windows prompt to finish installing Spicetify`.
2. **Then `AskUserQuestion`.** This fires the toast and the ~25 s ring (hook: `.claude/hooks/notify.ps1`). Rules:
   - One question at a time. It must stand alone: they may only see the dialog, not your earlier text.
   - Plain language. No jargon, or explain it in brackets.
   - Option 1 is your recommendation, labelled "(Recommended)", with a one-line reason.
   - Give 2–4 options. The description says what happens next for each.
3. **Never** bury a question in normal chat text. It doesn't ring, and it gets missed.
4. While waiting: continue any *independent* work. If nothing is independent, stop and wait.
5. **Log** the question and the answer in `owner-log/<today>.md` (owner-log skill).

## Problem report format (when escalating a failure)
- What you were trying to do, in one sentence a non-engineer understands.
- What happened (the exact error text in a code block, kept short).
- What you already tried (bullets).
- What you need from them, and your recommended choice.
