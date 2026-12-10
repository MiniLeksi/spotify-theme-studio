# 0003. Photo mode = extracted palette + optional wallpaper

- Status: Accepted
- Date: 2026-12-10
- Decided by: owner
- Related: intents/I-004, ADR-0005

## Context
"Upload a photo and adapt the whole interface to match" can mean colours only, the photo as background, or both.

## Decision
A photo always produces a colour scheme, extracted and then made readable. A per-theme toggle also shows the photo
behind Spotify, with blur (0–64 px) and dim (0–0.9) sliders. Readability rule C6 guarantees text stays readable over the wallpaper.

## Alternatives considered
| Option | Why not |
|---|---|
| Palette only | Loses the "my photo in Spotify" effect the owner wants |
| Wallpaper only | Default green accents clash with most photos |

## Consequences
− The wallpaper depends on Spotify CSS class names (risk R2) and may break on Spotify updates. The palette part won't.
