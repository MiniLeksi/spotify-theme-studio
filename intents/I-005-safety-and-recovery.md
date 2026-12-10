# I-005: Never stuck with a broken Spotify

- Status: todo
- Milestone: M4 (`v1.0.0`) · Phase: adapter A (Opus, inside I-002 U-05), UI B (Sonnet)

## Intent
Whatever happens (a Spotify update, a Spicetify problem, a bad theme), the owner can get back to a working Spotify in one
click, and always understands what's going on.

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
- [ ] Every `AppError.kind` has a message and an action in `src/ui/messages.ts`. A test asserts no kind is missing.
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
