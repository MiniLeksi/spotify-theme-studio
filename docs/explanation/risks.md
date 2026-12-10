# Risks and assumptions

*Explanation · ranked by how much they hurt if wrong. Update after the I-001 spike.*

| # | Risk / assumption | Evidence | If wrong | How we find out | Status |
|---|---|---|---|---|---|
| R1 | Spicetify colour variables recolour *the whole* interface. Some Spotify parts may have hard-coded colours | `[prior]` | Patchy themes, e.g. green bits left over | I-001 spike: garish test theme, check every screen | **mitigated** 2026-12-10: `color.ini` alone recolours almost nothing on Spotify 1.3.13, but a token bridge in our `user.css` recoloured all 7 checked screens. Residue: album-art areas (lyrics, Now Playing card, headers) and ~200 hard-coded greens on rarer screens. [spike-findings](spike-findings.md) |
| R2 | Wallpaper CSS relies on Spotify's internal class names, which change between versions | `[prior]` | Wallpaper breaks after a Spotify update while colours keep working | I-001 spike; keep wallpaper CSS small, isolated and documented | open, **sized** 2026-12-10: the wallpaper needs only `body`, `.Root__top-container`, `.Root__nav-bar`, `.Root__now-playing-bar` + the token bridge ([spike-findings](spike-findings.md) finding 5) |
| R3 | Spicetify keeps supporting new Spotify versions | `[doc]` releases continued through 2026 | App stops working until Spicetify updates | Out of our hands; Restore button is the fallback | accepted |
| R4 | Modifying the Spotify client breaks Spotify's terms of service | `[prior]` | Small account risk; bans for this are rare | Owner accepted by choosing Spicetify | accepted |
| R5 | Owner's Spotify was the Microsoft Store build (observed 2026-12-10), which Spicetify can't patch reliably | `[observed]` | Nothing can be applied | I-001 U-01: owner switches to the spotify.com installer | **closed** 2026-12-10: desktop build installed, Store build gone |
| R6 | Spotify can't load arbitrary local image paths from CSS, so wallpaper must be a data URI | `[inferred]` | Wallpaper needs another approach (e.g. a file in the theme folder) | I-001 spike | **closed** 2026-12-10: a data URI in `user.css` works |
| R8 | Spotify's colour tokens (Encore `--background-base` etc.) and the colour-set class names that our token bridge targets change in a Spotify update | `[observed]` they exist in 1.3.13 | Theme partly reverts to stock colours after an update | Re-run the spike screens after each Spotify update (I-005 banner); keep the bridge in one block of `render.ts` | open |
| R7 | Spicetify's `color.ini` key names match [colour-roles](../reference/colour-roles.md) | `[prior]` | Wrong keys are silently ignored | I-001 spike: compare against the installed Spicetify's docs and default theme | **closed** 2026-12-10: all 18 keys appear in the generated `colors.css` and in Spicetify's default theme |
