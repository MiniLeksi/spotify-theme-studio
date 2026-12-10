# 0006. Dark by default, light toggle, user-saved themes

- Status: Accepted
- Date: 2026-12-10
- Decided by: Claude (flagged for owner review)

## Decision
Every generated theme defaults to **dark** mode, with a per-theme light toggle. Users can **save, rename and delete**
their own themes beside 8 built-in templates. Built-ins are code, are never written to disk, and can't be deleted.

## Context and alternatives
Spotify is dark-first, and most photos read better on dark surfaces. Without saving, a photo theme the owner liked is lost on
the next change. The alternative (light-first, or no saving) was rejected for those reasons.

## Consequences
Needs a theme store (`%APPDATA%\ThemeStudio\themes`). See the theme file format reference.
