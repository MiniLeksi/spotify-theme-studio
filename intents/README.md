# Intents (AI-DLC)

This folder follows the **AI-Driven Development Lifecycle** vocabulary ([ADR-0009](../docs/adr/0009-documentation-system.md)):

| Term | Meaning here |
|---|---|
| **Intent** | One goal the owner cares about, phrased as an outcome, with its *why*. One file each: `I-NNN-title.md` |
| **Unit** | An independently deliverable slice of an intent, with testable acceptance criteria. Usually one commit, at most a few. ID `I-NNN/U-NN` |
| **Bolt** | One focused build iteration (one sitting, hours not weeks) that completes one or more units. Logged at the bottom of the intent |
| **Phase** | Which model builds the unit: **A = Opus**, **B = Sonnet** ([ADR-0011](../docs/adr/0011-two-phase-model-split.md)) |

**Every unit's acceptance criteria implicitly include [ADR-0012](../docs/adr/0012-testing-strategy.md):** tests at every level the unit touches
(unit, integration, system, e2e, performance), evidence for each ticked criterion in the bolt log, and a red → green → red → green
regression test for every bug found along the way.

**Done flag:** every intent file starts with a `done: true|false` line between `---` marks. Set it to `true` in the commit that finishes the last unit.
**Sessions skip every file with `done: true`** (it only fills the context); the status board below says what each one delivered.

Lifecycle of a unit: `todo → in-progress → done` (or `blocked: <reason>`). Statuses are updated **in the same commit**
as the work, and the commit body carries `Refs: I-NNN/U-NN`.

## Status board

| Intent | Milestone | Phase | Status |
|---|---|---|---|
| [I-001 Foundation & spike](I-001-foundation-and-spike.md) | M0 | A (Opus) | **done** 2026-12-10 (M0) |
| [I-002 One colour → whole Spotify](I-002-one-colour-theme.md) | M1 | A (Opus) | **done** 2026-12-11 (M1, `v0.1.0`; Phase A finished) |
| [I-006 Part editor](I-006-part-editor.md) | M2 | A engine + B UI | **done** 2026-12-11 (M2, `v0.2.0`); U-07 (force option) done, checked on real Spotify |
| [I-003 Templates, My designs & mixing](I-003-templates-and-saved-themes.md) | M3 | B (Sonnet) | **done** 2026-12-11 (M3, `v0.3.0`) |
| [I-004 My photo → matching Spotify](I-004-photo-theme.md) | M4 | A engine + B UI | built; waiting for the real-Spotify check and sign-off (`v0.4.0`) |
| [I-007 Icons and logo](I-007-icons-and-logo.md) | M5 | A engine + B UI | in-progress: U-01 to U-04 done; U-05 (real-Spotify check, `v0.5.0`) waits for the owner |
| [I-005 Never stuck with a broken Spotify](I-005-safety-and-recovery.md) | M6 | A adapter + B UI | in-progress: U-01 to U-04 done; U-05 (installer, owner install, `v1.0.0`) waits |
| [I-008 App shell & personality](I-008-app-shell-and-personality.md) | owner wish list | B (Sonnet) | in-progress: U-01 to U-05 and U-07 done; U-06 logo, U-08 name wait for the owner |
| [I-009 Home, My designs, favourites](I-009-home-my-designs-favourites.md) | with M3 | B (Sonnet) | U-04 waits for the owner to try it (U-01 to U-03 done) |
| [I-010 Zoom and resizable left panel](I-010-zoom-and-resizable-panels.md) | with M4 | B (Sonnet) | built and system-tested in the real app; owner confirmed zoom and panel work (2026-12-11) |
| [I-011 Releases and one-click updates](I-011-releases-and-one-click-updates.md) | M6 | B (Sonnet) | done (released twice; the owner's update to 0.4.1 verified)|
| [I-012 CI and build confidence](I-012-ci-and-build-confidence.md) | M6 | B (Sonnet) | done (the built-app job runs on GitHub as an ordinary user; one watch item) |
| [I-013 Glass menus](I-013-glass-menus.md) | after M6 | B (Sonnet) | done (owner checked Frosted in the real Spotify) |
| [I-014 Home and top bar refresh](I-014-home-and-top-bar-refresh.md) | after M6 | B (Sonnet) | built; its Home page was replaced by I-015 (the top bar stays) |
| [I-015 One-page studio](I-015-one-page-studio.md) | after M6 | B (Sonnet) | built; waits for the owner to look and say what to fix |
| [I-016 Glass buttons](I-016-glass-buttons.md) | after M6 | B (Sonnet) | done |
| [I-017 Palette themes and gradients](I-017-palette-themes-and-gradients.md) | after M6 | B (Sonnet) | built; waits for the owner to look |

New intent? Copy [`_template.md`](_template.md).
