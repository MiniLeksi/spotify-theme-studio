---
name: palette-rules
description: Invariants and test obligations for Theme Studio's colour engine (OKLCH scheme generation, photo palette extraction, WCAG readability enforcement, theme file schema). Use whenever touching src/engine/, colour roles, templates, contrast thresholds or the theme file format.
---

# Colour engine invariants

Normative docs: `docs/reference/readability-rules.md`, `docs/reference/colour-roles.md`, `docs/reference/theme-file-format.md`.
Background: `docs/explanation/colour-engine.md`. Decision: ADR-0005.

## Invariants (each one has a test; never weaken one without an ADR)
1. **Readable always**: every scheme leaving the engine passes C1–C6. Property-tested over seeded random inputs.
2. **Only lightness moves** when fixing contrast. Hue and chroma are preserved, within gamut clamping.
3. **Deterministic**: the same input gives byte-identical output. No `Math.random()` without the seeded PRNG.
4. **Pure**: `src/engine` imports nothing from React, Tauri, the DOM, `fs` or the network. Pixels come in as `Uint8ClampedArray`.
5. **Every role always present** in the output, as lowercase `#rrggbb`.
6. **Adjustments are explained**: every lightness change appends a plain-language note to `theme.adjustments`.
7. **Schema changes** bump `schemaVersion`, add a migration and an ADR, and update the theme-file reference in the same commit.

## Test obligations for any engine change
- Unit tests for the changed function, including edge seeds: black, white, pure greys, pure sRGB primaries, `#ffff00`, `#1db954`.
- Property test (≥200 seeded cases) when the generator changes.
- Snapshot tests for `render.ts` output. Update snapshots only on purpose, and say why in the commit body.
- Performance: `extractPalette` on 128×128 stays under 50 ms.

## Template seeds
Changing a template seed needs a test that it passes readability with **zero** adjustments.
