# Architecture Decision Records

One file per decision that is **hard or costly to reverse**. Format: [`0000-template.md`](0000-template.md).

Rules:
- Number sequentially, never reuse a number. Filename `NNNN-kebab-title.md`.
- Status: `Proposed` → `Accepted` → (`Superseded by NNNN` | `Deprecated`).
- Never edit the *Decision* of an accepted ADR. Write a new ADR that supersedes it, and update the old one's status line only.
- "Decided by" records whether the **owner** or **Claude** decided. Claude-made decisions are flagged so the owner can review them.

| # | Title | Status | Decided by |
|---|---|---|---|
| [0001](0001-build-on-spicetify.md) | Build on Spicetify; never patch Spotify directly | Accepted | owner |
| [0002](0002-personal-tool-scope.md) | Personal tool only | Accepted | owner |
| [0003](0003-photo-mode.md) | Photo mode = palette + optional wallpaper | Accepted | owner |
| [0004](0004-tauri-react-typescript.md) | Tauri 2 + React + TypeScript; logic in TS | Accepted | owner (on recommendation) |
| [0005](0005-colour-engine-oklch-wcag.md) | Colour engine in OKLCH with enforced WCAG contrast | Accepted | Claude |
| [0006](0006-theme-presentation-defaults.md) | Dark by default, light toggle, user-saved themes | Accepted | Claude |
| [0007](0007-spicetify-install-manual.md) | Spicetify install stays manual | Accepted | Claude |
| [0008](0008-main-branch-only.md) | Main-branch-only trunk workflow, one commit per feature | Accepted | owner |
| [0009](0009-documentation-system.md) | Docs = Diátaxis + ADR + AI-DLC intents | Accepted | owner |
| [0010](0010-escalation-notifications.md) | Agents escalate through toast + ring + push notification | Accepted | owner |
| [0011](0011-two-phase-model-split.md) | Build in two phases: Opus then Sonnet | Accepted | owner |
| [0012](0012-testing-strategy.md) | Test at every level; never assume; red-green-red-green regressions | Accepted | owner (tools: Claude) |
| [0013](0013-no-subagents-inline-review.md) | No subagents; the session reviews its own diff inline | Accepted | owner |
| [0014](0014-design-control-panel.md) | Theme Studio is a design control panel (parts, fonts, icons, templates mixing) | Accepted | owner (technical consequences: Claude) |
| [0015](0015-theme-file-format-v1.md) | Theme file format v1: self-contained designs with parts, fonts, icons, wallpaper; ids only grow | Accepted | Claude |
| [0016](0016-adapters-seam-and-fake-pcs.md) | Reach the PC only through one `Adapters` interface (Result, never throw), with fakes at every level (`?pc=` fake PCs, fake spicetify) | Accepted | Claude |
| [0017](0017-window-fonts-from-fontsource.md) | Ship the app window's fonts inside the app, from the Fontsource npm packages | Accepted | Claude (download approved by the owner) |
| [0018](0018-spotify-hooks-from-recorded-fixtures.md) | Reach Spotify's parts only through hooks recorded from the owner's Spotify version (extends ADR-0014) | Accepted | Claude |
| [0019](0019-force-option-on-part-styles.md) | A `force` option on part styles (one optional field, format stays v1) | Accepted | owner (shape: Claude) |
| [0020](0020-releases-and-one-click-updates.md) | Releases on GitHub for every feature commit, one-click self-update (narrows ADR-0002) | Accepted | owner (shape: Claude) |
| [0021](0021-menu-style-on-designs.md) | One optional `menus` field on designs for glass menus (format stays v1) | Accepted | owner (shape: Claude) |
| [0022](0022-glass-buttons-on-designs.md) | One optional `buttons` field on designs for glass buttons (format stays v1) | Accepted | owner (shape: Claude) |
| [0023](0023-chosen-filter-pills-wear-the-accent.md) | A chosen filter pill wears the accent colour (replaces part of 0022) | Accepted | owner |
| [0024](0024-background-gradient-on-designs.md) | One optional `gradient` field on designs for a background fade (format stays v1) | Accepted | owner (shape: Claude) |
| [0025](0025-theme-studio-button-and-waiting-helper.md) | A button in Spotify, answered by a small waiting helper (Spicetify extension + `--listen`) | Accepted | owner (shape: Claude) |
| [0026](0026-hover-labels-on-designs.md) | One optional `hoverLabels` field on designs: solid in the picked colour, or frosted | Accepted | owner (shape: Claude) |
| [0027](0027-tinted-buttons.md) | A third button style, tinted (one optional list beside `buttons.glass`) | Accepted | owner (shape: Claude) |
