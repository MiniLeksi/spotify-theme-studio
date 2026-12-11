---
done: false
---
# I-011: Download Theme Studio once, then update it with one click

- Status: in progress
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

### U-02: The app checks for updates and installs one on a click · status: todo
- [ ] Rust: updater plugin, `check_for_update` and `install_update` commands; public key and endpoint in `tauri.conf.json`; installer artifacts signed.
- [ ] Adapters: `checkForUpdate`, `installUpdate` with a fake (`?pc=update-ready`), Tauri adapter, tests.
- [ ] UI: banner with **Update now** / **Later**; checked at start and every 6 hours; plain words; works while designing without losing work.
- [ ] System test in the real app with a local fake update address (no update / update offered / bad download shows a friendly message).

### U-03: The release pipeline · status: todo
- [ ] Signing key made; secret set; backup copy in `%APPDATA%\ThemeStudio\keys\`.
- [ ] `.github/workflows/release.yml`: check → next version → build → signed release with `latest.json`.
- [ ] How-to `docs/how-to/release-and-update.md`, README download section, CLAUDE.md §6 milestone-tag line.

### U-04: First release proven · status: todo
- [ ] A real release exists with the installer, its signature and a valid `latest.json`; the workflow's second run (no feat) makes no release.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-01 | ADR-0020 and the version rule. **Decision:** tags are the only record of the version (no commit-back from CI); milestone tags `v0.4.0`/`v0.5.0` are not made by hand, the first pipeline release (`v0.4.0`, M4 and M5 content) is the milestone. Review (inline): no blockers | this commit |
