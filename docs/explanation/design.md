# Design: Theme Studio

*Explanation · agreed with the owner 2026-12-10 · decisions live in [`../adr/`](../adr/README.md)*

## What it is

A small Windows app that restyles the Spotify desktop app. You make a theme in one of three ways:

1. **Template**: one of about 8 ready-made looks.
2. **One colour**: pick a colour and the app builds a full, readable scheme from it.
3. **Photo**: drop in a photo. The app pulls its main colours and builds a scheme. Optionally the photo
   itself is shown behind Spotify, blurred and dimmed.

You see the result on a Spotify look-alike preview. **Apply** pushes it into real Spotify through
Spicetify, and Spotify restarts with the new look. Themes can be saved, renamed and deleted.

## The screen

```
 ┌───────────────────────── Theme Studio window ─────────────────────────┐
 │ [Templates] [One colour] [Photo] [My themes]                          │
 │ ┌──────────────┐  ┌──────────────────────────────┐  ┌──────────────┐  │
 │ │ source panel │  │   LIVE PREVIEW (Spotify      │  │ fine-tune    │  │
 │ │ - gallery    │  │   look-alike: sidebar, home, │  │ - colour     │  │
 │ │ - colour     │  │   playlist, player bar)      │  │   swatches   │  │
 │ │   wheel      │  │                              │  │ - dark/light │  │
 │ │ - drop photo │  │                              │  │ - wallpaper  │  │
 │ │              │  │                              │  │   blur / dim │  │
 │ └──────────────┘  └──────────────────────────────┘  │ - readability│  │
 │                                                     └──────────────┘  │
 │  status: Spotify ✓  Spicetify ✓        [Save theme]  [Apply to Spotify]│
 └───────────────────────────────────────────────────────────────────────┘
```

## The three sources in detail

**Templates.** Each built-in is a seed colour plus a mode, run through the same generator as
"One colour", so all templates feel consistent: *Midnight* (deep blue), *Ember* (orange-red),
*Moss* (green), *Sakura* (pink), *Ocean* (teal), *Lilac* (purple), *Graphite* (neutral), *Paper* (light).

**One colour.** Backgrounds become very dark versions of the colour, cards a step lighter, and text
near-white with a hint of the hue. Buttons and the progress bar use the colour itself, adjusted
so they stay readable.

**Photo.** The app extracts 5–6 main colours. The most vivid colour that covers a decent share of the photo becomes the
accent, and backgrounds come from the dominant colour. The extracted swatches are shown, and clicking one makes it
the accent. Optional wallpaper mode puts the photo behind translucent panels, with blur and dim sliders.

## Non-goals

- Following the current song's album art live. That's a possible v2, as a Spicetify extension.
- Microsoft Store Spotify, macOS/Linux, phones.
- Installer, code signing, auto-update, sharing or a theme gallery ([ADR-0002](../adr/0002-personal-tool-scope.md)).
- Changing Spotify's layout, fonts or icons. Colours and wallpaper only.

## Milestones → intents

| Milestone | Intent | Done when |
|---|---|---|
| M0 Unblock + spike | [I-001](../../intents/I-001-foundation-and-spike.md) | A hand-made test theme visibly recolours every main Spotify screen |
| M1 One colour end-to-end | [I-002](../../intents/I-002-one-colour-theme.md) | Pick colour → Apply → Spotify restarts in that colour |
| M2 Templates + My themes | [I-003](../../intents/I-003-templates-and-saved-themes.md) | Switch between saved themes in two clicks |
| M3 Photo | [I-004](../../intents/I-004-photo-theme.md) | Drop photo → readable matching theme, wallpaper toggle works |
| M4 Safety & polish | [I-005](../../intents/I-005-safety-and-recovery.md) | Update banner + Restore work; plain-language errors |

## Steelmanned alternative (not chosen)

*A panel inside Spotify (a Spicetify extension)* would give a live preview on the real UI with no restarts, and would make
album-art following almost free. It lost because the owner asked for a separate program, and because it depends
on Spicetify's in-app API. The theme JSON is designed so this can be added later without changes.
