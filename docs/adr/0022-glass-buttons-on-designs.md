# 0022. A button style on designs (glass buttons)

- Status: Accepted (point 3's "the selected pill stays solid" replaced by ADR-0023)
- Date: 2026-12-12
- Decided by: the owner (chat, 2026-12-12: "make it so i can choose whether to be glass or solid color", with a picture of Home, the search bar, Create and the library pills; asked, and said yes to one new setting saved with each design, adding the play, shuffle and other player buttons too). The shape is Claude's.
- Related: ADR-0021 (the same pattern for menus), ADR-0015 (theme file format), ADR-0018 (Spotify hooks), ADR-0011 (Phase B may not change the format without the owner), I-016

## Context
After glass menus, the owner wants Spotify's buttons to be glass or solid, and "more options for customizing". The choice is per design and format v1 has no place for it.

## Decision
1. **One optional field `buttons` on a design** (format stays `schemaVersion: 1`). Absent means every button is solid: every saved design renders byte-for-byte as before.
2. Shape: `buttons: { glass: ('top-bar' | 'library' | 'player')[], clarity: number, blur: number }`. The owner picks per group; see-through (0 to 0.85) and blur (0 to 40 px) are shared.
3. Groups: `top-bar` = Home and the search box; `library` = + Create and the library filter pills (the selected pill stays solid); `player` = play/pause (keeps the accent), skip, shuffle, repeat (and the 15-second jumps).
4. Readability (ADR-0005): words sit on the same colour as glass menus, so rule C7 applies (the engine makes glass less see-through when needed); the play icon is black or white, whichever reads better on the mix.
5. CSS goes only through `user.css`, on recorded class names, test ids and `data-encore-id` (ADR-0018).

## Consequences
- `docs/reference/theme-file-format.md`, `engine-api.md` and `readability-rules.md` change with the code.
- Older Theme Studio versions ignore the field.
- The real Spotify markup is inferred from its code until the owner looks (I-016 U-02).
