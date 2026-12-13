---
done: true
---
# I-008: An app that feels like mine: responsive, themed, gothic, playful

- Status: **done** 2026-12-12 (the owner signed off version 1.0 on 2026-12-12). Before that: in progress (U-01 to U-05 done; U-06 logo needs the owner's picture, U-07 done, U-08 name pick)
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

### U-01: Responsive window · status: done
**Acceptance criteria:**
- [x] At 320, 480, 760, 1024 and 1440 px wide nothing overflows sideways and every button is reachable (Playwright, colour screen and part editor). Evidence: `responsive.spec.ts` › `colour screen: no sideways spill…`, `part editor: no sideways spill…`. The real window's minimum size went from 960×640 to 360×480 (`tauri.conf.json`).
- [x] Layout switches (stacked panels below 760 px) when a live page is resized. Evidence: `responsive.spec.ts` › `the layout switches when the window is resized…`

### U-02: App settings + app themes · status: done
**Acceptance criteria:**
- [x] A Settings screen: app theme (5: Mixing desk + 4 gothic), text size (3 steps), window font; remembered between runs. Evidence: `App.settings.test.tsx` (all of it, incl. `remembers the choice…`), e2e `settings are remembered when the window is reopened`.
- [x] Every theme keeps the app's own text readable. Evidence: `appSettings.test.ts` (text ≥ 7:1, muted ≥ 4.5:1 on all four backgrounds, for every theme).

### U-03: Custom title bar · status: done
**Acceptance criteria:**
- [x] Windows' title bar is replaced by Theme Studio's own with minimize, maximize/restore, close and a drag area; double-click maximizes; keyboard accessible. Evidence: `TitleBar.test.tsx` (buttons, labels, follows resizes, real buttons), `windowControls.test.ts`, system `window.spec.ts` › `double-clicking the empty bar maximises too`.
- [x] System test: the three buttons work in the real app. Evidence: `tests/system/window.spec.ts` (Maximize → Restore → back to the first size; double-click) and `window-close.spec.ts` (Close ends the app). Minimize is covered by the unit test only: WebDriver cannot tell a minimised window apart `[inferred]`.

### U-04: Gothic welcome · status: done
**Acceptance criteria:**
- [x] "Hi Johnny" appears on open with a glow and blood-drip effect; skippable; static with reduced motion. Evidence: `Welcome.test.tsx`, `App.welcome.test.tsx`, e2e `welcome: …` (shows, lets clicks through, skips; reduced motion → `animation-name: none`, drips hang still; fits 320 px). Looked at in a real-browser screenshot.

### U-05: Sounds and easter eggs · status: done (owner has not listened yet)
**Acceptance criteria:**
- [x] Synthesised duck quack on Apply (and any later button that applies a design: use `sounds.play('quack')`); a Sounds on/off setting; surprise sounds on other actions. Evidence: `App.sounds.test.tsx` (quack on Apply, surprises on actions, switch remembered), `sounds.test.ts` (player). How it sounds: not checked by ear yet.
- [x] No sound before the owner's first click; every sound is under 1.5 s and quiet. Evidence: `sounds.test.ts` › `makes no sound before the first click…`, `… shorter than 1.5 s and quiet` for each of the 7 sounds.

### U-06: Logo · status: done (2026-12-12; the owner may revisit it)
2026-12-12: the owner asked to brainstorm it with Claude drawing; 26 options in `design/logo/` (`options.png` to `options4.png`), the owner decides further. Prompt for their own attempt: `design/logo/prompt.md`.
Later on 2026-12-12 they chose a drawing in the swirl-and-halftone style (record, treble clef bottom left, dot patches top left and lower right) and said to try it: it is now the window and app icon (`assets/app-icon/`, `tests/integration/app-icon.test.ts`). Their verdict: "lets leave it like that for now".
**Acceptance criteria:**
- [x] Image prompt delivered (transparent background); when the owner supplies the picture, it is the window and app icon. Evidence: prompt in `design/logo/prompt.md`; instead of supplying a picture the owner picked a drawing made with them, now the window and app icon (`tests/integration/app-icon.test.ts`; checked inside the built exe).

### U-07: Theme Studio button inside Spotify · status: done (2026-12-12; ADR-0025: a waiting helper, not a link type)
**Acceptance criteria:**
- [x] A small button in Spotify's top bar opens Theme Studio; one click to remove. Evidence: owner on their Spotify: "It opened Theme Studio";
      `tests/system/button.spec.ts` (add, press, remove in the built app).
- [x] The helper that waits for it costs next to nothing (no window, no web view; measured). Evidence (release build, 20 s idle):
      1.5 MB private memory, 0 ms processor time, 4 threads, no window, no web view process.

### U-08: Name ideas · status: done (2026-12-12: "Morphfy JS", for now)
**Acceptance criteria:**
- [x] A list of name ideas; the owner picks; the name is changed in one place (`APP_TITLE`) with its tests. Evidence: `owner-log/ideas.md` X13 to X19; the owner: "lets for now name it Morphfy JS"; `tests/integration/app-name.test.ts`. Not one place after all: window config, installer, Spotify button and release check name it too, and that test holds them together.

### U-09: Longer name and a personal welcome · status: done (2026-12-12)
- [x] The app is called "Morphfy JS Atelier" everywhere it is shown (`app-name.test.ts`); shortcuts with either older name are cleared away (`shortcuts_from_before_the_rename_are_cleared_away`).
- [x] The welcome says "Welcome <name>" with "to Morphfy JS Atelier" smaller under it; no name → "Welcome" (`Welcome.test.tsx`).
- [x] Settings has "What should the app call you?", remembered, kept by "back to the original look" (`appSettings.test.ts`, `App.welcome.test.tsx`).
- [x] A flowing script greeting like the owner's picture, shipped inside the app; the app name under it in the plain app font; no "click to skip" words, though a click or key still skips (e2e `zoom.spec.ts`, `Welcome.test.tsx`).

### U-11: Window polish · status: done (2026-12-13, owner report)
**Acceptance criteria:**
- [x] With every menu open the page itself cannot scroll. Evidence: e2e `shell.spec.ts` (was 11,745 px past the window: hidden inputs escaped the scrolling column).
- [x] The compare switches never overlap, also with large text. Evidence: `shell.spec.ts`, three widths.
- [x] Apply grows a little under the cursor. Evidence: `shell.spec.ts`.
- [x] The bottom line says the app's version. Evidence: `shell.spec.ts`, `App.appUpdate.test.tsx`, system `smoke.spec.ts` (Tauri's own number).

### U-12: The compare slider below the preview · status: built (2026-12-13), owner to try
- [x] The slider clears the preview's frame at three window sizes (it was covered: no gap at all). Evidence: `shell.spec.ts` regression.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-01 | The layout already followed the window (stacking at 760 px), so the new tests passed at once; to be sure they can fail I planted `min-width: 700px` on the window frame and saw them go red (sideways spill at 480/320), then restored. The only real fix: the desktop window refused to shrink below 960×640, now 360×480. Review (inline): no blockers | this commit |
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-02 | `appSettings.ts` (5 themes, 3 sizes, 4 fonts, load/save), `screens/Settings.tsx`, a Settings button next to Part editor; the choice is written as CSS variables on `<html>` and every font size is `calc(Npx * var(--text-scale))`. **Decision (technical):** remembered in the window's `localStorage`, not a file: no Rust change, no new adapter, and a settings file would add nothing for one owner. **Bug found by looking at it in the browser pane:** the preview drew over the Settings screen (`.stage{display:grid}` beats `hidden`); regression test `the Settings screen replaces the preview…` went red, `.stage[hidden]{display:none}`, green. Mutation: removing the save call → `remembers the choice` red, restored → green. Large text + gothic theme fit at 320–1440 px (e2e). Review (inline): no blockers | this commit |
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-03 | `decorations: false` in `tauri.conf.json`; capabilities add minimise, toggle-maximise, close, start-dragging, is-maximised. UI side: `TitleBar` (drag region + three real buttons with SVG icons), `WindowControls` seam in `src/adapters/windowControls.ts` (real, fake, and `windowControls()` chooser; deliberately not part of `Adapters`). The app draws the bar only when given a window (`App window=…`), so older unit tests are untouched. **Mutation:** removing `allow-toggle-maximize` made the two maximise system tests red; restored, green. Double-click maximise is Tauri's own drag-region behaviour and works in the real app (system test). Review (inline): no blockers; nit: resize-follow listens on `window` resize (fine for snap and double-click) | this commit |
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-04 | `Welcome` overlay: glowing Playfair Display lettering (already bundled; a true blackletter font would need a download, to ask the owner), eight CSS drips that grow and end in a drop, glow colour follows the app theme. **Decision:** it never blocks (`pointer-events:none`) and any click/key skips it, so it cannot trap the owner or the system tests. New setting "Say hello when the app opens" (default on). Review (inline): no blockers; nit: "Click anywhere to skip" overlaps the preview when the window is short | this commit |
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-05 | `sounds.ts`: declarative recipes (wave, pitch glide, filter) played with Web Audio; the player is injectable (fake audio context in tests). Quack on Apply; 6 surprises with a 12 % chance, 8 s cooldown; unlock on first pointer/key; Sounds switch in Settings. Regression test: a browser without audio never crashes. **Not verifiable by me:** how it sounds (headless); the owner should listen and say if the quack needs changing. Review (inline): no blockers | this commit |
| 2026-12-12 | Sonnet 5.5 | U-07 | Button in Spotify + waiting helper (`button.rs`, `window.rs`), Settings switch. Red-green: helper (7 tests), failed-apply clean-up, Settings; regressions red-green-red-green: an old helper is replaced on start, a press brings a minimised window to the front. Real press on the owner's Spotify worked. Note: until the released version is installed and opened, the owner's button runs the release build in `src-tauri/target/release` (a running helper locks that file; rename it before a release build). Inline review: no blockers; nits kept: a failed "start with Windows" shows as not added until Settings is reopened; the button can be added while an apply is running. | this commit |
| 2026-12-12 | Sonnet 5.5 | U-07 fix | Owner: the window opened behind Spotify. Recorder on their PC: an open window came forward, a freshly started one did not. Fix: the helper starts the app with `--from-button` and the app brings itself forward; the Alt tap (which could leave the window in menu mode and hang it, also seen in the GitHub run of the previous commit) is now a zero-distance mouse move. `button.spec.ts` regression red-green-red-green (`behind-window.ps1`); full `test:system` green. Inline review: no blockers. | this commit |
| 2026-12-12 | Sonnet 5.5 | U-09 | Rename by script over shown text (hidden names unchanged). Red first: 7 UI tests and the Rust shortcut test. Ballet + Pinyon Script (OFL, 5.3.1, npm). Thin lettering was unreadable over the busy window, so the welcome backdrop is now nearly solid. System test "opens in front" failed once: it also required keyboard focus, so a click elsewhere failed a good build; reproduced with a third window (old check "behind", new "in front", app above the stand-in both times). Gates: check, e2e 133, system 10/10. Inline review: no blockers. |
| 2026-12-12 | Sonnet 5.5 | U-07 test | The release of `7fb10ae` stopped on the build machine: the stand-in was refused the front ("inconclusive"). Reproduced by ignoring its first two requests (old script: inconclusive); it now asks again for a few seconds (new: in front, with and without the fault). |
| 2026-12-13 | Sonnet 5.5 | U-10 (eyedropper) | Owner: the eyedropper in the colour pop-up did nothing. WebView2 158.0.4370.61 rejects `EyeDropper.open()` at once (Microsoft reports 5810, 5825). The window now starts with `msWebView2EnableMinimalWindow` off (Tauri's own default options kept, `window-config.test.ts`). System `eyedropper.spec.ts` red, green, red, green. Also checked once with real clicks on the pop-up's own button: a pink square picked gave `#ff00ff`; without the setting the swatch stayed `#000000`. The button test then got "no window" while the owner's older copy was open: two copies that start the engine differently cannot share its profile. Its test copy now has its own (red with the shared profile, green with its own). Inline review: no blockers. | this commit |
| 2026-12-13 | Sonnet 5.5 | U-11 | Six browser tests red first (11,745 px of page scroll; switches squeezed at 1024/1280/1600; no growth; no version). Fixes: `position: relative` on the left column, compare switches as wide as their words, `scale(1.07)` on Apply, `appVersion()` adapter (Tauri `getVersion`, allowed by `core:default`). All green, and the real app's 12 spec files. Inline review: no blockers. | this commit |
| 2026-12-13 | Sonnet 5.5 | U-12 | Red (gap 0 px), green. Inline review: no blockers. | this commit |
