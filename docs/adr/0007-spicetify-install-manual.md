# 0007. Spicetify install stays manual

- Status: Accepted
- Date: 2026-12-10
- Decided by: Claude (follows from ADR-0002)

## Decision
Theme Studio **detects** whether Spicetify and desktop Spotify are present, and when they're missing it shows the exact step to take,
with a copy button. It doesn't download or run installers itself.

## Context and alternatives
A one-click installer means downloading and executing a remote script from inside the app. That's a security-sensitive
feature, and a personal tool doesn't need it. The owner can paste one command once.

## Consequences
First-run needs one manual step, documented in `how-to/set-up-dev-environment.md` and shown in the app.
