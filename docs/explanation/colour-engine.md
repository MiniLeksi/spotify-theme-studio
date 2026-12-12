# How the colour engine thinks

*Explanation · the normative rules are in [reference/readability-rules.md](../reference/readability-rules.md)*

## Why OKLCH and not HSL

HSL "lightness" lies: HSL yellow at 50% looks far brighter than HSL blue at 50%. If we built shades in HSL,
a blue theme and a yellow theme with the same numbers would have very different readability.
**OKLCH** (L = perceived lightness, C = colourfulness, H = hue) is designed so equal L *looks* equally bright.
So the generator works in OKLCH, and only converts to sRGB hex at the very end. ([ADR-0005](../adr/0005-colour-engine-oklch-wcag.md))

## From one colour to a full scheme

The seed gives a hue H and a colourfulness C. Each **role** (background, card, text…) gets a target L and a
fraction of C at the same H. Dark mode uses low L for surfaces and high L for text; light mode mirrors that.
The accent (buttons) keeps the seed's own C. If it's too dark or too light to read against its label, only
its L is nudged. The exact targets are a table in `src/engine/scheme.ts`, tuned during Phase A and copied into
the reference page.

## From a photo to a scheme

1. The UI downscales to about 128 px so it's fast and noise averages out. See-through pixels (PNG cut-outs) are skipped.
2. Every pixel is counted into a 32×32×32 colour **histogram** (5 bits per channel). After this one pass the cost no longer
   depends on the photo's size, and a flat colour comes back exactly (each bucket keeps its mean colour, not its corner).
3. The occupied buckets go to a weighted **k-means, k = 6, in OKLab** (where distance ≈ perceived difference), started with
   k-means++ from a fixed seed, so the same photo always gives the same palette (that matters for tests). The swatches come
   back biggest area first; swatch 0 is the **dominant** colour.
4. **The accent** (`pickAccent`) is the swatch with the best `chroma × share^0.3`: colourful wins, but a speck can't beat a real
   area. Very dark or very light colours score half, because they make weak buttons. If every swatch is grey (chroma < 0.03),
   the dominant colour is the accent. The owner can pick another swatch (saved as `source.accentIndex`).
5. `schemeFromPhoto` hands the **dominant colour to the surfaces** and the **accent to the buttons** through the same role table
   as "One colour" (`schemeFromColours`). The photo only *chooses the two seeds*, so photo themes are as readable as one-colour
   themes: 0 of 400 random photo palettes needed a readability fix (a test).

Changed from the plan [inferred, by working the plan's formula on the beige-and-orange test picture]: the score uses `share^0.3` instead of `share × (0.3 + chroma)` with a 5 % floor,
because the plan's formula let a big dull area beat a small vivid one, which is the opposite of what an accent is for.
## Readability enforcement

After a scheme is built, every rule in [readability-rules](../reference/readability-rules.md) is checked with the
WCAG 2.x contrast ratio. On failure, only L is moved, in small steps, toward more contrast, until the rule
passes. Hue and colourfulness are never touched, so the theme keeps its character. Each fix is reported so the UI
can show a small "adjusted for readability" note.

The direction is fixed by the theme's mode: in a dark theme, text only ever gets lighter and backgrounds only ever
darker (the reverse in light mode). An earlier, more "local" idea (move each text colour away from whichever
background it fails on) looked reasonable but could pull one background two ways at once and never finish; a
property test over 300 random schemes caught it before it shipped. One direction per mode means every step helps
every rule, so the fix always finishes.

## Wallpaper

*Code: `src/engine/wallpaper.ts` (rule C6, the look's CSS) and `render.ts` section 7 (the layers). Reference: readability-rules.md C6.*

The spike proved the mechanism (spike-findings finding 5): the photo sits on the page itself, the window frame blurs it with
`backdrop-filter`, and Spotify's panels become see-through. Morphfy JS Atelier keeps that and adds the owner's looks:

| Layer (bottom → top) | What it is | Why there |
|---|---|---|
| Photo on `<body>` | data URI; Duotone adds a theme-colour layer blended as "color", Faded a dark vignette | Layers under the frame get blurred and filtered with the photo |
| Frame filter | `backdrop-filter: blur(…) <look>`: one list, so a look never drops the blur | The prototype bug of I-002 U-09 |
| Frame colour | `sidebar` at **dim** (the darken slider), then film grain | One number for "how much the photo shows" |
| Panels | `main` 35 %, player 50 %, hover rows `highlight` 60 % over the main panel | Panels read as surfaces, the photo still shows |

**One model for drawing and checking.** The engine computes what each photo colour looks like through these exact layers, using the
published formulas of the CSS filters (grayscale, contrast, saturate, brightness, sepia) and of the "color" blend mode, and checks text and
secondary text against every result. The CSS and the check share their numbers (`PANEL_ALPHA`, `VIGNETTE_ALPHA`, `GRAIN_MAX_ALPHA`), so
they can't drift apart. If text fails, the engine darkens the wallpaper first (the owner's choice), then moves text lightness.

**Changed from the prototype** (decided during I-004 U-02):
- The frame's own tint and the darken layer are now one layer, so "darken 55 %" means exactly 55 % of the frame colour over the photo.
  Panels add their colour on top: about 71 % coverage under the main view at the default, close to the spike's 69 %.
- **Film grain is opaque grey noise at up to 20 % opacity** (the prototype drew half-transparent noise at 35 %). The 300-case property
  test found that strong grain, which sits above the darken layer, could make text unfixable; capped like this it never can.
  How strong the grain looks is for the owner to judge in the Photo tab (I-004 U-04).
- `[inferred]` Browsers apply these CSS filters in sRGB here; the real look is checked on Spotify at the M1 acceptance check.
