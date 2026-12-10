---
name: theme-studio-workflow
description: The mandatory per-unit build loop for the Theme Studio repo (intent → test → code → review → docs → owner-log → commit → push). Use at the start of every implementation task in this project, whenever picking the next unit from intents/, and before every commit.
---

# Theme Studio: unit-of-work loop

Run this loop for **every** unit (`intents/I-NNN/U-NN`). Skipping a step is a defect.

## 0. Orient (once per session)
- Read `HANDOFF.md` → `CLAUDE.md` → `owner-log/preferences.md` → latest `owner-log/<date>.md` → `intents/README.md`.
- `git status`, `git log --oneline -10`, `git pull --ff-only`.
- `npm run check` must be green **before** you touch anything (once the scaffold exists). If it's red, fixing it is your first unit.
- Confirm your model matches the phase in HANDOFF.md (Phase A = Opus, Phase B = Sonnet).

## 1. Pick and claim
- Take the first `todo` unit of the active intent whose dependencies are done. Set it to `in-progress` in the intent file.
- Re-read its acceptance criteria. If a criterion is ambiguous *and* it's about look or behaviour, ask the owner (`ask-the-human`).
  If it's technical, decide yourself and note the decision in the bolt log, or in an ADR if it's hard to reverse.

## 2. Load the right global skills (from ~/.claude/skills)
| Situation | Skill |
|---|---|
| Any code | `code-quality`, `coding-standards`, `docs-and-comments` |
| New module / interface | `codebase-design` |
| Tests | `tdd` (red → green → refactor; engine is test-first, always), `website-testing` (integration, system, e2e, performance, regression) |
| Bug found (anywhere) | `debugging-protocol` + `docs/how-to/fix-a-bug-with-a-regression-test.md` (red → green → red → green) |
| Choosing a library or technique | `tech-selection` (then an ADR if adopted) |
| A trade-off with alternatives | `engineering-reasoning`, `transparent-reasoning` |
| Something broken | `debugging-protocol` |
| UI work | `frontend-distinctive-design`, `ui-design` |
| Reading existing code | `code-comprehension` |
| Before commit | `code-review` (inline with the `.claude/agents/reviewer.md` checklist; no subagents, ADR-0013), `verification-gates` |
| Commits | `git-workflow` (rules overridden by ADR-0008: main only) |
| Long session / handover | `context-handoff` |
| Security-relevant code (file paths, process spawning, image input) | `security-baseline` |

## 3. Build
- Tests first for anything in `src/engine` and for adapters (mock `invoke`).
- Keep the layer rules in `docs/explanation/architecture.md`: engine imports nothing, UI never calls Tauri directly.
- Comment the *why*, not the what. Public functions get a doc comment with an example.

## 4. Verify: never assume it works (ADR-0012, `docs/reference/testing.md`)
- Decide which **levels** the unit touches, and write or extend tests at each one:
  unit (always) · integration (crosses modules, IPC or files) · system (Rust/IPC/process changes) · e2e (any owner-visible flow) · perf (engine or UI hot paths).
- Run: `npm run check` (always) · `npm run test:e2e` + `npm run test:perf` (UI/engine changes) · `npm run test:system` (Rust/IPC changes).
- For UI: also `npm run dev` and actually look (the `run` skill helps). For Spicetify work: follow `spicetify-ops`.
- **Any bug you hit** (including your own, mid-unit): red → green → red → green regression test before moving on.
- Tick each acceptance-criterion checkbox only with **evidence**: write the test name, or the observed output, into the bolt log row.

## 5. Review
- Review `git diff HEAD` yourself with the `code-review` skill and the `.claude/agents/reviewer.md` checklist (never spawn agents: ADR-0013).
  Write the verdict in the bolt log. Fix every blocker. Note any skipped nit in the bolt log with the reason.

## 6. Document (same commit)
- Use the table in `docs/README.md` to find what to update. Reference docs must match the code exactly.
- Intent: unit status → `done`, ticked criteria, and a bolt log row.
- Owner log: record any owner message from this session (see the `owner-log` skill).
- New hard-to-reverse decision → new ADR + the index row in `docs/adr/README.md`.

## 7. Commit + push
- Conventional Commit, one per unit: `type(scope): imperative summary` (≤72 chars).
  Types: feat, fix, refactor, test, docs, chore, build, perf. Scopes: engine, ui, adapters, tauri, spicetify, store, docs, adr, intents, owner-log, claude, build.
- Body: what and *why*, then `Refs: I-NNN/U-NN`. No AI attribution trailers.
- `git push origin main`. At milestone completion: annotated tag (`git tag -a v0.1.0 -m "M1: one colour end-to-end"`), then `git push --tags`.

## 8. End of session
- Update `HANDOFF.md` → "Current state" (what's done, what's next, anything surprising).
- Commit `docs(handoff): …` and push.
