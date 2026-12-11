---
done: false
---
# I-005: Never stuck with a broken Spotify

- Status: todo
- Milestone: M6 (`v1.0.0`) · Phase: adapter A (Opus, inside I-002 U-05), UI B (Sonnet)

## Intent
Whatever happens (a Spotify update, a Spicetify problem, a bad theme), the owner can get back to a working Spotify in one
click, and always understands what's going on.

## Phase B contract (written by Phase A, I-002 U-07, 2026-12-11)
Rules: [ADR-0007](../docs/adr/0007-spicetify-install-manual.md), [ADR-0016](../docs/adr/0016-adapters-seam-and-fake-pcs.md). Signatures: [engine-api.md](../docs/reference/engine-api.md).
- **Already built in Phase A:** `detectEnvironment() → { spotify: 'desktop' | 'store' | 'missing'; spotifyVersion; spicetifyVersion }` and `restoreSpotify()`
  (`src/adapters/types.ts`, Rust `detect_environment` / `spicetify_restore`); the status bar text `statusLines(environment)`, `TEXT`, `SPICETIFY_INSTALL_COMMAND`
  and `ERROR_MESSAGES: Record<AppErrorKind, { message; action }>` (`src/ui/messages.ts`), whose type plus the test
  `has a plain message and a next step for every kind of failure` already make a missing kind fail. Fake PCs for e2e: `?pc=spicetify-missing`, `?pc=store-spotify`, `?pc=no-spotify`.
- **Add (U-01):** the Rust `spicetify_apply` path records `{ id, spotifyVersion, appliedAt }` in `%APPDATA%\ThemeStudio\last-apply.json` after a successful apply,
  and a new adapter method `readLastApply(): Promise<Result<{ id: string; spotifyVersion: string | null } | null, AppError>>` reads it. The fake gets a control to set it.

## Units

### U-01: Update detection banner · Phase B · status: todo
**Acceptance criteria:**
- [ ] The version of the last apply is stored. On launch, a mismatch shows "Spotify updated — re-apply your theme" with a Re-apply button.
- [ ] Testable with a faked adapter that reports a different version.

### U-02: Restore original Spotify · Phase B · status: todo
**Acceptance criteria:**
- [ ] A button in My themes → confirm dialog (it restarts Spotify) → `spicetify restore` → success message.

### U-03: Plain-language errors · Phase B · status: todo
**Acceptance criteria:**
- [x] Every `AppError.kind` has a message and an action in `src/ui/messages.ts`. A test asserts no kind is missing. Evidence (Phase A, I-002 U-06): `ERROR_MESSAGES` is typed `Record<AppErrorKind, …>` and `src/ui/messages.test.ts` › `has a plain message and a next step for every kind of failure`. Phase B: keep it true for any new kind
- [ ] Every new screen shows failures only through `ERROR_MESSAGES` (never `AppError.detail`); a test per screen.
- [ ] No raw stack traces or English-only technical jargon in the UI.

### U-04: Environment screen · Phase B · status: todo
**Acceptance criteria:**
- [ ] When Store Spotify is detected or Spicetify is missing, a friendly full-screen guide shows the steps from the how-to docs, with copy buttons.

### U-05: Release build + v1.0.0 · Phase B · status: todo
**Acceptance criteria:**
- [ ] `npm run build` produces an installer. The owner installs it, a Start-menu shortcut works, and the owner confirms.
- [ ] README "Status" updated. Tag `v1.0.0`.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
