# 0001. Build on Spicetify; never patch Spotify directly

- Status: Accepted
- Date: 2026-12-10
- Decided by: owner
- Related: intents/I-001, I-002

## Context
Spotify desktop is a Chromium-based app whose UI ships as `xpui.spa`, a zip of HTML/CSS/JS `[prior]`. Recolouring it means
patching those files, and every Spotify update undoes the patch `[doc: Windows Central, spicetify FAQ]`.
Spicetify is a maintained open-source CLI that does exactly this patching, with releases through 2026 `[doc: Chocolatey 2.45.0, Sep 2026]`.

## Decision
Theme Studio generates Spicetify themes (`color.ini` + `user.css`) and applies them only by calling the `spicetify` CLI.
Theme Studio never reads or writes Spotify's own files.

## Alternatives considered
| Option | Why not |
|---|---|
| Own patcher (unzip/patch `xpui.spa`) | We'd own the most fragile, update-sensitive layer forever |
| Panel inside Spotify (Spicetify extension) | Owner wants a separate program. Kept as a possible v2 (album-art mode) |
| Hybrid app + extension | About 1.5× the work, for benefits v1 doesn't need |

## Consequences
+ Patching breakage is Spicetify's problem, and its community fixes it quickly.
− We depend on Spicetify's CLI flags and `color.ini` format. Mitigated by keeping all Spicetify calls in one adapter (`src/adapters/spicetify.ts` + `src-tauri/src/commands/spicetify.rs`).
− The Microsoft Store Spotify build isn't supported (risk R5).
Revisit if Spicetify is abandoned for more than 3 months.
