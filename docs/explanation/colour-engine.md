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

1. Downscale to about 128 px so it's fast and noise averages out.
2. Convert pixels to **OKLab** (the Cartesian twin of OKLCH, where distance ≈ perceived difference).
3. **k-means, k = 6**, with deterministic seeding (k-means++ with a fixed seed), so the same photo always gives the same result.
   That matters for tests.
4. Score each cluster by `share of pixels × (0.3 + chroma)`. The best scorer with share ≥ 5% becomes the
   accent. The cluster with the largest share gives the surface hue.
5. Hand the surface hue and accent to the same role table as "One colour". The photo only *chooses the seeds*.
   This keeps photo themes as readable as template themes.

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

With wallpaper on, surfaces become translucent (alpha from the *dim* slider) over a blurred copy of the photo.
Contrast for text is then checked against the **worst case**: the lightest extracted colour under the
dim overlay. Wallpaper can't make text unreadable.
