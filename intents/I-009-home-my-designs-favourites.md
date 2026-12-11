# I-009: A home to come back to: Home page, My designs, favourites

- Status: todo
- Milestone: with M3 (I-003 U-03 "My themes" is the same feature as U-02 here; build them as one) · Phase: B
- Related ADRs: 0014 (design control panel), 0019 (force option)

## Intent
The owner does not want to rebuild an elaborate look by hand every time. They want to (1) save a design they mixed under their own name and
switch between their saved designs with one click, (2) pin favourite fonts, colours and other pickable things and filter the pickers to just
those, and (3) open the app on a **Home page**, not on "pick a colour". (Owner message 2026-12-11, owner log "New wishes".)

## Success looks like
- On opening, the first screen is Home: a greeting area and big doors (My designs, New design, Templates, Settings), plus "last applied" with a one-click re-apply.
- "Save as…" asks for a name, stores the whole design (colours, parts, fonts); My designs lists them with a preview; one click applies one (and offers Rename / Delete).
- A star next to every font (and colour swatch, template, icon set later) pins it; each picker has a "Favourites only" filter; pins are remembered.

## Out of scope
- Sharing or exporting designs (ADR-0002: just me).

## Units

### U-01: Home page · status: todo
**Acceptance criteria:**
- [ ] The app opens on Home (not on the colour picker); the top navigation has Home first; every door goes to its screen and back.
- [ ] Home fits 320–1440 px (responsive e2e) and works with every app theme and large text.
- [ ] "Last applied" shows the design that was applied last (remembered) and re-applies it in one click.

### U-02: Save as…, My designs, apply, rename, delete · status: todo (same work as I-003 U-03)
**Acceptance criteria:**
- [ ] Save the current design under a name (empty or duplicate names are handled in plain words); it appears in My designs after a restart.
- [ ] A saved design applies with one click and the preview shows it; rename and delete work, delete asks first.
- [ ] Tested at unit, integration (saved files), e2e and system level (the real data folder).

### U-03: Favourites and "Favourites only" filters · status: todo
**Acceptance criteria:**
- [ ] A star on every font in the font picker (built-in, This PC, Google) and on colours the owner has used; starred items are remembered.
- [ ] "Favourites only" filter in the font picker and the colour area; empty state explains how to star something.
- [ ] Starring is keyboard-operable and labelled for screen readers.

## Open questions
- None for now (look-and-feel decisions go to the owner with a preview when U-01 is built).

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
