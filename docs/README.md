# Morphfy JS Atelier documentation

This folder follows **[Diátaxis](https://diataxis.fr/)**: every page has exactly one job.
Before writing a page, decide which of the four kinds it is. A page that tries to be two kinds gets split.

| Folder | Kind | Answers | Written for | Example |
|---|---|---|---|---|
| [`tutorials/`](tutorials/) | Learning | "Teach me by doing" | Someone using the app for the first time | Make your first theme |
| [`how-to/`](how-to/) | Task | "How do I achieve X?" | Someone with a goal | Re-apply a theme after a Spotify update |
| [`reference/`](reference/) | Information | "What exactly is X?" | Someone looking something up | Theme file format, colour roles |
| [`explanation/`](explanation/) | Understanding | "Why is it like this?" | Someone who wants the big picture | Architecture, why Spicetify |

Two more folders sit beside Diátaxis:

| Folder | Holds | Rule |
|---|---|---|
| [`adr/`](adr/) | Architecture Decision Records: one file per hard-to-reverse decision | Never rewrite an accepted ADR's decision. Write a new ADR that supersedes it |
| [`../intents/`](../intents/) | AI-DLC intents: *what* we're building and *why*, split into units and bolts | Status is updated at the end of every bolt |

## Where does my change get documented?

| You changed… | Update |
|---|---|
| A user-visible feature | `how-to/` (new task) and, when it's a main flow, `tutorials/` |
| A file format, setting, command or colour rule | `reference/` |
| Architecture, a trade-off, or "why" | `explanation/` and an ADR if it's hard to reverse |
| Progress on planned work | The intent file's unit status and bolt log; `done: true` at the top when the intent is finished |
| Anything a future session must know first | `HANDOFF.md` → "Current state" |

## Index

- Explanation: [design](explanation/design.md) · [architecture](explanation/architecture.md) · [colour engine](explanation/colour-engine.md) · [risks](explanation/risks.md) · [spike findings](explanation/spike-findings.md) · [visual design](explanation/visual-design.md)
- Reference: [engine and adapter API](reference/engine-api.md) · [testing](reference/testing.md) · [theme file](reference/theme-file-format.md) · [colour roles](reference/colour-roles.md) · [readability rules](reference/readability-rules.md) · [parts catalogue](reference/parts.md) · [icon catalogue](reference/icons.md) · [bundled assets](reference/bundled-assets.md) · [app settings](reference/app-settings.md) · [home and my designs](reference/my-designs.md) · [photo designs](reference/photo.md) · [project structure](reference/project-structure.md) · [commands](reference/commands.md) · [environment](reference/environment.md)
- How-to: [fix a bug with a regression test](how-to/fix-a-bug-with-a-regression-test.md) · [set up the dev environment](how-to/set-up-dev-environment.md) · [switch to desktop Spotify](how-to/switch-to-desktop-spotify.md) · [restore original Spotify](how-to/restore-original-spotify.md) · [re-apply after a Spotify update](how-to/reapply-after-spotify-update.md) · [install and update Morphfy JS Atelier](how-to/release-and-update.md) · [the button in Spotify](how-to/use-the-spotify-button.md)
- Tutorials: [index](tutorials/README.md) (restyle a part, first theme, photo theme, change icons, glass menus, glass buttons)
- ADRs: [index](adr/README.md)
