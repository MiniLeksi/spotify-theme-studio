# 0009. Docs = Diátaxis + ADR + AI-DLC intents

- Status: Accepted
- Date: 2026-12-10
- Decided by: owner

## Decision
- `docs/` follows **Diátaxis**: `tutorials/`, `how-to/`, `reference/`, `explanation/`.
- `docs/adr/` holds Architecture Decision Records.
- `intents/` follows the **AI-Driven Development Lifecycle (AI-DLC)** vocabulary from AWS: an *Intent* (a goal with
  its business reason) is split into *Units* (independently deliverable pieces with acceptance criteria), built in *Bolts*
  (short, focused build iterations of hours, not weeks). Each intent file carries its units' status and a bolt log.
- `HANDOFF.md` is the entry point for every new session. `CLAUDE.md` is the agent rulebook.

## Consequences
Every code change updates docs in the same commit (see the table in `docs/README.md`). Docs drift counts as a defect.
`[prior]`: the AI-DLC terms are as AWS published them in 2025. If AWS's canonical template differs, adapt the intent
template, but keep the Intent → Unit → Bolt structure.
