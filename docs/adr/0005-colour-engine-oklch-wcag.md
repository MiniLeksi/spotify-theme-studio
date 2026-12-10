# 0005. Colour engine in OKLCH with enforced WCAG contrast

- Status: Accepted
- Date: 2026-12-10
- Decided by: Claude (flagged for owner review)
- Related: docs/explanation/colour-engine.md, docs/reference/readability-rules.md

## Context
Photo-derived and single-colour themes fail mostly in one way: text becomes hard to read. HSL makes equal "lightness"
look unequal across hues `[prior]`.

## Decision
All scheme generation happens in OKLCH/OKLab and is converted to sRGB hex last. Every theme passes the rules in
`readability-rules.md` (WCAG 2.x ratios: 7:1 text, 4.5:1 subtext, 3:1 button). On failure, only lightness is adjusted.
Photo extraction uses deterministic k-means (k=6) in OKLab. The colour maths is hand-written with no colour library,
because it's small, well-specified and fully unit-tested.

## Alternatives considered
| Option | Why not |
|---|---|
| HSL generation | Uneven perceived brightness across hues |
| APCA instead of WCAG 2 | Better model, but the standard isn't final. WCAG 2 is conservative and simple to test |
| `culori`/`chroma-js` libraries | Fine choices. Hand-rolled avoids a dependency for ~200 lines. Phase A may switch, with an ADR, if tests get hard |

## Consequences
+ Readable themes are guaranteed by tests, not by luck.
− Some vivid photo colours get toned in lightness. The UI shows an "adjusted for readability" note.
