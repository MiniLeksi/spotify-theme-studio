# AGENTS.md

Instructions for any AI coding agent (Codex, Copilot, Cursor, Claude…). **`CLAUDE.md` is the canonical, complete rulebook.
Read it.** This file is the short version; if the two disagree, `CLAUDE.md` wins.

## Project
Morphfy JS Atelier: a personal Windows app (Tauri 2 + React + TypeScript), a design control panel for the Spotify desktop app: templates, one colour
or a photo as a starting point, per-part fonts/sizes/colours/shapes, icons and logo (ADR-0014). It applies designs **only via the Spicetify CLI**. Start at `HANDOFF.md`. (kept short: skip intent files starting with `done: true`)

## Must-follow rules
1. The owner isn't an engineer. Never ask them technical questions; decide and document. Ask only about look and behaviour, or owner-only actions.
2. Log every meaningful owner message in `owner-log/<date>.md` (format: `owner-log/README.md`). Nothing they say gets lost.
3. **Main branch only.** One Conventional Commit per finished unit (`type(scope): summary`, body with why + `Refs: I-NNN/U-NN`). Push after each commit. No history rewriting.
4. `npm run check` must be green before every commit. Engine code (`src/engine`) is test-first, pure and deterministic.
   Never assume code works: test at unit, integration, system, e2e and performance level (`docs/reference/testing.md`).
   Every bug gets a red → green → red → green regression test.
5. Never touch Spotify's files directly, and never leave Spotify broken. Use `spicetify restore` if in doubt.
6. Docs: Diátaxis in `docs/`, ADRs in `docs/adr/`, AI-DLC intents in `intents/`. Update them in the same commit as the code.
7. Windows PowerShell 5.1; the repo path contains a space, so quote paths.

## Map
`docs/README.md` (docs index) · `docs/adr/README.md` (decisions) · `intents/README.md` (work board) · `owner-log/` (owner's diary) · `.claude/` (Claude hooks, skills, reviewer checklist; no subagents, ADR-0013)
