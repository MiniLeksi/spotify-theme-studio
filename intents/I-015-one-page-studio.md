---
done: true
---
# I-015: One-page studio (menus on the left, live Spotify preview in the middle)

- Status: **done** 2026-12-12 (the owner signed off version 1.0 on 2026-12-12). Before that: built; waits for the owner to look at it and say what to fix
- Milestone: after M6 · Phase: B (Sonnet)
- Related: I-014 (top bar), idea X12, [visual-design.md](../docs/explanation/visual-design.md)

## Intent
The owner (2026-12-12, chat, with a reference picture of a dark, rounded, glassy dashboard): stay on **one page**. A **left panel with the menus** (One colour, Photo, Templates, Part editor, Icons, Menus, My designs); a **Spotify preview in the middle** that shows **all changes at once** (before, every screen showed only its own change and the rest was visible only after restarting Spotify). A menu **drops open when clicked** and can be **folded away**; the owner opens another and the preview shows the changes of both. The Settings button stays where it is. Make it look like the picture; the owner then says what needs more fixing.

## Decisions (Claude, told to the owner in plain words)
- Sections are **independent**: any number can be open at once; all start folded; folding a section never undoes its changes.
- The old Home page is gone (its tiles are the menus now). Its **Last applied + Apply again** card moved to the top of **My designs**. The **house icon stays** and brings you back from Settings to the studio.
- **Apply** (and what it says) sits at the top right of the preview card. The status lights stay at the bottom.
- The preview is a **Spotify look-alike with every change**; opening **Part editor** (or pressing **Compare**) swaps in the compare view (original / kept / change; folding the Part editor brings the plain preview back, U-09), and **Keep change / Undo** sit above the preview while a part change is waiting.
- Clicking a part in the compare preview opens the Part editor on that part.
- One colour, Photo and Template are still **alternatives for the base** (picking one replaces the other, as before); fonts, parts, icons and menus stack on top of whichever is the base.
- Look: dark near-black rounded cards on a soft glow in the colour being designed, pill buttons, line icons. First version, to be corrected by the owner's feedback.

## Units
### U-01: The studio page · status: built
- [x] Left panel of folded sections; click drops one open, click again folds it; several can be open at once. Evidence: `App.studio.test.tsx` ("the menus on the left": 7 tests), `tests/e2e/home.spec.ts` (opens folded; two menus open).
- [x] The preview is always visible and shows the changes of every section at the same time; folding keeps them. Evidence: `App.studio.test.tsx` "the one preview shows the changes of two menus together, and folding a menu keeps its change"; e2e "journey: two menus open at once".
- [x] Apply at the top right of the preview; Last applied inside My designs; the house returns from Settings; no sideways scroll at any panel width (P22). Evidence: `App.studio.test.tsx` ("the preview card", "My designs holds Last applied", "top bar"); `tests/e2e/panel-fit.spec.ts` (200–720 px panel, zoom 1 and 1.5, large text); `home.spec.ts` (every menu open, 320–1440 px); `many-records.spec.ts`.
- [x] New look from the owner's picture. Evidence: screenshots at 800, 1300 and 420 px looked at in the browser pane (`src/ui/studio.css`). First version: the owner says what to change.
- [x] Docs: five tutorials, `visual-design.md`, `my-designs.md`, `testing.md` (navigation helpers), README.
- [ ] The owner looks at it in the real app and says what needs more fixing.

### U-02: Owner's first feedback · status: done
- [x] No dots beside the versions; the text smaller. Evidence: `App.studio.test.tsx` "the bottom bar" (2 tests, red before); screenshot looked at.
- [x] Scroll bars (menus column, open menus, lists) match the app theme. Evidence: screenshot at 1300 px (slim rounded thumb in the theme colour); CSS only, so no unit test can see it.

### U-03: The program keeps its own theme · status: done
- [x] Picking a Spotify colour changes nothing in the program's window. Evidence: `App.studio.test.tsx` "regression: picking a Spotify colour never recolours the program's own window" (red → green → red → green, 2026-12-12) and the e2e of the same name in `home.spec.ts`; screenshot with a pink Spotify design and a neutral window.

### U-04: Calmer welcome · status: done
- [x] "Hello Johnny", no drips, in the app theme's colours and font. Evidence: `Welcome.test.tsx` (greeting; "regression: no blood drips"), `App.welcome.test.tsx`, e2e "the welcome wears the program's theme" (`zoom.spec.ts`), `responsive.spec.ts` welcome tests, system `window.spec.ts` ("Hello Johnny" in the real app).

### U-05: A wider panel gives real room · status: done
- [x] Dragging the left panel wider spreads text onto fewer rows, with only a little text growth (max 1.35×). Evidence: `zoom.test.ts` "regression: a wider panel really gets more room" (red before: growth was up to 1.75×), e2e "dragging the edge of the left panel really widens it" (a wrapped sentence got shorter; red before), `panel-fit.spec.ts` (still no spill at 200–720 px).

### U-06: Banners readable, layout steady · status: done
- [x] The banner's buttons and words are readable (≥ 4.5:1) in every app theme. Evidence: e2e "regression: the banner's buttons are readable in the … theme" (5 themes, red before: contrast 1.2 to 1.4).
- [x] With a banner showing the window lays out as without it. Evidence: e2e "regression: with the update bar showing, the window lays out exactly as without it" (red before: the top bar took 22 px too much; the workbench was exactly the banner's height taller once closed). Cause: `.desk` was a grid with a fixed number of rows.

### U-07: Settings as panels · status: done
- [x] Each setting (App theme, Text size, Zoom, App font, Welcome and sounds) is its own card side by side; its choices stand one under the other; nothing spills at 320 to 1500 px with the biggest text. Evidence: `App.settings.test.tsx` "one panel per setting", e2e `settings-panels.spec.ts` (cards do not overlap, choices stacked inside the card, no spill at 4 widths).

### U-08: A wider preview on a big window · status: done
- [x] On a full-screen window the Spotify preview is wide (up to 1360 px, was stuck at 754 px of a 1685 px card), and on smaller windows it fills its card without spilling. Evidence: e2e `preview-size.spec.ts` (red before: 754 px; 10 cases at 1986/1366/1100/900/420 px, colour and Part editor views).

### U-09: Centred preview, tidier Settings · status: done (owner: "Looks good", 2026-12-12)
- [x] The preview stays in the middle whatever menu was opened; folding the Part editor brings the plain preview back. Evidence: `layout.spec.ts` "regression: the preview stays centred".
- [x] App themes in two columns, all visible without scrolling; Text size above Welcome. Evidence: `layout.spec.ts` (1920 × 1000 and 1280 × 820).

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-12 | Sonnet 5.5 | U-01 | Built as above. Gates: `npm run check` green (751 unit, 205 integration, Rust), e2e 83 pass, perf 18 pass. **The system tests (`tests/system`) were updated for the new navigation but could not be run**: a copy of the test-build app (started 00:34, not by this session) holds `src-tauri\target\system-tests\debug\theme-studio.exe` open, so the rebuild fails. Run `npm run test:system` once it is closed. Review (inline, `code-review` + reviewer checklist): no blockers. Should-fix noted: the Home page and its tile CSS are removed (deliberate), the house icon now only returns from Settings (it has no page of its own); `Compare` closes with a second press only after Part editor was folded. Nits: `.source/.sources/.soon` CSS from the old top bar is still unused. | this commit |
| 2026-12-12 | Sonnet 5.5 | U-02 | Built as above. Review (inline): no blockers. A not-ready line is now coloured (`status-line-off`) because the dot was its only signal. Scroll bars are styled for every scroll area of the window, the preview's own too. | this commit |
| 2026-12-12 | Sonnet 5.5 | U-03 | Bug in my first version: the window used `--seed` (the Spotify colour) for glow, open menu, Apply, focus rings. `--accent` now comes from the app theme (`--desk-text`); `--seed`/`--on-seed` stay as aliases of it for old CSS. Gothic themes keep their own tint through the `--desk-*` colours; their `glow` colour is not used (option to offer the owner). Review: no blockers. | this commit |
| 2026-12-12 | Sonnet 5.5 | U-04 | Built as above. All gates green including the built-app tests (9 spec files) after the owner let me close the old test copy. Review: no blockers; the welcome's gothic Playfair look and `--glow` glow are gone on purpose. | this commit |
| 2026-12-12 | Sonnet 5.5 | U-05 | Built as above. Supersedes the I-010 rule "panel text grows with width" (up to 1.75×). Gates: check, e2e 85, perf. Review: no blockers. | this commit |
| 2026-12-12 | Sonnet 5.5 | U-06 | Built as above. Both bugs came from my own first version (pill buttons; a fixed-row grid that the update banners were never part of). Review: no blockers. | this commit |
| 2026-12-12 | Sonnet 5.5 | U-07 | Built as above (new text: the "Welcome and sounds" panel title). No new settings. Looked at 1500 and 420 px in the browser pane. Review: no blockers. | this commit |
| 2026-12-12 | Sonnet 5.5 | U-08 | Cause: the preview card centres its children, so the preview's box shrank to its content; the 980 px cap was never the limit. Fixed by stretching the box to the card and raising the caps (`.spotify`, `.compare`) to 1360 px. Review: no blockers. | this commit |
| 2026-12-12 | Sonnet 5.5 | U-09 | Owner: the preview went left and stayed there; app themes should be in two columns. Causes: the compare view (opened by the Part editor) had a greatest width and no centring, and folding the Part editor never closed it. Fixed both; `regression:` test in `tests/e2e/layout.spec.ts`, verified red → green → red (each half undone alone) → green. Settings: themes two columns, compact cards so all 11 show at 1280 × 820; Text size above Welcome. At that size App font needs a small scroll. Review: no blockers | this commit |
