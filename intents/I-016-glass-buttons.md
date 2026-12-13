---
done: true
---
# I-016: Glass buttons

- Status: done; the owner checked it on the real Spotify (2026-12-12)
- Phase: B (Sonnet) · Related: ADR-0022, I-013 (glass menus)

## Intent
The owner (2026-12-12): "you know how we made the menus like glass, why dont we make there buttons too ... make it so i can choose whether to be glass or solid color", with a picture underlining Home, the search bar, + Create and the Playlists/Podcasts/Albums/Artists pills. Asked about the saved setting, they added: the play, shuffle etc. buttons too, "so i have more options for customizing".

## Units
### U-01: The setting, the styling, the menu and the preview · status: done
- [x] `Theme.buttons` optional, validated, absent = unchanged output. Evidence: `theme.test.ts` "buttons …" (round trip, old designs, 6 plain-word errors), `render.test.ts` "glass buttons …".
- [x] `renderButtonCss` (section 7c) on real Spotify names; readable words and play icon. Evidence: `buttons.test.ts`, `render-selectors.test.ts` "glass button selectors", e2e `glass-buttons.spec.ts` (stand-ins with Spotify's own CSS rules).
- [x] A Buttons menu (Solid/Glass per group, See-through, Blur) and the look-alike draws them (with + Create and library filters added). Evidence: `App.buttons.test.tsx`; looked at in the browser pane.
### U-02: Real Spotify check · status: done
Seen by the owner on 2026-12-12 ("Looks good"; applied design: photo, glass on the top bar and library): Home, search, + Create and the filter pills. The player buttons were Solid in that design; the owner then applied them as glass: "tested - seems to work".
- [x] The owner applies a design with glass buttons and looks at Home, search, + Create, the library pills and the player buttons. Claude asks before restarting Spotify.

### U-03: Tinted buttons · status: done (2026-12-13)
The owner: "in buttons add the tinted option just like the menus". Format change approved by them ([ADR-0027](../docs/adr/0027-tinted-buttons.md)).
- [x] Solid / Glass / Tinted per group; Tinted has no blur; a design without it writes the same stylesheet. Evidence: `buttons.test.ts` "tinted buttons …", `theme.test.ts`, `App.buttons.test.tsx`; looked at in the browser pane.
- [x] Seen on real Spotify. Confirmed by the owner 2026-12-13 ("tinted buttons work").

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-12 | Sonnet 5.5 | U-01 | Built. Hooks found in the unpacked xpui: Home `.main-globalNav-navLink`, search `.main-topBar-searchBar`, Create = the one non-Encore button in `.main-yourLibraryX-header`, filters `chipFilter` inside `.main-yourLibraryX-filterArea`, player `control-button-*` test ids. **Inferred** until U-02. Review (inline): no blockers. | this commit |
| 2026-12-12 | Sonnet 5.5 | U-02 (first look) | The owner tried it: the filter pills stayed solid and "Your Library" got a bubble it did not fit. Causes: the pills are `data-encore-id="chip"`, not `chipFilter` (older form paints a span inside, newer paints itself), and the title is also a plain button in the header. Both fixed, each with a regression test (`user-css.spec.ts` "glass buttons on the library", red → green → red → green). Review (inline): no blockers. | this commit |
| 2026-12-12 | Sonnet 5.5 | after sign-off | The owner: a chosen pill stayed Spotify's white. It now wears the accent, as glass when the library is glass; the ✕ (clear filters, `data-encore-id="chipClear"`) is glass too (ADR-0023). Regression tests `user-css.spec.ts` "a chosen filter pill" (red → green → red → green). **Cannot be done:** the top-left "···" menu (File, Edit…) is drawn by the program itself (`&File`, `&Playback` are in `Spotify.dll`, not in the web page), so no CSS reaches it. Review (inline): no blockers; the owner saw the chosen pills on real Spotify ("Looks good"). | this commit |
| 2026-12-13 | Sonnet 5.5 | U-03 | Red first (8 tests), green. Inline review: no blockers. | this commit |
