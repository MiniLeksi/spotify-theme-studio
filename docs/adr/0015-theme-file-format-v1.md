# 0015. Theme file format v1: self-contained designs with parts, fonts, icons and wallpaper

- Status: Accepted
- Date: 2026-12-10
- Decided by: Claude (technical; flagged to the owner in plain words), following ADR-0011 and ADR-0014
- Related: ADR-0005, ADR-0011, ADR-0014, [theme-file-format](../reference/theme-file-format.md), I-002 U-04

## Context
ADR-0011 forbids Phase B from changing the theme file format, and ADR-0014 widened the app into a design control panel
(part styles, fonts, icons, template mixing, photo filters). So format v1, written in Phase A before any of those
features exist, must already hold all of them `[doc]`. Saved designs are the owner's work; a format mistake found later
costs a migration.

## Decision
1. **One self-contained JSON file per design** (`themes/<id>.json`). Mixing templates (I-003 U-04) writes the *result*
   into the design: copied part styles carry `from: <templateId>` for the mixing UI, and a template switched off for a
   part is `parts.<id>.off: true` ("no per-part styling here: Spotify's own font, size and shape; colours still follow
   the theme"). A design never needs another file to open or render.
2. **Sections present from v1:** `source` (colour + fill / template / photo + accent index), `mode`, `colours` (18 roles),
   optional `wallpaper` (`enabled`, `image`, `blur` 0–64, `dim` 0–0.9, `filter` ∈ original / black-and-white / duotone /
   vivid / faded, `grain` 0–1), `parts` (font, size, weight, colour, radius, spacing, border, shadow, glow, off, from),
   `fonts` (id, family, source bundled / windows / google / upload, file, weights), `icons` (asset = `pack:<pack>/<icon>`
   or a file under `assets/`, mode mask / picture), `adjustments`, timestamps.
3. **Part and icon ids come from catalogues in the engine** (`parts.ts`, `icons.ts`). Unknown ids are rejected, so ids are
   **only ever added**, never renamed or removed; old files then always stay valid.
4. **Files are referenced, not embedded:** photos, fonts and icons are relative paths inside Theme Studio's data folder
   (`images/…`, `assets/…`). The validator refuses anything else (no `..`, drive letters, backslashes or URLs), because the
   Rust shell will read these paths. The renderer receives the file contents as data URIs from the adapter, so the engine stays pure.
5. **Hand-written validator** that reports every problem in plain words (not a schema library): the engine stays
   dependency-free, and the messages are the owner's. Unknown fields are kept on save (forward compatibility).
   Hex colours are stored lowercase. Names must be one line, because they are written into file comments.
6. **Migration hook** `migrateTheme(raw, version)`: a future format adds one upgrade step + an ADR + a test.

## Alternatives considered
| Option | Why not |
|---|---|
| Store templates as live layers (a design = a stack of template references) | Opening a design would depend on other files and on built-in templates never changing; a deleted own template would break designs |
| Embed photos, fonts and icons in the JSON as data URIs | Files of many MB, duplicated per design; the adapter already copies files once, by hash |
| A schema library (zod or similar) | A new core dependency in the pure engine, and its messages are technical, not the owner's words |
| Add parts/fonts/icons sections when their milestones arrive | Phase B may not change the format (ADR-0011); each milestone would need a migration |

## Consequences
+ Phase B builds the part editor, mixing, photo filters and icons without touching the format.
+ A damaged file explains itself ("colours.subtext is missing.") and is shown as damaged, never deleted.
− Catalogue ids are permanent; a badly named id stays forever (it can get a better display name).
− "Switch a template back on for a part" needs the template's style again: the UI re-copies it from the template (built-ins are in code).
Revisit if designs need to reference shared assets across machines (out of scope: "just me, forever", ADR-0002).
