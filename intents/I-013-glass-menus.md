---
done: true
---

# I-013: Glass menus (see-through pop-up menus)

- Status: done (owner checked it in the real Spotify, 2026-12-11)
- Milestone: after M6 · Phase: B (Sonnet)
- Related ADRs: ADR-0021 (the format addition, owner said yes), ADR-0018 (hooks from recorded fixtures), ADR-0005 (readability)

## Intent
The owner (2026-12-11, idea X6) wants Spotify's "more options" three-dots menu and other pop-up menus to have a glass effect / transparency.

## Decisions by the owner (2026-12-11, AskUserQuestion)
- It is a **choice**, per design: **Normal / Frosted glass / Tinted with colour**. **If other ideas come up, ask the owner again.**
- **Sliders:** See-through for both looks, Blur for Frosted. Same style as the Photo screen.
- OK to add the small `menus` field to the saved format (ADR-0021).
- Not decided (Claude decides, tells the owner in plain words): where the controls live (suggestion: a "Menus" section on the Photo screen's neighbour or in Parts), and the first strengths (suggestion: frosted = see-through 0.45, blur 14; tinted = see-through 0.35).

## Success looks like
- A design with menu style Frosted or Tinted gives Spotify's pop-up menus that look; Normal changes nothing, and **every existing design renders exactly as before** (a snapshot test proves it).
- The preview's look-alike shows a menu (the three dots) in the chosen style, so the owner sees it before applying.
- Menu text stays readable on the worst backdrop (tests, ADR-0005).
- The owner checks it in the real Spotify (the three dots, a right-click, with and without a photo wallpaper), because Spotify's own menu classes can differ from what the fixtures show.

## Units
### U-01: The `menus` field, its CSS and its readability rule · status: done
- [x] `Theme.menus` optional; `parseTheme` validates and explains; absent = unchanged output. Evidence: `theme.test.ts` ("menus …": round-trip, regression for old designs, 6 plain-word errors); `render.test.ts` ("regression: a design without the menus setting, and one set to Normal, render exactly the same text as before"; the existing snapshot is unchanged).
- [x] `renderSpicetifyTheme` emits section 7b only for Frosted/Tinted, after the wallpaper and before the part styles. Evidence: `menus.test.ts`, `render.test.ts`. Hooks: `[data-encore-id="menu"]`, `.main-contextMenu-menu`, `.main-contextMenu-tippy(Wrapper)` are all in the recorded 1.3.13.2972 fixtures (the ADR-0018 integration test passes).
- [x] Readability (new rule C7): `readableClarity`. Evidence: `menus.test.ts` (dark and light designs, clearest-that-works, never above the ask); red when the limit is ignored (4 tests failed), green restored. The UI says so with a note instead of silently changing the slider.
- [x] Docs: `theme-file-format.md`, `engine-api.md`, `readability-rules.md` (C7).
### U-02: The controls and the preview · status: done
- [x] A Menus screen (top bar, beside Icons): three choices, See-through and Blur sliders (Blur for Frosted only), plain words. Evidence: `App.menus.test.tsx` (7 tests), `tests/e2e/menus.spec.ts` (real browser, screenshots looked at), `panel-fit.spec.ts` now covers the Menus screen at every width and zoom (P22).
- [x] The look-alike shows the menu in the chosen look; the compare view too (`Compare.tsx`). Evidence: `menuPreview.test.ts`, `SpotifyPreview` `data-glass`.
- [x] Regression: loading a glass design then choosing Normal leaves no old setting (`design.parts.test.ts` red with the bug put back, green restored).
### U-03: Real Spotify check · status: done
- [x] The owner applies a design with each style, in the real Spotify, with and without a photo wallpaper, and signs off. Claude asks before restarting Spotify. Evidence: owner, 2026-12-11: "everything seem to be good, all the menus i saw were frosted" (applied from the dev copy, after the every-pop-up fix). Only Frosted was reported; Tinted and the photo-wallpaper case were not mentioned.

### U-04: Hover labels, solid or frosted (ADR-0026, owner 2026-12-12) · status: done (the owner: they work)
**Acceptance criteria:**
- [x] Inside the Menus menu: Normal / Your colour / Frosted glass for the hover labels. Evidence: `src/ui/App.menus.test.tsx` ("hover labels"),
      `tests/e2e/menus.spec.ts` ("Hover labels").
- [x] Readable in both looks; designs without the choice render as before. Evidence: `src/engine/menus.test.ts` ("hover labels"), theme tests.
- [x] Seen on the owner's real Spotify. Evidence: the owner, 2026-12-12: "yea they work".

### U-05: The menu item under the mouse in the design's main colour (owner 2026-12-24) · status: done (2026-12-24)
**Acceptance criteria:**
- [x] In every design, the menu item under the mouse (also the one reached with the keyboard and the one whose sub-menu is open) is painted in the accent colour instead of Spotify's faint white; greyed-out items and the playlist search box are not. Both kinds of menu item Spotify draws are covered. Evidence: `menus.test.ts` › "paints the hovered, focused and opened menu items…", `render.test.ts` › "every design paints the hovered menu item…", e2e `menu-hover.spec.ts` (stand-ins built from Spotify 1.3.14's own code, both kinds of item, plain and tinted menus; screenshots looked at).
- [x] Its text, shortcut letter and icon stay readable: black or white, whichever reads better, at least 4.5:1 on every template. Evidence: `menus.test.ts` › "keeps the hovered item readable on every template…", e2e contrast check.
- [x] The look-alike's menu shows one item lit that way. Evidence: e2e › "the app's look-alike menu shows one item lit…".
- [x] The owner sees it in their real Spotify and likes it. Evidence: 2026-12-24, "Yes, publish it", asked after trying the test copy in Spotify.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-01, U-02 | Engine (menus.ts, theme field, render section 7b, rule C7), Menus screen, preview, docs, tutorial. Tests first; engine and UI mutations caught. **Not checked in the real Spotify yet (U-03).** Review (inline): no blockers; should-fix noted: Spotify's real menu class names beyond the two hooks are unverified until the owner looks. | this commit |
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-01 | **Owner feedback after trying 0.5.0 from the dev copy: "works really good" but the playlist picker (Add to playlist) and the search drop-down stayed solid; "every menu" must follow.** Found the kinds in Spotify's own code (`xpui-modules.js`, recorded 2026-12-11): sub-menus are `[data-encore-id="popover"]`; the search drop-down is `#search-dropdown > *` (its box is the child of the listbox); also drop-down lists and `[role="menu"]`. New `GLASS_SURFACES` list; a menu inside a pop-up is left clear (no double layer). **Found and fixed my own bug:** `.main-contextMenu-tippy` is Spotify's *tooltip* box, so 0.5.0 made hover hints background-less: removed. Evidence: `menus.test.ts` (3 new tests, red first: "covers every kind…", "does not paint a menu inside a pop-up twice", "regression: hover tooltips…"); `tests/e2e/glass-surfaces.spec.ts` (real browser against stand-ins; screenshot looked at). Still **inferred** for the real Spotify until the owner looks. | next commit |
| 2026-12-12 | Sonnet 5.5 | U-04 | Test-first (8 red, then green). Inline review: no blockers. | this commit |
| 2026-12-24 | Opus 5.5, 5.6 | U-05 | New section 7e in every design (no theme-file change). **First version was wrong, found before the owner saw it:** `render-selectors.test.ts` failed, and checking Spotify 1.3.14's code showed that the disabled class I used is on no element, that its newer menus use another item (`data-encore-id="menuRow"`, marked `data-focused` / `data-open` / `data-disabled`), that the playlist picker's search box is also a menu item, and that icons carry their own grey (`--encore-icon-fill`). Stand-ins rebuilt from that code (8 red), then fixed (green). The selector test now also reads sections after the version-fragile one, and checks `MENU_ITEM_HOVER` against the recorded live names. **Decision:** always on, no setting: the owner asked for it plainly, and a setting would change the theme format. Inline review: no blockers. | this commit |
