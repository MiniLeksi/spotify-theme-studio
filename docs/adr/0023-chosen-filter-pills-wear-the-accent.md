# 0023. A chosen filter pill wears the accent colour

- Status: Accepted
- Date: 2026-12-12
- Decided by: the owner (chat, 2026-12-12: "when selected its not showing glass or color, it stays the original ... when selected to get the color - even when frosted it gets the primary/main color").
- Related: ADR-0022 (its point 3 said the selected pill stays solid; this replaces that part), I-016

## Context
Spotify paints a chosen pill (Playlists, All…) white with its own inverted colour set, so it ignored the design.

## Decision
A chosen pill is filled with the design's accent (`button`), with black or white words. With glass on the library buttons, the
library's chosen pill is the same accent as glass, never clearer than 30 % (0.7 opacity) so it stays easy to spot. This applies to
every design, with or without glass buttons.

## Consequences
- Every design's `user.css` gains the rule; the theme file format and the engine's public API do not change.
- A chosen pill no longer looks like Spotify's original in any design.
