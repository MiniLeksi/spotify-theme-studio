# Reference: theme file format

*Reference · version 1 · source of truth in code: `src/engine/theme.ts` (schema + validator). Keep both in sync.*

Saved at `%APPDATA%\ThemeStudio\themes\<id>.json`. UTF-8, pretty-printed, one theme per file.
Photos used by a theme are copied to `%APPDATA%\ThemeStudio\images\<sha256>.jpg`, so a theme survives the
original photo being moved or deleted.

```jsonc
{
  "schemaVersion": 1,
  "id": "midnight-7f3a",            // kebab-case slug + 4 hex chars, also the color.ini section name
  "name": "Midnight",               // shown in the UI, 1–40 chars
  "builtIn": false,                 // true only for shipped templates (never written to disk)
  "source": {
    "kind": "template" | "colour" | "photo",
    "seed": "#3a5bd9",              // colour + template: the seed colour
    "image": "images/ab12….jpg",    // photo only: path relative to %APPDATA%\ThemeStudio
    "accentIndex": 2                // photo only: which extracted swatch is the accent (user override)
  },
  "mode": "dark" | "light",
  "colours": {                      // every key required, every value "#rrggbb"; see colour-roles.md
    "text": "#…", "subtext": "#…", "main": "#…", "main-elevated": "#…",
    "highlight": "#…", "highlight-elevated": "#…", "sidebar": "#…", "player": "#…",
    "card": "#…", "shadow": "#…", "selected-row": "#…", "button": "#…",
    "button-active": "#…", "button-disabled": "#…", "tab-active": "#…",
    "notification": "#…", "notification-error": "#…", "misc": "#…"
  },
  "wallpaper": {                    // optional; photo themes only
    "enabled": true,
    "blur": 24,                     // px, 0–64
    "dim": 0.55                     // 0–0.9, opacity of the dark overlay
  },
  "adjustments": ["subtext lightened for readability"],  // filled by the engine, shown in UI
  "createdAt": "2026-12-10T12:00:00Z",
  "updatedAt": "2026-12-10T12:00:00Z"
}
```

## Rules

- Unknown fields are preserved on save (forward compatibility).
- A file that fails validation is **not deleted**. It's listed as "damaged" in My themes, with a Delete button.
- `schemaVersion` bumps only for breaking changes, and need a migration function in `src/engine/theme.ts` plus an ADR.
