# I-008: An app that feels like mine: responsive, themed, gothic, playful

- Status: todo
- Milestone: between M3 and M4 (owner wish list, 2026-12-11; not in the ADR-0014 plan) · Phase: B
- Related ADRs: 0002 (personal tool), 0014, 0019 (force option), 0020 (Spotify launcher, when decided)

## Intent
The owner wants Theme Studio to have a personality, not look like a generic Windows tool: it resizes cleanly, has its own settings (text size,
font, several app themes including gothic ones), its own title bar, a welcoming "Hi Johnny" that looks gothic, funny sounds (a duck quacks when a
design is applied, plus surprise easter eggs), a logo, and a small button inside Spotify that opens the app.

## Success looks like
- Dragging the window from phone-narrow to full-screen never hides or breaks a button (proven by tests at several widths).
- Settings lets the owner choose app theme, text size and font; the choice is remembered.
- On opening, "Hi Johnny" appears in glowing / dripping gothic style; it respects "reduce motion".
- Applying a design quacks; other actions sometimes make a surprise sound; a Sounds switch mutes all of it.
- Minimize, maximize and close live in Theme Studio's own title bar.

## Out of scope
- Real recorded audio files and downloads: sounds are synthesised in the app (no files, no licences).
- Anything that changes Spotify's own files other than through Spicetify (ADR-0001).

## Units

### U-01: Responsive window · status: todo
**Acceptance criteria:**
- [ ] At 320, 480, 760, 1024 and 1440 px wide nothing overflows sideways and every button is reachable (Playwright, every screen).
- [ ] Layout switches (stacked panels, compact top bar) at the documented breakpoints, tested by resizing a live page.

### U-02: App settings + app themes · status: todo
**Acceptance criteria:**
- [ ] A Settings screen: app theme (≥ 4: Mixing desk, plus gothic themes), text size (3 steps), window font; remembered between runs.
- [ ] Every theme keeps the app's own text readable (contrast test over every theme).

### U-03: Custom title bar · status: todo
**Acceptance criteria:**
- [ ] Windows' title bar is replaced by Theme Studio's own with minimize, maximize/restore, close and a drag area; double-click maximizes; keyboard accessible.
- [ ] System test: the three buttons work in the real app.

### U-04: Gothic welcome · status: todo
**Acceptance criteria:**
- [ ] "Hi Johnny" appears on open with a glow and blood-drip effect; skippable; static with reduced motion.

### U-05: Sounds and easter eggs · status: todo
**Acceptance criteria:**
- [ ] Synthesised duck quack on Apply and on the other buttons that apply a design; a Sounds on/off setting; surprise sounds on other actions.
- [ ] No sound before the owner's first click (browser rule); every sound is under 1.5 s and quiet by default.

### U-06: Logo · status: todo
**Acceptance criteria:**
- [ ] Image prompt delivered (transparent background); when the owner supplies the picture, it is the window and app icon.

### U-07: Theme Studio button inside Spotify · status: todo (needs the owner's OK: installs a Spicetify extension and registers a link type)
**Acceptance criteria:**
- [ ] A small button in Spotify's top bar opens Theme Studio; one click to remove.

### U-08: Name ideas · status: todo
**Acceptance criteria:**
- [ ] A list of name ideas; the owner picks; the name is changed in one place (`APP_TITLE`) with its tests.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
