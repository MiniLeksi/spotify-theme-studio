# 0019. A "force" option on part styles (one optional field, format stays v1)

- Status: Accepted
- Date: 2026-12-11
- Decided by: the owner asked for the behaviour (M2 sign-off dialog); the technical shape is Claude's. Touches the theme file format (ADR-0015) with one optional, additive field, so it is recorded here as ADR-0011 requires
- Related: ADR-0011, ADR-0014, ADR-0015, I-006 U-07

## Context
At the M2 sign-off the owner said: when a global setting such as the global font is chosen, there must be a checkbox to overwrite the
existing styling and force the choice, "for everything, not just font". The first part rules (`!important`, class selectors, `X, X *` for text)
lose in two cases `[inferred]`: Spotify has a more specific rule for an element, and elements outside `.Root__top-container`
(pop-ups, menus drawn into the page's body) are not reached by the global font at all.

## Decision
`PartStyle` gets an optional `force: boolean` (default off). Rendering with `force: true`:
- every selector of the part is prefixed with `html body` and given ID-level strength with `:not(#\#)` (an ID selector that matches nothing; specificity (1,0,0)), so
  no class-based rule of Spotify's can win, even another `!important` one;
- text and icon parts also reach everything inside them (`… *`); **Surfaces and buttons are forced on themselves only**, so their children keep their own looks;
- `everything` becomes `html body` and `html body *`: the whole window, pop-ups included.
Without `force` (or `force: false`) the CSS is byte-for-byte what it was before (a regression test). The field is validated (`parts.<id>.force must be true or false`),
read and written by the same code as every other field, and `schemaVersion` stays 1: older files stay valid, and an older app simply ignores the field.

## Alternatives considered
| Option | Why not |
|---|---|
| A global "force everything" switch | The owner asked for it per setting ("for everything, not just font") |
| Always force | Flattens details (a forced surface colour on every child), and makes part colours fight each other |
| Raise specificity by repeating the class (`.a.a`) | Weaker than an ID boost, and breaks for attribute selectors |

## Consequences
+ One checkbox per part in the inspector; the rule is explainable in one sentence.
+ No format version bump, no migration.
− A forced global font also reaches elements that were meant to keep their own font (code boxes, icon fonts if Spotify uses any `[inferred]`: it draws icons as SVG). Unticking undoes it.
− Needs a real-Spotify check per forced part group (done for `everything` with the owner).
