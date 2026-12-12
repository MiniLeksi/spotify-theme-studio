---
done: true
---
# I-014: Home and top bar refresh (first step of the owner's UI change)

- Status: **done** 2026-12-12 (the owner signed off version 1.0 on 2026-12-12). Before that: built; the Home page it made was replaced by the one-page studio ([I-015](I-015-one-page-studio.md)); the top bar stays
- Milestone: after M6 · Phase: B (Sonnet)
- Related: idea X12 (the owner plans a UI change), [visual-design.md](../docs/explanation/visual-design.md)

## Intent
The owner (2026-12-12, chat): remove the green dot beside the app name; Home becomes a house icon at the left of the top bar and Settings a gear at the right; take Templates, One colour, Photo, Icons, Menus and the rest out of the bar "for now"; remove the big green Apply button and its text from the Home page; overall make it clearer, more modern, more innovative. The details of "modern" were left to Claude.

## Decisions (Claude, told to the owner in plain words)
- The top bar is only: house icon, app name, gear icon. Every other screen is reached from **Home's tiles**, grouped *Start a design* (One colour, Photo, Templates), *Fine-tune* (Part editor, Icons, Menus), *Yours* (Last applied, My designs). Icons and Menus got tiles, since they would otherwise be unreachable.
- The gear toggles Settings and goes back to **Home** (it used to go back to the colour screen).
- The Apply button and its text are hidden on Home only (the other screens keep them). "Last applied" has its own quiet **Apply again** button, and its answer ("Done. Spotify restarted…") shows right there.
- The green dot is gone from the top bar and from the window's own title strip.
- The status lights (Spotify / Spicetify ready) stay at the bottom of Home: I read "the text next to it" as the Apply result, not the lights. Easy to flip.
- New one-set line icons (`src/ui/glyphs.tsx`), tiles with an icon badge in the colour being designed.

## Units
### U-01: Top bar and Home · status: built
- [x] House icon left, name, gear right; no other buttons; no dot. Evidence: `src/ui/App.home.test.tsx` (top bar: 4 tests), all red before the change.
- [x] Every screen reachable from a Home tile; Home has no Apply button; Apply again reports on Home. Evidence: `App.home.test.tsx` ("Home": 3 tests); the 45 older tests that clicked the removed tabs now go through Home (`src/ui/navigate.testkit.ts`); browser journeys `tests/e2e/*` through `tests/e2e/nav.ts` (82 pass); screenshots at 1300 and 420 px looked at.
- [x] Docs: five tutorials say where to click now; `visual-design.md`.
- [ ] The owner looks at it in the app and says what to change or do next (more screens, a way to switch screens without going via Home, colours, wording).

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-12 | Sonnet 5.5 | U-01 | Built as above. Review (inline): no blockers. Should-fix noted: while editing, switching screens needs Home first ("for now", as the owner asked); the `source`/`soon`/`sources` CSS and the `TEXT.sources` labels are now unused by the bar (kept: tests and Home still use the labels). | this commit |
