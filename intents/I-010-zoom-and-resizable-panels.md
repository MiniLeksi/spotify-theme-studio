---
done: true
---
# I-010: Zoom the whole app and resize the left panel

- Status: **done** 2026-12-12 (the owner signed off version 1.0 on 2026-12-12). Before that: in progress (built and unit/e2e tested; the real-app system test and the owner's look are left)
- Milestone: with M4 · Phase: B (Sonnet)
- Related ADRs: none

## Intent
The owner asked (2026-12-11) for zoom + and − buttons that scale the whole window (buttons, text, everything, like an accessibility zoom), and for drag handles to resize boxes such as the left panel, with the text growing as the panel gets wider.

## Units

### U-01: Zoom buttons · status: built
- [x] − 100 % + in the title bar and in Settings; Ctrl and + / − / 0; remembered; 50 % to 300 %. Evidence: `zoom.test.ts`, `App.zoom.test.tsx`, `TitleBar.test.tsx`, e2e `zoom.spec.ts` (CSS zoom in a plain page).
- [x] The real window zooms its webview (`getCurrentWebview().setZoom`, permission `core:webview:allow-set-webview-zoom` added). Evidence: `windowControls.test.ts` (mocked).
- [x] **System test in the built app:** zoom in, `window.innerWidth` shrinks and returns on zoom out. Evidence: `tests/system/zoom.spec.ts` green; red with `core:webview:allow-set-webview-zoom` removed ("zooming in did not shrink window.innerWidth"); green again after restoring it.

### U-02: Resizable left panel · status: built
- [x] A drag edge (mouse, arrow keys, Home / double-click to reset) on the colour, photo and part-editor screens; width 200 to 720 px, remembered; the panel and its text scale with the width (`zoom: var(--panel-grow)`); hidden when the layout stacks (≤ 760 px). Evidence: `PanelResizer.test.tsx`, `App.zoom.test.tsx`, e2e `dragging the edge…`, `…keyboard in the part editor…`, `…phone width…`.
- [ ] Other boxes (Compare view, Inspector list) are not resizable yet; only the left column is. Ask the owner if more is wanted.

## Bolt log
| Date | Model | Units | Result | Commits |
|---|---|---|---|---|
| 2026-12-11 | Sonnet 5.5 (Phase B) | U-01, U-02 | `zoom.ts`, settings `zoom` and `panelWidth`, `WindowControls.setZoom` (+ `cssZoomWindow` for a plain page), title-bar and Settings zoom buttons, `PanelResizer`, CSS `--panel-width` / `--panel-grow`. **Decisions:** panel text growth is done with CSS `zoom` on the panel (everything in it scales, not just font sizes); real zoom is the webview zoom so media queries react. **Found while testing:** a later `.bench` rule broke the stacked phone layout (fixed with a min-width media query); fixed 20 px headings did not grow with `--text-scale`, hence `zoom`. Review (inline): no blockers | this commit |
