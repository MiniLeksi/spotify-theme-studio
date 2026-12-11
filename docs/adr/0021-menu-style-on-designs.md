# 0021. A menu style on designs (glass menus)

- Status: Accepted
- Date: 2026-12-11
- Decided by: the owner (chat, 2026-12-11: wants the three-dots menu and other pop-up menus to have a glass effect / transparency, as a choice between frosted glass and a colour tint, with sliders; and said yes to one small addition to how a design is saved). The shape is Claude's.
- Related: ADR-0015 (theme file format), ADR-0019 (precedent: one optional field, format stays v1), ADR-0011 (Phase B may not change the format without the owner), I-013

## Context
The owner wants Spotify's pop-up menus (the three-dots "more options" menu, right-click menus, dropdowns) to be see-through. The look is a **per-design** choice, like the wallpaper. Format v1 has no place for it.

## Decision
1. **One optional field `menus` on a design** (format stays `schemaVersion: 1`, like ADR-0019). Absent means "Normal": the design renders exactly as before, so **every saved design keeps working and renders byte-for-byte the same**.
2. Shape: `menus: { style: 'normal' | 'frosted' | 'tinted', clarity: number, blur: number }`. `clarity` 0 to 1 is how see-through the menu is (1 would be invisible, so the UI limits it to 0.85); `blur` 0 to 40 px, used by `frosted` only; `tinted` uses the design's own colour for the tint (a separate tint colour is a later option, not part of this decision).
3. The validator (`parseTheme`) lists plain-word problems for a bad style or out-of-range number; it never throws, and a damaged value in a file does not stop the rest of the design loading.
4. Readability (ADR-0005) still holds: the menu text colour is checked against the menu's **worst case** backdrop (the least-clear mix of the menu colour and the design's page colour), and the engine raises the menu's opaqueness if needed, saying so in `adjustments`, as it does for the wallpaper (rule C6).
5. The CSS goes only through the Spicetify theme (`user.css`), on Spotify's recorded menu classes (ADR-0018), never by touching Spotify's files.

## Consequences
- The format gains one optional field; `docs/reference/theme-file-format.md` and `engine-api.md` are updated in the same commit as the code.
- Old Theme Studio versions would ignore the field (unknown keys are ignored), so going back to an older version never breaks a design.
- If the owner later wants other looks (other effects, a separate tint colour), the owner is asked again (their instruction); they extend `style` and are a new ADR only if the shape changes.
