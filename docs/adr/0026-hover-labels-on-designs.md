# 0026. One optional `hoverLabels` field on designs

- Status: Accepted
- Date: 2026-12-12
- Decided by: the owner (chat, 2026-12-12: hover labels "either solid color following the mian color, or be frosted", in an existing menu; dialog:
  "main colour" means the picked colour, and the new saved setting is fine). The shape is Claude's.
- Related: [ADR-0021](0021-menu-style-on-designs.md) (glass menus)

## Context
The little names that show when the mouse rests on a button stayed as Spotify draws them: making them part of the glass menus had left their
text floating over the page. The owner wants to choose their look.

## Decision
1. Designs gain an optional `hoverLabels`: `"solid"` or `"frosted"`. Absent means Spotify's own look, so older designs render byte for byte as before.
2. **Solid** is the design's accent colour (the colour the owner picked) with black or white text, whichever reads better (always at least 4.5:1).
3. **Frosted** is the frosted menu look at its default strengths, kept readable by rule C7.
4. The choice sits inside the **Menus** menu and is independent of the menu style. The theme format stays version 1.

## Alternatives considered
| Option | Why not |
|---|---|
| A third value inside `menus` | Labels must work when menus are Normal, and `menus` is absent then |
| Sliders for the labels | Small, short-lived boxes; two looks are what was asked for |

## Consequences
- A design saved with `hoverLabels` is not understood by versions before this one (they ignore the field).
- The selectors follow Spotify 1.3.13 (`.main-contextMenu-tippy`, `[data-encore-id="tooltip"]`); a Spotify update can change them.
