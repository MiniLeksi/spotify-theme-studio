---
done: true
---
# I-017: Palette themes and gradients

- Status: **done** 2026-12-12 (the owner signed off version 1.0 on 2026-12-12). Before that: built; waits for the owner to look
- Milestone: after M6 · Phase: B
- Related ADRs: 0024, 0005, 0015

## Intent
The owner sent six colour palettes and asked for new app themes, new templates and gradients on both (2026-12-12).

## Units

### U-01: Background gradient on designs · status: done
- [x] Optional `gradient` on a design, validated; absent renders as before. Evidence: `theme.test.ts` "gradient", `render.test.ts` "a background gradient", photo snapshots unchanged.
- [x] Text stays readable over any gradient. Evidence: `gradient.test.ts` "readableDim".
- [x] A Gradient menu: on/off, 2–4 colours, direction, soften; the preview follows. Evidence: `App.gradient.test.tsx`.
- [ ] The owner has seen it on real Spotify.

### U-02: Six templates · status: done
- [x] Built from the palettes' colour codes, each with a gradient, readable with no adjustments. Evidence: `templates.test.ts`.

### U-03: Six app themes · status: done
- [x] Each with a fade behind the window; text stays readable on it and on the see-through cards. Evidence: `appSettings.test.ts` "app themes with a gradient".

## Bolt log
| Date | Model | Unit | What happened | Commit |
|---|---|---|---|---|
| 2026-12-12 | Sonnet 5.5 (Phase B) | U-01 to U-03 | Format change approved by the owner's request and answer "Background only". Looked at all six templates and app themes in the preview (screenshots). Gate: `npm run check`, `npx playwright test`, `npm run test:perf` green. Review (inline): no blockers; one bug found in review (a template's gradient stayed after picking a new colour), fixed with `regression:` test in `App.gradient.test.tsx`, verified red → green → red → green. Bright palette ends are softened for readability (45–69 % cover on the dark templates). **Not yet seen on real Spotify** | this commit |
