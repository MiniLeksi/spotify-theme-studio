# 0011. Build in two phases: Opus then Sonnet

- Status: Accepted
- Date: 2026-12-10
- Decided by: owner (the split); Claude (what goes in which phase)
- Related: HANDOFF.md

## Decision
- **Phase A, Claude Opus**: everything design-heavy or risky. The spike against real Spotify, scaffolding, architecture
  boundaries, the colour engine (incl. photo extraction), the Spicetify adapter, the theme store, and M1 end-to-end.
  It ends by writing precise unit contracts for Phase B.
- **Phase B, Claude Sonnet**: feature work on top of the stable core. Templates and My themes UI, photo UI and wallpaper,
  safety and polish screens, tutorials, release build.
- Gate between phases: `npm run check` green, M1 verified by the owner on real Spotify, everything pushed, HANDOFF updated.

## Consequences
Sonnet must not change the engine's public API, the theme file format, or any ADR without escalating (ask-the-human).
Engine bugs found in Phase B are fixed minimally, test first, and logged in the intent's bolt log.
