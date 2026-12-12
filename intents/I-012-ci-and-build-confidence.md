---
done: true
---
# I-012: GitHub proves the app builds and works, on every push

- Status: U-01, U-02, U-03 done; open: the built-app job on GitHub (WebDriver cannot attach), Rust job split, first real run of the release checks
- Milestone: M6 · Phase: B (Sonnet)
- Related ADRs: ADR-0012 (testing), ADR-0020 (releases)

## Intent
The owner wants confidence that every release builds and the installed app really works. GitHub should run **all test levels** on each push, split into **parallel jobs of balanced length**, and the release should only be made when they are green. Plus new tests: the installer build itself, smoke/performance, and the UI with **many records**.

## Success looks like
- A `ci.yml` workflow runs in parallel jobs (for example: lint+format+types, unit, integration, Rust clippy+tests, e2e browser, system tests in the built app, perf budgets), each roughly the same duration; the release job waits for all of them.
- A build test: the produced installer exists, has the right name and version, `latest.json` and the `.sig` are valid JSON/base64, the signature verifies against the public key in `tauri.conf.json`; a smoke test installs it silently into a temp folder (per-user NSIS), starts it, checks the window title, uninstalls.
- A many-records UI test: 200+ saved designs, 100+ favourites, long names, many fonts and icons: the lists stay usable (scroll, no spill, perf budget) and screenshots are looked at.
- Playwright browsers and the WebDriver for the system tests work on the GitHub Windows runner (to be found out).

## Units
### U-01: Parallel CI workflow · status: built (one job quarantined)
- [x] `.github/workflows/ci.yml` runs 7 parallel jobs; `release.yml` = version job + `ci` + release job that `needs` both. Evidence: run 48864235376: static 1 min, unit 1, integration 1, e2e 2 shards of 1 min each, perf under 1, Rust 9 min (cold cache; later runs are cached), release built only after they were green.
- [x] **Balance:** Rust split into `rust-clippy` and `rust-test`: 6.5 min and 5 min in parallel instead of 9 min in one (run 48883947110, cold cache).
- [x] **The built-app job works on GitHub and is back in `ci.yml`.** Cause: the runner is an administrator; the web view cannot be reached while the app runs elevated (probe run 48884051573: as an ordinary user the debug port answered in 1 s). Fix: build as administrator, run the tests as a throwaway ordinary user (`scripts/system-as-ordinary-user.ps1`). Evidence: run 48886109135, 9 of 9 spec files passed (the first attempt, run 48884653267, passed 8 of 9: the maximise test compared with the app's 1280 px opening size on a 1024 px screen; fixed). **Watch:** one-off `page.goto` timeouts in two browser journeys (run after 48886109135 started: the machine stalled ~2 min, no test failed on content); no retries added (CLAUDE.md §4a); if it recurs, look at Vite's first-start dependency reload.
### U-02: Installer build tests · status: done
- [x] Artifact names, `latest.json` shape and the signature are checked. Evidence: `tests/integration/verify-release.test.ts` (19 tests; two deliberate breakages of the checker were caught; the same check passes on the real `v0.4.0` and `v0.4.1` with their real installer bytes; the real signature's key id equals the key in `tauri.conf.json`).
- [x] Silent install, start, uninstall on a clean machine. Evidence: Installer smoke test run 48872009972 on GitHub (all 14 checks `ok` for `v0.4.1`).
- [x] The glue in `release.yml` ran for real. Evidence: release run 48879174901 (`feat(ui): add glass menus…`): all 6 CI jobs, Build/sign/publish, the verify step and the Installer smoke test succeeded, and `v0.5.0` was published; `node scripts/verify-release.ts v0.5.0` also passes by hand.
### U-03: Many-records UI and performance · status: done
- [x] Seed many designs and favourites and fonts. Evidence: `src/adapters/manyRecords.testkit.ts` (`?pc=many-records`; 3 tests: valid, distinct, longest names, one damaged file).
- [x] Perf budgets. Evidence: `tests/perf/many-records.perf.test.tsx` (3 tests; red with a deliberately slow `readSaved`, green restored).
- [x] No-spill check at real widths. Evidence: `tests/e2e/many-records.spec.ts` (8 tests; red when `.design-card` is forced to 900 px, green restored).
- [x] Looked at screenshots (`test-results/many/designs-1300.png`, `fonts-360.png`): names wrap inside the cards, the damaged file shows its own Delete, long font names wrap. No app bug found, so no regression test was needed.
- Not covered: many icons (the three icon packs are fixed in size; own pictures are not listed on a screen).

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-03 | Busy-PC kit, 3 perf tests (measured 5/109/152 ms, budgets 25/500/600), 8 browser tests, both proven red then green. Kit flaw found and fixed on the way (it did not keep new saves). Review (inline): no blockers | this commit |
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-02 | `scripts/verify-release.ts` (tests first, red→green, two mutations caught, real releases pass), `scripts/smoke-installer.ps1` + `installer-smoke.yml` (run by hand on GitHub: all ok), both wired into `release.yml`. **Found:** the app window opens fine on GitHub's machine (title seen), so the built-app job's failure is WebDriver attaching to it, not the app. Review (inline): no blockers; nit: the release glue is unexercised until the next release | this commit |
| 2026-12-12 | Sonnet 5.5 (Phase B) | U-01 | Flaky: a release run failed on `a part change repaints within 50 ms` (median exactly 50.0). Cause: the test waited two screen refreshes, one of them idle. Now it measures to just after the next paint (both such tests); the 50 ms limit is unchanged. With 30 ms of extra work per change the old way read 50–56 ms (3 of 3 over), the new way 37, 37, 51 | this commit |
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-01 | `ci.yml` and the reworked `release.yml`. **Found on GitHub's machines:** the Rust job needs the fake spicetify built first; the Edge driver script's `Expand-Archive` fails on the runner (now a plain .NET unzip); the app window does not start in the built-app job (quarantined). Review (inline): no blockers | `2a0e3a1`… (see git log) |
