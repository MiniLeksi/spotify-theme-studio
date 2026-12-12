# Design: Morphfy JS Atelier

*Explanation · agreed with the owner 2026-12-10, **widened the same day to a design control panel** ([ADR-0014](../adr/0014-design-control-panel.md)) · decisions live in [`../adr/`](../adr/README.md)*

## What it is

A Windows app that works as a **design control panel for the Spotify desktop app**. You start a design in one of three ways:

1. **Template**: a ready-made full design (colours, fonts, shapes, icons).
2. **One colour**: pick a colour and the app builds a full, readable colour scheme from it.
3. **Photo**: drop in a photo. The app pulls its main colours and builds a scheme. Optionally the photo
   itself is shown behind Spotify, blurred, darkened and filtered.

Then you **fine-tune any part**: click a part in the Spotify preview (song titles, artist names, headings, library items, buttons,
the player bar, settings text, lyrics, menus…) and change its font, size, weight, colour, corner roundness, spacing, borders, shadows and glow.
You can swap Spotify's icons and logo too. **Apply** pushes the design into real Spotify through Spicetify, and Spotify restarts with the new look.

## The screen (sketch; the look itself is chosen from the prototypes in `prototypes/`)

```
 ┌───────────────────────────── Morphfy JS Atelier window ─────────────────────────────┐
 │ [Templates] [One colour] [Photo] [Editor] [Icons] [My designs]                 │
 │ ┌─────────────┐ ┌──────────────────────────────────────┐ ┌──────────────────┐  │
 │ │ source /    │ │   LIVE PREVIEW (Spotify look-alike)  │ │ INSPECTOR        │  │
 │ │ part list   │ │   click any part to select it        │ │ selected part:   │  │
 │ │             │ │                                      │ │  font, size,     │  │
 │ │             │ │   [Original | Current | Change]      │ │  weight, colour, │  │
 │ │             │ │   compare toggle                     │ │  corners, space, │  │
 │ │             │ │                                      │ │  border, shadow  │  │
 │ └─────────────┘ └──────────────────────────────────────┘ └──────────────────┘  │
 │  status: Spotify ✓  Spicetify ✓              [Save design]  [Apply to Spotify] │
 └───────────────────────────────────────────────────────────────────────────────┘
```

## The pieces in detail

**Templates.** Built-in full designs (*Midnight*, *Ember*, *Moss*, *Sakura*, *Ocean*, *Lilac*, *Graphite*, *Paper* and more), each built on the same
generator as "One colour" so colours stay readable. A template can be applied whole or in layers (only colours, only fonts and shapes, only icons).
You can edit a template, save your own, switch a template off for chosen parts, and **copy one part's style from template A into template B**:
the part from A is shown next to yours before you accept.

**One colour.** Backgrounds become dark versions of the colour, cards a step lighter, text near-white with a hint of the hue.
Buttons and the progress bar use the colour itself, adjusted so they stay readable.

**Photo.** The app extracts 5–6 main colours. The most vivid colour that covers a decent share of the photo becomes the accent;
backgrounds come from the dominant colour. Clicking a swatch makes it the accent. Wallpaper mode puts the photo behind translucent panels,
with blur, darken and filter controls (the filter choices come from prototype 3).

**Part editor.** A fixed catalogue of named parts. Each part lists what can change: font, size, weight, colour, corner roundness, spacing/row height,
borders, shadows, glow. Text colours are re-checked for readability.

**Fonts.** About 20 free fonts come with the app, plus fonts installed on Windows, plus any Google font, searched and downloaded inside the app.

**Icons and logo.** Built-in icon packs restyle all buttons at once; any single icon (play, heart, shuffle, the Spotify logo…) can be replaced by an upload
or by a search in a free online icon library. The desktop shortcut icon can be changed too. Spotify's own program file is never touched, so the running
window's icon is changed only as far as Windows allows through the shortcut.

**Compare view.** While editing: original Spotify | the current version | the change being made, side by side or as a toggle.

## Non-goals

- Following the current song's album art live. That's a possible later version, as a Spicetify extension.
- Microsoft Store Spotify, macOS/Linux, phones.
- Installer polish, code signing, auto-update, sharing or a public theme gallery ([ADR-0002](../adr/0002-personal-tool-scope.md)).
- Changing Spotify's **layout** (moving or adding panels) or its behaviour. Styling only: colours, wallpaper, fonts, shapes, icons.
- Modifying Spotify's files. Everything goes through Spicetify ([ADR-0001](../adr/0001-build-on-spicetify.md)).

## Milestones → intents

| Milestone | Tag | Intent | Done when |
|---|---|---|---|
| M0 Unblock + spike | — | [I-001](../../intents/I-001-foundation-and-spike.md) | ✅ A test theme recolours every main Spotify screen; wallpaper works |
| M1 One colour end-to-end | v0.1.0 | [I-002](../../intents/I-002-one-colour-theme.md) | Pick colour → Apply → Spotify restarts in that colour |
| M2 Part editor | v0.2.0 | [I-006](../../intents/I-006-part-editor.md) | Click a part, change its font/size/shape, see the compare view, apply it |
| M3 Templates + My designs | v0.3.0 | [I-003](../../intents/I-003-templates-and-saved-themes.md) | Apply, edit, save, mix templates; copy a part from A to B |
| M4 Photo | v0.4.0 | [I-004](../../intents/I-004-photo-theme.md) | Drop photo → readable matching design; wallpaper with filters |
| M5 Icons and logo | v0.5.0 | [I-007](../../intents/I-007-icons-and-logo.md) | Swap icons and logo from packs, uploads or search; shortcut icon |
| M6 Safety & polish | v1.0.0 | [I-005](../../intents/I-005-safety-and-recovery.md) | Update banner + Restore work; plain-language errors; installed app |

## Steelmanned alternative (not chosen)

*A panel inside Spotify (a Spicetify extension)* would give a live preview on the real UI with no restarts, and true point-and-click on any element.
It lost twice: the owner asked for a separate program, and chose clicking in the app's preview over clicking inside Spotify (more robust across
Spotify updates). The design file is built so an in-Spotify companion can be added later without format changes.
