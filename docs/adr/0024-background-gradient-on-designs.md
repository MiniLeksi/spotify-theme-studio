# 0024. A background gradient on designs, and palette themes

- Status: Accepted
- Date: 2026-12-12
- Decided by: the owner (chat, 2026-12-12: new app themes and templates from six colour palettes, "add feature of gradients on both"; asked where gradients show in Spotify, told saved designs get one new setting: "Background only"). The shape is Claude's.
- Related: ADR-0015 (theme file format), ADR-0021/0022 (the same pattern of one optional field), ADR-0005 (readability), ADR-0011

## Context
The owner wants gradients. Format v1 has no place for one.

## Decision
1. **One optional field `gradient` on a design** (format stays `schemaVersion: 1`): `{ colours: 2–4, angle, dim }`. Absent means a plain background; every saved design renders byte-for-byte as before.
2. It is the **background only**: painted on `<body>`, with the panels see-through exactly as on a photo wallpaper. Buttons stay solid. A photo wallpaper, when on, shows instead.
3. Readability is rule C6 over the fade: only the cover rises, at render time; the stored colours never change.
4. Six templates built from the owner's palettes carry a gradient. Six app themes carry a fade of their own (`AppTheme.gradient`, app only, not part of the file format); their cards cover 72 % of it.

## Consequences
- `theme-file-format.md`, `engine-api.md` and `readability-rules.md` change with the code.
- Older Theme Studio versions ignore the field.
- A gradient with bright colours looks softer in Spotify than in the palette picture: text comes first.
