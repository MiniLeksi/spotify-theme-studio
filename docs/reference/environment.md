# Reference: the owner's machine

*Reference · observed facts with dates. Update when something changes.*

| Item | Value | Observed |
|---|---|---|
| OS | Windows 10 Pro 10.0.19045 | 2026-12-10 |
| Shell | Windows PowerShell 5.1 (no `pwsh`, no `&&`) | 2026-12-10 |
| Project folder | `C:\Users\GLOBAL\Music\spotify customizer` (contains a space) | 2026-12-10 |
| Spotify | **Desktop build 1.3.13.2972** (file version of `%APPDATA%\Spotify\Spotify.exe`). `Get-AppxPackage *Spotify*` returns nothing: the Store build is gone `[observed]`. Spicetify v2.46.7's release notes list Windows support only up to Spotify 1.3.9, so this Spotify is newer than Spicetify officially supports `[doc]` | 2026-12-10 |
| Claude hooks | `.claude/settings.json` installed by the owner (identical to the template). Needs a Claude app restart after the Git install, or the hooks report "Git Bash wasn't found" and block shell commands | 2026-12-10 |
| Spicetify | **2.46.7** at `%LOCALAPPDATA%\spicetify\spicetify.exe` (on the user PATH; already-open shells need the full path). Config `%APPDATA%\spicetify\config-xpui.ini`, user themes `%APPDATA%\spicetify\Themes\`. `backup apply` done 2026-12-10. No Marketplace, no extensions. **Until 2026-12-12 it existed only in the Claude app's private storage** (see below); it was then copied to these real folders with the owner's OK `[observed]` | 2026-12-10 |
| WebView2 | installed | 2026-12-10 |
| Claude computer-use | **Spotify is blocked by policy** (no override). Real-Spotify checks use screenshots the owner pastes into the chat | 2026-12-10 |
| Git | 2.56.1.windows.2 (Git Bash at `C:\Program Files\Git\bin\bash.exe`, used by the Claude hooks) | 2026-12-10 |
| GitHub CLI | 2.106.1 | 2026-12-10 |
| Node.js / npm | v26.15.0 / 11.21.3 | 2026-12-10 |
| Rust | rustc / cargo 1.100.1, toolchain `stable-x86_64-pc-windows-msvc` | 2026-12-10 |
| Windows toasts | enabled for Windows PowerShell's app ID (used by `.claude/hooks/notify.ps1`) | 2026-12-10 |
| C++ build tools version | **VS 2022 Build Tools** (17.x) on purpose, although VS 2026 Build Tools (18.x, `Microsoft.VisualStudio.BuildTools`) exists: 2022 is what the Rust/Tauri toolchain is most widely tested against, and it's supported to 2032. Switch only if a tool requires it | 2026-12-10 |
| Python | **3.15.2** (newest), per user, `%LOCALAPPDATA%\Programs\Python\Python315\python.exe`; installed with winget with the owner's OK. The plain `python` command in an already-open shell still finds the Store shortcut. Used only for the logo drawings (`design/logo/`), which need `pillow`, `numpy`, `pypdfium2` in a temporary environment | 2026-12-12 |
| LaTeX | **MiKTeX 25.12** (newest), per user, `%LOCALAPPDATA%\Programs\MiKTeX`; winget, owner's OK. Run it from the Terminal panel so fetched packages land in the real folders. Extra package: `yfonts-t1` (smooth gothic lettering) | 2026-12-12 |
| GitHub | account `MiniLeksi`, signed in via `gh` (keyring, HTTPS). Remote: **public** https://github.com/MiniLeksi/spotify-theme-studio. Commit author: `MiniLeksi <88887789+MiniLeksi@users.noreply.github.com>` (repo-local git config) | 2026-12-10 |

## Project toolchain (chosen 2026-12-10, I-002 U-01; newest at the time per preference P7)

| Package | Version | Note |
|---|---|---|
| Tauri (CLI, JS API, Rust crate) | 2.13.0 | `tauri-build` 2.8.0, `tauri-plugin-log` 2.10 (debug builds only) |
| React / React DOM | 19.3.1 | |
| Vite / `@vitejs/plugin-react` | 8.4.2 / 6.3.1 | dev server on port 1420 (`strictPort`) |
| TypeScript | **6.0.3**, not 7.0.2 | `typescript-eslint` 8.75 supports TypeScript `<6.1` only, and TypeScript 7 is the new native compiler with a different API `[observed: npm peerDependencies]`. Move to 7 when typescript-eslint supports it |
| Vitest + `@vitest/coverage-v8` | 5.1.2 | projects `unit` and `integration`; jsdom 31.1 for React tests |
| ESLint / typescript-eslint / react-hooks plugin | 10.16 / 8.75 / 7.1.1 | `strictTypeChecked` + the layer rules as `no-restricted-imports` |
| Prettier | 3.10.2 | code only (`.prettierignore` skips prose) |
| Playwright (`@playwright/test`) | 1.65.2 | runs on the installed **Edge 158.0.4370.61** (`channel: 'msedge'`); no Playwright browser downloaded |
| WebdriverIO (`@wdio/*`) | 10.2.0 | cli, local-runner, mocha-framework, spec-reporter, globals |
| tauri-driver | **2.2.0** (newest stable; 3.0.0-alpha.1 skipped as a pre-release) | `cargo install tauri-driver --version 2.2.0 --locked` → `~/.cargo/bin`. Owner approved the download 2026-12-10 |
| Edge WebDriver (msedgedriver) | 158.0.4370.61 = WebView2 runtime version | fetched by `scripts/get-edgedriver.ps1` into `.tools/` (git-ignored); Microsoft-signed check. Owner approved 2026-12-10 |

npm 11 blocks package install scripts unless allowed. Left blocked on purpose: `edgedriver` and `geckodriver` (pulled in by WebdriverIO) would otherwise
download browser drivers on install, which the owner never approved and we don't need. `esbuild` works without its script.

## Shell gotchas (observed)

| Gotcha | What to do |
|---|---|
| Windows PowerShell 5.1 mangles a multi-line `git commit -m` message that contains double quotes (the text after the quote is passed as file names) | Write the message to a file in the scratchpad and use `git commit -F <file>` |
| `Set-Content -Encoding utf8` writes a byte-order mark (BOM) | Use `[IO.File]::WriteAllText` / the Edit tool for source files |
| The Bash tool strips backslashes in heredoc/sed edits of Windows paths | Use the Edit/Write tools or PowerShell for text with `\` |

## Paths the app touches

| Path | Purpose |
|---|---|
| `%APPDATA%\ThemeStudio\` | Saved themes + copied images (ours) |
| `%APPDATA%\spicetify\Themes\ThemeStudio\` | Generated `color.ini` + `user.css` (ours, regenerated on every apply) |
| `%APPDATA%\Spotify\` | Spotify desktop install (Spicetify patches it; we never touch it directly) |
| `%LOCALAPPDATA%\spicetify\` | Spicetify program files |

## The Claude app has its own private AppData `[observed]` 2026-12-12
New folders that programs started by Claude's tools create under `%APPDATA%` / `%LOCALAPPDATA%` are kept in
`%LOCALAPPDATA%\Packages\Claude_pzs8sxrjxfjjc\LocalCache\`. Tool calls see them merged over the real folders; the owner's own
programs (the installed Morphfy JS Atelier, their terminal) do not. That is why the app once said Spicetify was missing although tool
calls found it.
- Run anything that reads or changes Spicetify or other AppData files **in the Terminal panel** (`run_in_terminal`), and start app
  copies meant for the owner there too.
- The private copies of Spicetify still exist and still win for tool calls, so a tool call may show old data.

## WebView2 and the eyedropper
WebView2 157 and 158 broke the eyedropper of colour pickers ([5810](https://github.com/MicrosoftEdge/WebView2Feedback/issues/5810), [5825](https://github.com/MicrosoftEdge/WebView2Feedback/issues/5825); Microsoft says 159 carries a fix) `[doc]`. On the owner's PC (158.0.4370.61, 2026-12-13) turning off `msWebView2EnableMinimalWindow` in `tauri.conf.json` fixes it `[observed]`. The line can go once `tests/system/eyedropper.spec.ts` passes without it.
