# Reference: the owner's machine

*Reference · observed facts with dates. Update when something changes.*

| Item | Value | Observed |
|---|---|---|
| OS | Windows 10 Pro 10.0.19045 | 2026-12-10 |
| Shell | Windows PowerShell 5.1 (no `pwsh`, no `&&`) | 2026-12-10 |
| Project folder | `C:\Users\GLOBAL\Music\spotify customizer` (contains a space) | 2026-12-10 |
| Spotify | **Desktop build 1.3.13.2972** (file version of `%APPDATA%\Spotify\Spotify.exe`). `Get-AppxPackage *Spotify*` returns nothing: the Store build is gone `[observed]`. Spicetify v2.46.7's release notes list Windows support only up to Spotify 1.3.9, so this Spotify is newer than Spicetify officially supports `[doc]` | 2026-12-10 |
| Claude hooks | `.claude/settings.json` installed by the owner (identical to the template). Needs a Claude app restart after the Git install, or the hooks report "Git Bash wasn't found" and block shell commands | 2026-12-10 |
| Spicetify | **2.46.7** at `%LOCALAPPDATA%\spicetify\spicetify.exe` (on the user PATH; already-open shells need the full path). Config `%APPDATA%\spicetify\config-xpui.ini`, user themes `%APPDATA%\spicetify\Themes\`. `backup apply` done 2026-12-10. No Marketplace, no extensions | 2026-12-10 |
| WebView2 | installed | 2026-12-10 |
| Claude computer-use | **Spotify is blocked by policy** (no override). Real-Spotify checks use screenshots the owner pastes into the chat | 2026-12-10 |
| Git | 2.56.1.windows.2 (Git Bash at `C:\Program Files\Git\bin\bash.exe`, used by the Claude hooks) | 2026-12-10 |
| GitHub CLI | 2.106.1 | 2026-12-10 |
| Node.js / npm | v26.15.0 / 11.21.3 | 2026-12-10 |
| Rust | rustc / cargo 1.100.1, toolchain `stable-x86_64-pc-windows-msvc` | 2026-12-10 |
| Windows toasts | enabled for Windows PowerShell's app ID (used by `.claude/hooks/notify.ps1`) | 2026-12-10 |
| C++ build tools version | **VS 2022 Build Tools** (17.x) on purpose, although VS 2026 Build Tools (18.x, `Microsoft.VisualStudio.BuildTools`) exists: 2022 is what the Rust/Tauri toolchain is most widely tested against, and it's supported to 2032. Switch only if a tool requires it | 2026-12-10 |
| GitHub | account `MiniLeksi`, signed in via `gh` (keyring, HTTPS). Remote: **public** https://github.com/MiniLeksi/spotify-theme-studio. Commit author: `MiniLeksi <88887789+MiniLeksi@users.noreply.github.com>` (repo-local git config) | 2026-12-10 |

## Paths the app touches

| Path | Purpose |
|---|---|
| `%APPDATA%\ThemeStudio\` | Saved themes + copied images (ours) |
| `%APPDATA%\spicetify\Themes\ThemeStudio\` | Generated `color.ini` + `user.css` (ours, regenerated on every apply) |
| `%APPDATA%\Spotify\` | Spotify desktop install (Spicetify patches it; we never touch it directly) |
| `%LOCALAPPDATA%\spicetify\` | Spicetify program files |
