# Architecture

*Explanation · status: built in Phase A (`v0.1.0`, 2026-12-11); every layer below exists and is tested. Update this page whenever a boundary moves.
Exact function signatures: [engine-api.md](../reference/engine-api.md). The seam decisions: [ADR-0016](../adr/0016-adapters-seam-and-fake-pcs.md), [ADR-0018](../adr/0018-spotify-hooks-from-recorded-fixtures.md).*

## Big picture

```
┌──────────────────────── Morphfy JS Atelier (Tauri 2 app) ────────────────────────┐
│                                                                             │
│  React UI (src/ui)                                                          │
│    screens, preview mock, controls  ──uses──►  engine (src/engine)          │
│                     │                           pure TypeScript, no I/O:    │
│                     │                           colour maths, scheme gen,   │
│                     │                           photo extraction, contrast, │
│                     │                           theme schema, CSS/INI render│
│                     ▼                                                       │
│  adapters (src/adapters)  ── thin TS wrappers over Tauri commands ──┐       │
│                                                                     │ IPC   │
│  Rust shell (src-tauri)  ◄──────────────────────────────────────────┘       │
│    commands: read/write theme files, run spicetify.exe, read versions      │
└─────────────────────────────────────┬───────────────────────────────────────┘
                                      │ files + process
          %APPDATA%\ThemeStudio\themes\*.json      (saved themes)
          %APPDATA%\spicetify\Themes\ThemeStudio\  (color.ini, user.css)
          spicetify.exe config / apply / restore  ──►  Spotify desktop app
```

## Module rules (dependency direction only goes ↓)

| Layer | May import | Must not import | Why |
|---|---|---|---|
| `src/ui` | engine, adapters | Tauri APIs directly | UI stays testable with fake adapters |
| `src/adapters` | `@tauri-apps/api`, engine types | React | One seam to fake in tests |
| `src/engine` | nothing outside itself | React, Tauri, `fetch`, `fs` | Pure, deterministic, unit-tested to the hilt |
| `src-tauri` | Rust std, Tauri plugins | business logic | Rust is glue; logic lives in TS (ADR-0004) |

## Key flows

**Apply:** UI → `engine.renderSpicetifyTheme(theme)` → `{ colorIni, userCss }` → adapter `applyTheme()` →
Rust writes both files atomically (temp file + rename) → runs `spicetify config current_theme ThemeStudio color_scheme <id>`
→ `spicetify apply` (or `spicetify backup apply` when Spicetify asks for it after a Spotify update) → returns `{ ok }` or a typed error → UI shows a plain-language message.

**Photo** (engine built; the screen is I-004 U-03/U-04): UI reads the file → canvas downscale (~128 px) → `engine.extractPalette(pixels)` → swatches →
`engine.schemeFromPhoto(swatches, choices)` → contrast enforcement → preview. Wallpaper: UI re-encodes the photo
as JPEG ≤1920 px → data URI → `engine.renderSpicetifyTheme` embeds it in `user.css`.

**Update detection** (planned, I-005 U-01; not built yet): on launch the adapter reads Spotify's version. If it differs from the version stored at last apply,
the UI shows a "Spotify updated — re-apply" banner.

## Test seams (ADR-0012)

The upper test levels run without the owner's Spotify. The Rust shell reads two optional environment variables:
`THEME_STUDIO_SPICETIFY_BIN` (use this executable instead of the real `spicetify`) and `THEME_STUDIO_DATA_DIR` (one
folder that stands in for both `%APPDATA%` and `%LOCALAPPDATA%`: designs, the Spicetify theme folder and "Spotify" all move there).
The Rust modules take their folders and the Spicetify path as arguments; only `commands.rs` reads the environment. Integration and system tests point them at a fake spicetify
and a temp dir. The UI gets its adapters through one injection point (`src/adapters/index.ts`), so Playwright e2e runs swap in
`src/adapters/fake.ts` (`?pc=…` in the page address picks a broken PC to pretend to be). `main.tsx` creates the adapters once and hands them to `<App>`. See `docs/reference/testing.md` §4.

## Error model

Adapters never throw raw strings. They return `Result<T, AppError>`, where `AppError.kind` is one of:
`spicetify-missing`, `spotify-store-version`, `spotify-running-locked`, `apply-failed`, `file-io`, `unknown`.
Each kind maps to one plain-language message and one suggested action in `src/ui/messages.ts`.
