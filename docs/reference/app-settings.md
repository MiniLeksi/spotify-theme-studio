# App settings (Morphfy JS Atelier's own look)

Settings change **Morphfy JS Atelier's window only**. They never touch the owner's Spotify design or the theme file. Code: `src/ui/appSettings.ts`, screen `src/ui/screens/Settings.tsx`.

## What can be chosen
| Setting | Choices | Default |
|---|---|---|
| App theme | Mixing desk, Crypt, Midnight chapel, Blood moon, Graveyard fog (the last four are gothic) | Mixing desk |
| Text size | Small (×0.9), Medium (×1), Large (×1.2) | Medium |
| App font | Figtree, Segoe UI, Palatino, Consolas | Figtree |
| Sounds | on / off: the duck quack and surprise sounds | on |
| Welcome | on / off: the greeting when the app opens | on |
| What should the app call you? | the name in the greeting, up to 24 letters; empty greets with just "Welcome". "Back to the original look" keeps it | Johnny |

The Spotify preview does not follow the text size: it stands for Spotify, not for the app.

## The layout
The Settings page shows one **panel** (a rounded card with a title) per setting, side by side and wrapping on a narrow window: App theme, Text size, Zoom, Button in Spotify, App font, Welcome and sounds. The choices inside a panel stand one under the other, except the app themes: that panel is twice as wide, with the themes in two columns, so all show without scrolling. Text size sits above Welcome and sounds in one column. "Back to the original look" sits under the panels. (Changed on 2026-12-12, I-015 U-07 and U-09.)

## Button in Spotify
Not a stored setting: it is on when the extension file is in Spicetify's `Extensions` folder. **Add** and **Remove** restart Spotify
([how-to](../how-to/use-the-spotify-button.md), [ADR-0025](../adr/0025-theme-studio-button-and-waiting-helper.md)).

## The welcome
`src/ui/Welcome.tsx`: "Welcome <name>" with "to Morphfy JS Atelier" smaller under it, over a soft fade of the theme's darkest colour, in the theme's text colours. The lettering is Ballet (greeting) and Pinyon Script (app name), both bundled with the app and free to use (OFL). It floats over the app and **lets clicks through**; any click or key press (or 4.5 s) ends it. With "reduce motion" it does not animate. It is drawn only when the window has its own title bar (`App window=…`).

## Sounds
`src/ui/sounds.ts`: every sound is a small recipe of tones played with Web Audio (no files, no licences): **duck quack** (when Apply is pressed) and six surprises: boing, slide whistle, bubble pop, sad trombone, rubber squeak, magic chime. Rules: quiet (master volume 0.35), each under 1.5 s, silent until the first click or key press, a surprise only on ~1 in 8 ordinary actions (picking a colour, dark/light, Keep change, Settings) and never twice within 8 s, and the Sounds switch mutes everything. The sound itself is `[inferred]` to sound right until the owner listens.

## How it works `[observed]`
- A choice becomes CSS variables on `<html>` (`--desk-*`, `--desk-text`, `--desk-muted`, `--glow`, `--text-scale`, `--text`); every size in `app.css` is `calc(Npx * var(--text-scale))`.
- It is remembered in the window's own `localStorage` under `theme-studio.settings` (no file, no PC access). Anything missing or damaged falls back to the default for that field.
- Readability: every theme's text is ≥ 7:1 and muted text ≥ 4.5:1 on all four backgrounds (`appSettings.test.ts`).

## Tests
`appSettings.test.ts` (themes, variables, saving), `App.settings.test.tsx` (the screen), `tests/e2e/responsive.spec.ts` (Settings and large text fit from 320 to 1440 px; choice survives a reload).

Six app themes (Tokyo Night, Circuito, Sunset, Blue Hour, Deep Navy, Jellyfish) come from the owner's palettes and have a fade behind the window; their cards cover 72 % of it (`CARD_COVER`).
