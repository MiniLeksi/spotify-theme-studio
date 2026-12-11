---
done: false
---
# I-009: A home to come back to: Home page, My designs, favourites

- Status: in progress (U-01, U-02 done; U-03 favourites next)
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

### U-01: Home page · status: done
**Acceptance criteria:**
- [x] The app opens on Home (not on the colour picker); the top navigation has Home first; every door goes to its screen and back. Evidence: `App.designs.test.tsx` › `Home` block; e2e `the app opens on Home…`; system `designs.spec.ts` › `opens on Home`.
- [x] Home fits 320–1440 px and works with large text and a gothic theme. Evidence: e2e `Home and My designs fit from 320 to 1440 px…`.
- [x] "Last applied" shows the design that was applied last (remembered) and re-applies it in one click. Evidence: `App.designs.test.tsx` › `offers the design that was applied last…`, `remembers the last applied design across a restart`; `lastApplied.test.ts`.

### U-02: Save as…, My designs, apply, rename, delete · status: done (same work as I-003 U-03)
**Acceptance criteria:**
- [x] Save the current design under a name (empty, too long or duplicate names are explained in plain words); it appears in My designs after a restart. Evidence: `App.designs.test.tsx` › `saves the design in progress…`, `says in plain words what is wrong with a name…`; system `saves a design as a file…`.
- [x] A saved design applies with one click; rename and delete work, delete asks first. (The preview on the card is a four-colour strip, not a full mini preview.) Evidence: `Apply on a saved design applies that design…`, `rename works…`, `delete asks first…`.
- [x] Tested at unit, e2e (`home.spec.ts` journey) and system level (the real data folder, `designs.spec.ts`). The saved files themselves are covered by the existing Rust store tests.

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
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-01, U-02 | `Home` and `MyDesigns` screens, `myDesigns.ts` (slug + 4-hex ids, name checks, reading files incl. damaged ones), `lastApplied.ts`; `App` got `start` (Home in the real app, colour in small tests; `?start=` for browser tests) and `applyTheme(theme)` shared by Apply, saved designs and Apply again. **Decisions:** delete asks inline ("Delete … for good? Yes/Keep it") instead of an undo toast, simpler and safe; Edit works for colour-made designs only until templates/photos exist; last-applied lives in the window storage. **Found while testing:** WebDriver's `clear()` sends no input event, so the welcome ending mid-typing restored old text in a system test (not a real-typing bug); the test now dismisses the welcome first. Mutation: delete without calling the adapter → `delete asks first…` red, restored. Review (inline): no blockers; nit: cards show a colour strip, not a full mini preview | this commit |
