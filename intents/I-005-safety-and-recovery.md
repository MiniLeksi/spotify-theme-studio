---
done: true
---
# I-005: Never stuck with a broken Spotify

- Status: **done** 2026-12-12 (the owner signed off version 1.0 on 2026-12-12). Before that: in-progress (U-01 to U-04 done; U-05 waits: the installer build needs a download, and the owner installs it)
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

### U-01: Update detection banner · Phase B · status: done
**Acceptance criteria:**
- [x] The version of the last apply is stored. On launch, a mismatch shows "Spotify updated — re-apply your theme" with a Re-apply button. Evidence: Rust `store::tests::remembers_the_last_apply_and_its_spotify_version`, `regression_a_damaged_last_apply_note_reads_as_none`; system `remembers the last finished apply, and a failed apply does not overwrite it`; `App.updated.test.tsx` (3 tests); e2e `update-banner.spec.ts`.
- [x] Testable with a faked adapter that reports a different version. Evidence: `createFakeAdapters(env, lastApply)` and the fake PC `?pc=spotify-updated`.

### U-02: Restore original Spotify · Phase B · status: done
**Acceptance criteria:**
- [x] A button in My designs → confirm (it restarts Spotify) → `spicetify restore` → success message. Evidence: `App.restore.test.tsx` (asks first, restores, failure shown plainly without detail); e2e `restore.spec.ts`; system `restores through spicetify`.

### U-03: Plain-language errors · Phase B · status: done
**Acceptance criteria:**
- [x] Every `AppError.kind` has a message and an action in `src/ui/messages.ts`. A test asserts no kind is missing. Evidence (Phase A, I-002 U-06): `ERROR_MESSAGES` is typed `Record<AppErrorKind, …>` and `src/ui/messages.test.ts` › `has a plain message and a next step for every kind of failure`. Phase B: keep it true for any new kind
- [x] Every screen shows failures only through `ERROR_MESSAGES` (never `AppError.detail`); a test per screen. Evidence: apply `App.test.tsx`, save `App.designs.test.tsx`, fonts `App.fonts.test.tsx`, picture `App.photo.test.tsx`, restore `App.restore.test.tsx`, and `errors.test.ts › no screen ever reads an error’s technical detail` (red with a planted `.detail` read, green after removing it).
- [x] No raw stack traces or technical jargon in the UI. Evidence: `errors.test.ts › every failure message and next step is free of jargon, codes and stack traces`.

### U-04: Environment screen · Phase B · status: done
**Acceptance criteria:**
- [x] When Store Spotify is detected, Spotify or Spicetify is missing, a friendly full-screen guide shows the steps from the how-to docs, with a copy button, "Check again" and "Continue without applying". Evidence: `App.guide.test.tsx` (6 tests), e2e `guide.spec.ts` (3 tests), looked at in a screenshot.

### U-05: Release build + v1.0.0 · Phase B · status: done (2026-12-12; installed for them at their request, the owner signed off version 1.0 on 2026-12-12)
**Acceptance criteria:**
- [ ] `npm run build` produces an installer. The owner installs it, a Start-menu shortcut works, and the owner confirms.
- [ ] README "Status" updated. Tag `v1.0.0`.

### U-06: Apply works again after a Spotify update · Phase B · status: done (2026-12-17)
After Spotify updated itself to 1.3.14, Apply and **Re-apply my design** failed: the app only ran `spicetify apply`, which refuses until `spicetify backup apply` has run.
**Acceptance criteria:**
- [x] When `spicetify apply` asks for `spicetify backup apply` (Spotify updated, or no backup yet), the app runs it and the apply succeeds. Evidence: `spicetify_fake.rs` › `regression_after_a_spotify_update_apply_runs_backup_apply_itself` (red → green → red → green), `no_backup_yet_is_also_fixed_by_backup_apply`, `switching_the_button_on_after_a_spotify_update_also_recovers`.
- [x] When Spicetify says Spotify must be re-installed, no backup runs and the error is shown. Evidence: `a_spotify_that_needs_reinstalling_is_not_backed_up`, `a_failed_backup_apply_reports_its_own_words`.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-11 | Sonnet 5.5 | U-01 | Rust `last-apply.json` (written after a finished `spicetify_apply`; Spotify's version read from prefs, no extra process), command `read_last_apply`, adapter `readLastApply`, fake + `?pc=spotify-updated`, banner in `App.tsx` (re-applies the saved design with the remembered id, else the last applied one). **Decision:** Re-apply button only when a design is known; otherwise the banner says to pick one and press Apply. **Bug found by the system test:** my first version asked `spicetify -v` after apply (an extra recorded call, broke `one-colour.spec`); red → fixed by reading prefs directly → green. Review (inline): no blockers | this commit |
| 2026-12-11 | Sonnet 5.5 | U-02 | Restore section at the bottom of My designs (`onRestore` prop, `DESIGNS_TEXT.restore*`). Review: failure goes through `ERROR_MESSAGES` only. No blockers | this commit |
| 2026-12-11 | Sonnet 5.5 | U-03 | Guard test for all screens at once (+ per-screen behaviour tests already existed). No code change needed: the UI already never read `detail`. Review: no blockers | this commit |
| 2026-12-11 | Sonnet 5.5 | U-04 | `EnvironmentGuide` (layer below the title bar, three situations, Check again re-runs `detectEnvironment`). **Decision:** the owner can dismiss it ("Continue without applying") so designing still works; the status-bar help stays. Existing tests that looked at the status bar now dismiss the guide first. The app never installs or uninstalls anything (CLAUDE.md §5.4). Review: no blockers | this commit |
| 2026-12-12 | Sonnet 5.5 | U-05 | v0.18.0 installed from the release; owner: "what i tested worked fine", then "Yes, make it 1.0". `test:all` green (927 unit, 218 integration, cargo, 134 browser, 10/10 built-app files, 18 budgets); coverage 94.75 % of lines, engine 99.65 %. The screenshot checklist of `testing.md` section 5 was not run: Claude may not view Spotify, and the owner tested it themselves. One Spotify error page seen on the way (HANDOFF). |
| 2026-12-17 | Opus 5.5 | U-06 | Spotify 1.3.14 arrived; Spicetify 2.46.7 (newest) refused `apply` until `backup apply` (its `CheckStates`, read in spicetify/cli `src/cmd/apply.go` at v2.46.7). Fixed on the owner's PC by hand first (`spicetify backup apply`, owner's OK), then in the app: `Spicetify::apply_now` runs `backup apply` when Spicetify's words ask for exactly that (`wants_backup_apply`), used by apply and the button on/off. Apply-failed hint no longer points to the docs. Review (inline): see the commit body | this commit |
