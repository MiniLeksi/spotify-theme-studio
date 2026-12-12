# How to install Morphfy JS Atelier and keep it up to date

*How-to · for the owner · [ADR-0020](../adr/0020-releases-and-one-click-updates.md)*

## Install it (once)
1. Open the repo's **Releases** page: <https://github.com/MiniLeksi/spotify-theme-studio/releases/latest>.
2. Under **Assets**, click the file ending in `setup.exe` (named like `Morphfy.JS.Atelier_0.4.0_x64-setup.exe`).
3. Run it. Windows may say *"Windows protected your PC"* because the installer has no paid publisher certificate. Click **More info**, then **Run anyway**.
4. Morphfy JS Atelier installs just for you (no administrator question) and appears in the Start menu.

## Updates
- Every time Morphfy JS Atelier opens, and every 6 hours while it stays open, it looks for a newer version.
- When there is one, a bar appears at the top: **A new version of Morphfy JS Atelier is ready.** Click **Update now**. The app closes, installs and opens again by itself. Your designs are kept.
- **Later** hides the bar until you open the app again. Nothing is ever installed without your click.
- If the update fails, the bar says so in plain words and your current version keeps working. Try again later.

## When does a new version appear?
Automatically, a quarter of an hour or so after a new **feature** or **fix** lands on GitHub (changes that are only notes, tests or tidying make none).
Numbering: a new feature raises the middle number (`0.4.0` → `0.5.0`), a fix raises the last (`0.5.0` → `0.5.1`).
To make a specific version on purpose (for example `1.0.0` after you sign off): GitHub → **Actions** → **Release** → **Run workflow** → type the version.
Progress and errors are on the **Actions** tab. The release is only made when the checks are green.

## For Claude: how it works and how to look after it
| Piece | Where |
|---|---|
| Version rule | `scripts/next-version.ts` (tested in `tests/integration/next-version.test.ts`) |
| Pipeline | `.github/workflows/release.yml`: version job, then the parallel test jobs in `ci.yml`, then `tauri-action` builds the NSIS installer, signs it and uploads `latest.json` → `scripts/verify-release.ts` reads the release back and checks the files and the signature (a bad release is pulled back to a draft) → `installer-smoke.yml` installs, starts and uninstalls it on a clean machine |
| The app side | `src-tauri/src/updates.rs`, adapters `checkForUpdate` / `installUpdate`, banner in `src/ui/App.tsx` |
| Address the app asks | `plugins.updater.endpoints` in `src-tauri/tauri.conf.json` (`…/releases/latest/download/latest.json`) |
| Signing key | public half in `tauri.conf.json`; private half in the GitHub secret `TAURI_SIGNING_PRIVATE_KEY` and the owner's backup `%APPDATA%\ThemeStudio\keys\updater.key` (**never in the repo; never lose it**: without it installed apps cannot be updated again) |
| A local `npm run build` | needs `TAURI_SIGNING_PRIVATE_KEY` set to the key file's path and downloads the NSIS tool once; normally CI does the building |
| Test hook | `THEME_STUDIO_UPDATE_URL` points the app at a fake `latest.json` (`tests/system/update.spec.ts`) |

**Commit type matters:** a CI-only or tooling change typed `fix` or `feat` makes a release nobody needs (`v0.4.1` was one). Type those `build`, `test`, `docs` or `chore`.

The version number exists only as a git tag and inside each build; nothing writes it back into the repo. To go back to an older version, download its installer from the Releases page.
