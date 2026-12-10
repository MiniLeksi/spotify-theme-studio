# I-007: My own icons and logo in Spotify

- Status: todo
- Milestone: M5 (`v0.5.0`) · Phase: engine A (Opus), UI + adapters B (Sonnet)
- Related ADRs: 0001, 0011, 0014

## Intent
The owner wants to change Spotify's buttons (play, heart, shuffle…), the Spotify logo, and the desktop icon (owner log 2026-12-10), choosing from
icon packs, their own pictures, or a search in a free online icon library, all inside the app.

## Success looks like
- Pick the "Rounded" pack: every main button in Spotify changes style. Replace just the play button with an uploaded picture. Change the desktop shortcut icon.

## Out of scope
- Modifying Spotify.exe or any file under `%APPDATA%\Spotify` (ADR-0001). The running window's taskbar icon changes only as far as a pinned/desktop shortcut allows.

## Units

### U-01: Icons in the theme format and renderer · Phase **A** · status: todo
**Delivers:** theme format v1 `icons` section (designed in I-002 U-04); `render.ts` replaces an icon by hiding Spotify's SVG and drawing ours
(CSS `mask-image` with a data URI, so it takes the theme colour; full-colour pictures as `background-image`). Icon catalogue `src/engine/icons.ts` (≥ 12 icons incl. the logo; the 16 ids and names already exist since I-002 U-04: add selectors, never rename or remove an id, ADR-0015).
**Acceptance criteria:**
- [ ] Snapshot tests for a mask icon and a full-colour icon. Unknown icon ids are rejected by the validator with a readable message.
- [ ] Every icon selector exists in the recorded Spotify class list (same integration test as I-006 U-01).

### U-02: Icon packs · Phase B · status: todo
**Acceptance criteria:**
- [ ] ≥ 3 built-in packs covering every catalogue icon; licences in `docs/reference/bundled-assets.md`.

### U-03: Upload + online icon search · Phase B · status: todo
**Acceptance criteria:**
- [ ] Upload SVG/PNG (SVG sanitised: no scripts, no external links). Size limits with friendly messages.
- [ ] Online search of a free icon library from the app; chosen icons cached in `%APPDATA%\ThemeStudio\assets\icons\`.

### U-04: Desktop shortcut icon · Phase B · status: todo
**Acceptance criteria:**
- [ ] The app can set a custom icon on a Theme Studio-made Spotify shortcut (desktop / Start menu) and put the original back. Spotify.exe is untouched (a test checks its hash before/after in the system test).
- [ ] The UI explains plainly that the running window's own icon may still show Spotify's.

### U-05: Tutorial + M5 · Phase B · status: todo
**Acceptance criteria:**
- [ ] `docs/tutorials/change-icons.md`. Real-Spotify check with the owner. Tag `v0.5.0`.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
