---
done: false
---
# I-013: Glass menus (see-through pop-up menus)

- Status: planned, owner's look questions answered (2026-12-11); not started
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
### U-01: The `menus` field, its CSS and its readability rule · status: todo
- [ ] `Theme.menus` optional; `parseTheme` validates and explains; absent = unchanged output (snapshot of every template unchanged).
- [ ] `renderSpicetifyTheme` emits the menu CSS (backdrop blur for frosted, tint for tinted) only when the style is not normal; recorded hooks for the menu classes added to the fixtures (ADR-0018).
- [ ] Readability enforced for the worst backdrop; `adjustments` says when raised.
- [ ] Docs: `theme-file-format.md`, `engine-api.md`.
### U-02: The controls and the preview · status: todo
- [ ] A Menus section: three choices, sliders, plain words; e2e journey; no sideways spill at any panel width and zoom (P22).
- [ ] The preview look-alike shows the menu; compare view works.
### U-03: Real Spotify check · status: todo
- [ ] The owner applies a design with each style, in the real Spotify, with and without a photo wallpaper, and signs off. Claude asks before restarting Spotify.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
