# 0027. A third button style: tinted

- Status: Accepted
- Date: 2026-12-13
- Decided by: the owner (chat, 2026-12-13: "in buttons add the tinted option just like the menus"; asked, and said yes to one more line in the saved design). The shape is Claude's.
- Related: ADR-0022 (the `buttons` field, extended here), ADR-0021 (the tinted menus), ADR-0015 (theme file format), ADR-0011 (why the owner was asked)

## Context
Buttons could be Solid or Glass. Menus also have Tinted, and the owner wants the same choice for buttons.

## Decision
1. **One optional list `buttons.tinted`** beside `buttons.glass` (format stays `schemaVersion: 1`). A group is in one list or neither (solid), never both.
2. Tinted is what it is on menus: the see-through menu colour washed with 18 % of the accent, **no blur**. See-through is shared with glass; Blur applies to glass only.
3. Readability: rule C7 with the tinted look, as for menus. The play button keeps the accent, see-through.
4. A design without tinted groups writes byte-for-byte the same stylesheet as before.

## Consequences
- An older copy of the app draws tinted groups as solid and keeps the field when it opens the file. If the owner presses **Save changes** on such a design in the older copy, the tint is dropped.
