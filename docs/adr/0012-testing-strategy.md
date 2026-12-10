# 0012. Test at every level; never assume code works; regression-test every bug

- Status: Accepted
- Date: 2026-12-10
- Decided by: owner (the requirement); Claude (the tools and budgets, flagged for review)
- Related: docs/reference/testing.md, docs/how-to/fix-a-bug-with-a-regression-test.md, ADR-0005, ADR-0011

## Context
The owner: *"during your work dont assume the code works - test it. perform tests on units, integration, system, end to end,
performance. when you encounter a problem do it with regression testing - red green red green method. use my testing skills"*
(owner-log 2026-12-10). The owner can't review code, so tests are the only proof the app works.

## Decision
1. **Five test levels, each with its own tool and command** (full table in `docs/reference/testing.md`):
   | Level | Tool | Command |
   |---|---|---|
   | Unit | Vitest (TS) · `cargo test` (Rust) | `npm test` |
   | Integration | Vitest across real modules + Tauri `mockIPC`; Rust tests with temp dirs and a **fake `spicetify`** executable | `npm run test:integration` |
   | System | The real built desktop app via **WebdriverIO + tauri-driver**, with a fake `spicetify` and a temp data dir | `npm run test:system` |
   | End-to-end | **Playwright** user journeys against the UI (fake adapters) + the **real-Spotify acceptance checklist** at milestones | `npm run test:e2e` · `docs/reference/testing.md` §5 |
   | Performance | Vitest `bench` + hard budget assertions; Playwright timing for preview updates; system test for cold start | `npm run test:perf` |
2. **Never assume it works.** Every acceptance criterion is ticked only with *evidence*: a test name, or the recorded output of a manual check, written in the bolt log.
3. **Every bug gets a regression test, using red → green → red → green:**
   write a failing test that reproduces the bug (**red**) → fix (**green**) → temporarily undo the fix to prove the test catches it (**red**)
   → restore the fix (**green**). Procedure: `docs/how-to/fix-a-bug-with-a-regression-test.md`.
4. **Gates:** `npm run check` before every commit (lint, types, unit, integration, clippy, cargo test). `npm run test:e2e` + `test:perf`
   before every commit that touches UI or the engine. `npm run test:all` (all levels) before every milestone tag. The real-Spotify
   acceptance checklist runs at each milestone, with the owner's OK (it restarts Spotify).
5. **Coverage floors** (Vitest v8 coverage, enforced in config): `src/engine` ≥ 95% lines and branches; everything else ≥ 80%.
6. **Test seams** make the higher levels possible without touching real Spotify: the Rust shell reads `THEME_STUDIO_SPICETIFY_BIN`
   (path of the spicetify executable) and `THEME_STUDIO_DATA_DIR` (instead of `%APPDATA%`) when set. A tiny fake `spicetify`
   records its arguments and returns scripted results.
7. Agents load the owner's testing skills: `tdd`, `website-testing`, `debugging-protocol`, `verification-gates`, and `code-review` (via the reviewer).

## Alternatives considered
| Option | Why not |
|---|---|
| Unit tests only | Wouldn't catch IPC, file-writing or process-spawning bugs, which are the likeliest failures |
| Tests against real Spotify in CI | Restarts the owner's Spotify, and is slow and flaky. Real-Spotify checks stay manual and milestone-only |
| Playwright for the desktop shell too | Playwright can't drive a Tauri window on Windows. tauri-driver + WebdriverIO is Tauri's documented path `[prior]`; verify when set up |

## Consequences
+ Bugs come back as failing tests, not as surprises for the owner.
− More setup in Phase A (I-002 U-08). The test commands take longer. Only `check` runs on every commit, to keep the loop fast.
Revisit if tauri-driver proves unreliable on Windows. Then fall back to a Rust-level integration harness plus Playwright on the web UI, with an ADR.
