# 0018. Reach Spotify's parts only through hooks recorded from the owner's Spotify version

- Status: Accepted
- Date: 2026-12-11
- Decided by: Claude (technical; flagged to the owner in plain words). Extends point "Selectors" of ADR-0014; does not replace it
- Related: ADR-0001, ADR-0014, [spike findings](../explanation/spike-findings.md), [parts](../reference/parts.md), [icons](../reference/icons.md), [testing](../reference/testing.md) §1, risk R8, I-006 U-01, I-007 U-01, I-002 U-06

## Context
ADR-0014 says part selectors come from Spicetify's css-map names and Spotify's own design tokens, never from hashed class names
unless marked fragile `[doc]`. Building the catalogues showed that this is not enough on its own `[observed]`:
- class names cannot tell play from pause, or most player-bar buttons apart (I-007 U-01);
- Spotify 1.3.13 sets the lyrics colours **inline** on an element with a scrambled class name (M1 check, c12dce8);
- a misspelt or renamed class silently styles nothing, and nobody notices until the owner does (risk R8).

## Decision
`user.css` may target Spotify only through these hooks. Hooks 1–3 are **recorded from the owner's Spotify version** into
`tests/fixtures/spotify-<version>/` and **checked by a test** (`tests/integration/render-selectors.test.ts`):
1. Spicetify css-map class names (`classes.txt`), plus Spotify's own `encore-*` and `Root__*` names and plain element names.
2. Spotify's `data-testid` values (`testids.txt`), read from Spicetify's untouched extracted copy of Spotify's interface.
3. The **first few characters** of a drawing's path where only the shape tells two icons apart (`icon-paths.txt`, play vs pause), matched
   with `svg:has(path[d^="…"])`; never the whole artwork.
4. An **inline style property** Spotify itself sets (`[style*="--lyrics-color-background"]`), when that is the only stable marker.
   This one has no fixture file; a real-browser test of the recorded markup guards it (`tests/e2e/user-css.spec.ts`).
5. Hashed class names only inside the marked "Version-fragile" block of `render.ts`, where a miss is harmless.
After a Spotify update, all fixture files are recorded again together, and the test points at the new folder.

## Alternatives considered
| Option | Why not |
|---|---|
| Css-map names only (ADR-0014 as written) | Leaves play/pause, most player buttons and the lyrics background unthemable (the owner reported exactly these at M1) |
| Hashed class names everywhere | Break on every Spotify update, silently |
| Text labels (`aria-label="Play"`) | Translated: depend on Spotify's language |
| A Spicetify extension (JavaScript inside Spotify) that tags elements | More moving parts inside Spotify, harder to restore; the theme-only route is enough so far (ADR-0001) |

## Consequences
+ A typo or a renamed hook fails a test, not the owner's Spotify. The M1 gaps were fixable without hacks.
− After a Spotify update, someone (Claude) re-records three fixture files and re-runs the real-Spotify checklist.
− Hooks 3 and 4 depend on Spotify's internals more than class names do; each such rule carries a comment saying what it matches and why.
Revisit if Spicetify starts shipping stable names for these parts, or if a Spotify update removes a hook with no replacement.
