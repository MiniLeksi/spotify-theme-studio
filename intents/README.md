# Intents (AI-DLC)

This folder follows the **AI-Driven Development Lifecycle** vocabulary ([ADR-0009](../docs/adr/0009-documentation-system.md)):

| Term | Meaning here |
|---|---|
| **Intent** | One goal the owner cares about, phrased as an outcome, with its *why*. One file each: `I-NNN-title.md` |
| **Unit** | An independently deliverable slice of an intent, with testable acceptance criteria. Usually one commit, at most a few. ID `I-NNN/U-NN` |
| **Bolt** | One focused build iteration (one sitting, hours not weeks) that completes one or more units. Logged at the bottom of the intent |
| **Phase** | Which model builds the unit: **A = Opus**, **B = Sonnet** ([ADR-0011](../docs/adr/0011-two-phase-model-split.md)) |

**Every unit's acceptance criteria implicitly include [ADR-0012](../docs/adr/0012-testing-strategy.md):** tests at every level the unit touches
(unit, integration, system, e2e, performance), evidence for each ticked criterion in the bolt log, and a red → green → red → green
regression test for every bug found along the way.

Lifecycle of a unit: `todo → in-progress → done` (or `blocked: <reason>`). Statuses are updated **in the same commit**
as the work, and the commit body carries `Refs: I-NNN/U-NN`.

## Status board

| Intent | Milestone | Phase | Status |
|---|---|---|---|
| [I-001 Foundation & spike](I-001-foundation-and-spike.md) | M0 | A (Opus) | **done** 2026-12-10 (M0) |
| [I-002 One colour → whole Spotify](I-002-one-colour-theme.md) | M1 | A (Opus) | in-progress: U-09 design prototypes next |
| [I-003 Templates & My themes](I-003-templates-and-saved-themes.md) | M2 | B (Sonnet) | todo |
| [I-004 My photo → matching Spotify](I-004-photo-theme.md) | M3 | A engine + B UI | todo |
| [I-005 Never stuck with a broken Spotify](I-005-safety-and-recovery.md) | M4 | A adapter + B UI | todo |

New intent? Copy [`_template.md`](_template.md).
