---
done: false
---
# I-012: GitHub proves the app builds and works, on every push

- Status: todo (requested 2026-12-11, not started)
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
### U-01: Parallel CI workflow · status: todo
- [ ] Split `npm run check` / e2e / system / perf into jobs; measure each; rebalance; caches; release job `needs:` them all.
### U-02: Installer build tests · status: todo
- [ ] As in "Success looks like" (artifact names, JSON, signature check, silent install + start + uninstall).
### U-03: Many-records UI and performance · status: todo
- [ ] Seed many designs/favourites/fonts/icons; perf budgets in `tests/perf`; e2e no-spill check; look at screenshots.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
