# 0020. Releases on GitHub and one-click self-updates

- Status: Accepted
- Date: 2026-12-11
- Decided by: the owner (chat, 2026-12-11: "make a release of the app (installation exe file in GitHub) from where I download it, make a new version for every new feature commit, and my app updates on start or tells me while I use it, I want to click the button, nothing else"). The technical shape is Claude's.
- Related: ADR-0002 (this one **narrows** it: "no installer polish, signing, auto-update" no longer holds; "no telemetry, accounts, sharing, gallery" still does), ADR-0008, ADR-0012, I-005 U-05, I-011

## Context
Until now the only way to run Theme Studio was a development build next to this repo. The owner wants an installed app: download an installer once, then
get every new feature by pressing one button inside the app. The repo is public (so GitHub's runners and releases cost nothing and need no account beyond the owner's).

## Decision
1. **Where:** GitHub Releases of `MiniLeksi/spotify-theme-studio`. Each release carries the installer (`Theme Studio_<version>_x64-setup.exe`), its signature (`.sig`) and `latest.json`.
2. **When, and which version:** a GitHub Actions workflow runs on every push to `main`. It reads the commit subjects since the newest `v*` tag
   (Conventional Commits, already the rule in CLAUDE.md §6): `type!:` or a `BREAKING CHANGE` body → **major**, any `feat` → **minor**, any `fix` or `perf` → **patch**.
   Commits that are only `docs`, `chore`, `test`, `refactor` or `build` make **no** release. The rule is the script `scripts/next-version.mjs` (unit-tested);
   the git **tags are the only record of the version** (nobody edits version numbers by hand; the workflow writes the number into the build, never back into git).
   A manual run of the workflow can force a version (that is how `v1.0.0` will be cut after the owner's sign-off).
3. **Safety:** the workflow runs `npm run check` before it builds. A red check publishes nothing.
4. **The update itself:** the app uses Tauri's official updater plugin (`tauri-plugin-updater` 2.14.1, MIT/Apache-2.0, same maintainers as Tauri).
   It looks at `https://github.com/MiniLeksi/spotify-theme-studio/releases/latest/download/latest.json` when the app starts and then every 6 hours while it is open.
   If a newer version exists, a banner says so with one **Update now** button (and **Later**). The button downloads, installs and reopens the app.
   Nothing is installed without that click.
5. **Signing:** Tauri refuses unsigned updates. A key pair is made once with `tauri signer generate`. The **public** key is in `tauri.conf.json`;
   the **private** key lives only in the repo's GitHub secret `TAURI_SIGNING_PRIVATE_KEY` and in a backup file in the owner's PC folder `%APPDATA%\ThemeStudio\keys\` (never in the repo).
   This is the update signature only. The installer itself is not Windows-code-signed (Windows SmartScreen may say "unknown publisher" the first time; documented in the how-to).
6. **Where the code lives:** the Rust side owns the plugin (`src-tauri`, two commands `check_for_update`, `install_update`); the page reaches them only through the `Adapters` seam (ADR-0016)
   with a fake for every test level. The banner shows plain words only (no version numbers beyond "new version", no technical errors).

## Alternatives considered
| Option | Why not |
|---|---|
| Owner downloads each new installer by hand | They asked for one-click updates |
| Check GitHub's API from the page and open the browser | Not one-click; the CSP and ADR-0016 also forbid the page from the network |
| Release only on version tags I create | The owner asked for a release for every new feature commit, with nothing for them to do |
| Commit the new version number back to `main` from CI | A second commit per release, loops, and conflicts with "one commit per unit" (ADR-0008); tags are enough |
| Windows code signing certificate | Costs money and an identity check; not needed for a personal tool (ADR-0002 spirit) |
| `electron-updater` or Squirrel style custom updater | Tauri's own plugin is the maintained, signed, tested path for this framework |

## Consequences
+ One download, then updates are one click. Every feature commit is installable minutes after it lands.
+ If a bad commit passes the checks, it still reaches the owner: the checks are the only gate. The previous installer stays on the Releases page, so going back is a download away.
− A build on GitHub's Windows runner takes roughly 15 to 25 minutes, so a new version appears that long after the push.
− The private signing key must never be lost: without it already-installed apps could not be updated again (a new key would mean a fresh install). The backup in `%APPDATA%\ThemeStudio\keys\` is the owner's copy; losing both means a one-time reinstall.
− SmartScreen warning on first install (no code-signing certificate).
− The installer's identifier stays `io.github.minileksi.themestudio` (it decides where the app's data lives and how updates match), so it must not change.
