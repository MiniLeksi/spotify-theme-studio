# App settings (Theme Studio's own look)

Settings change **Theme Studio's window only**. They never touch the owner's Spotify design or the theme file. Code: `src/ui/appSettings.ts`, screen `src/ui/screens/Settings.tsx`.

## What can be chosen
| Setting | Choices | Default |
|---|---|---|
| App theme | Mixing desk, Crypt, Midnight chapel, Blood moon, Graveyard fog (the last four are gothic) | Mixing desk |
| Text size | Small (×0.9), Medium (×1), Large (×1.2) | Medium |
| App font | Figtree, Segoe UI, Palatino, Consolas | Figtree |
| Welcome | on / off: the "Hi Johnny" greeting when the app opens | on |

The Spotify preview does not follow the text size: it stands for Spotify, not for the app.

## The welcome
`src/ui/Welcome.tsx`: "Hi Johnny" in glowing Playfair Display with eight blood drips. It floats over the app and **lets clicks through**; any click or key press (or 4.5 s) ends it. The glow follows the app theme's `--glow`. With "reduce motion" nothing moves: the glow is static and the drips hang at full length. It is drawn only when the window has its own title bar (`App window=…`).

## How it works `[observed]`
- A choice becomes CSS variables on `<html>` (`--desk-*`, `--desk-text`, `--desk-muted`, `--glow`, `--text-scale`, `--text`); every size in `app.css` is `calc(Npx * var(--text-scale))`.
- It is remembered in the window's own `localStorage` under `theme-studio.settings` (no file, no PC access). Anything missing or damaged falls back to the default for that field.
- Readability: every theme's text is ≥ 7:1 and muted text ≥ 4.5:1 on all four backgrounds (`appSettings.test.ts`).

## Tests
`appSettings.test.ts` (themes, variables, saving), `App.settings.test.tsx` (the screen), `tests/e2e/responsive.spec.ts` (Settings and large text fit from 320 to 1440 px; choice survives a reload).
