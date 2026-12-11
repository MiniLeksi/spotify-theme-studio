---
done: true
---
# I-011: Download Theme Studio once, then update it with one click

- Status: done (2026-12-11)
- Milestone: M6 (replaces the hand-built installer step of I-005 U-05) · Phase: B (Sonnet)
- Related ADRs: ADR-0020 (decision), ADR-0002 (narrowed by it), ADR-0016 (adapters seam)

## Intent
The owner (2026-12-11) wants the installer as a download on GitHub, a new version made automatically for every new feature commit, and the installed app to offer the update by itself, on start and while open, with one button and nothing else to do.

## Success looks like
- The Releases page of the repo has `Theme Studio_<version>_x64-setup.exe`; the README says where to click.
- A feature commit pushed to `main` makes a new release by itself (docs-only commits do not); a red check makes none.
- The installed app shows "A new version is ready" with **Update now** on start and every 6 hours; one click installs and reopens it.

## Out of scope
- A Windows code-signing certificate (SmartScreen may warn once), other platforms, release channels, rollbacks inside the app.

## Units

### U-01: The rule for new versions · status: done
- [x] ADR-0020 written and indexed. Evidence: `docs/adr/0020-releases-and-one-click-updates.md`, `docs/adr/README.md`.
- [x] `scripts/next-version.ts` decides the next version from commit subjects (feat → minor, fix/perf → patch, `!`/BREAKING → major, the rest → none) and writes plain release notes. Evidence: `tests/integration/next-version.test.ts` (23 tests; two mutations of the rule made 1 and 4 tests fail).

### U-02: The app checks for updates and installs one on a click · status: done
- [x] Rust: `tauri-plugin-updater` 2.14.1 (newest stable, checked 2026-12-11), `updates.rs` with `check_for_update` and `install_update`; public key and endpoint in `tauri.conf.json`; `createUpdaterArtifacts` on; NSIS per-user install. Evidence: `updates::tests` (4), `error::tests::every_kind_has_the_name_the_ui_expects`.
- [x] Adapters: `checkForUpdate`, `installUpdate`, fake with `publishUpdate` and `?pc=update-ready`, Tauri adapter. Evidence: `fake.test.ts`, `tauri.test.ts` (incl. never-throws list), `index.test.ts`.
- [x] UI: banner with **Update now** / **Later**; checked at start and every 6 hours (silent on failure); a failure shows the plain `update-failed` message and can be retried. Evidence: `App.appUpdate.test.tsx` (7; breaking the 6-hour period and the Later rule each made one fail), e2e `app-update.spec.ts` (3).
- [x] System test in the real app with a local fake update address: newer version → banner → click → the unsigned file is refused with plain words, the app keeps running; not newer → no banner. Evidence: `tests/system/update.spec.ts` (2).

### U-03: The release pipeline · status: done
- [x] Signing key made, backup copy in `%APPDATA%\ThemeStudio\keys\updater.key`; public half in `tauri.conf.json`.
- [x] The private half set as the GitHub secret `TAURI_SIGNING_PRIVATE_KEY` (owner allowed the command, 2026-12-11 18:47 UTC).
- [x] `.github/workflows/release.yml`: version → `npm run check` → `tauri-action` build, sign and publish → final step fails if the installer, `.sig` or `latest.json` is missing. Evidence so far: the file parses (js-yaml) and its version step was run locally in bash (release=true, version=0.4.0, notes; a forced `1.0.0` accepted, `abc` refused). The real runs: U-04.
- [x] How-to `docs/how-to/release-and-update.md`, README Install section, CLAUDE.md §6 versions-and-tags line.

### U-04: First release proven · status: done
- [x] A real release exists with the installer, its signature and a valid `latest.json`. Evidence: `v0.4.0` (2026-12-11 19:01 UTC) and `v0.4.1` (20:23 UTC) on the Releases page, each with `Theme.Studio_<v>_x64-setup.exe`, `.sig`, `latest.json` (`latest.json` served from `releases/latest/download/` says 0.4.1, platforms `windows-x86_64` and `windows-x86_64-nsis`).
- [x] A push with no feature or fix makes no release. Evidence: the `build(build)` push (run 48862662877) ended with "Build, sign and publish" skipped.
- [x] **Seen with real eyes:** Claude installed `v0.4.0` on the owner's PC (their request); the owner pressed Update now and it worked. Evidence: Windows installed-apps entry and the program file both say 0.4.1, and the app had been restarted by the updater (process start 22:39, 2026-12-11).

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-03, U-04 | First pipeline run failed on a clean runner (version stamp rewrote `tauri.conf.json` before the formatter check): fixed, stamp now after the tests. After the secret was set the pipeline made `v0.4.0` and `v0.4.1`. **Lesson:** a CI-only change typed `fix` still makes a release (`v0.4.1` was one): type CI/build-only changes `build`. Review (inline): no blockers | `dbcf152` `fca1975` `ab81a51` |
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-02 | Updater plugin, two Rust commands, adapters + fake, banner. **Decisions:** the page never touches the plugin (our own two commands, so no extra permission for the page); an install re-checks first instead of caching an `Update`; a failed look is silent; `Later` lasts until the app is reopened; `THEME_STUDIO_UPDATE_URL` redirects the check for the system test only (signature still required) and the system-test build alone allows plain http. **Found:** one e2e test measured a half-loaded page after a file change (flaky): now waits for the page. Review (inline): no blockers | this commit |
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-01 | ADR-0020 and the version rule. **Decision:** tags are the only record of the version (no commit-back from CI); milestone tags `v0.4.0`/`v0.5.0` are not made by hand, the first pipeline release (`v0.4.0`, M4 and M5 content) is the milestone. Review (inline): no blockers | this commit |
