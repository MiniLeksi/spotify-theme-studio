# 0013. Do all work in the main session; review inline, never spawn subagents

- Status: Accepted
- Date: 2026-12-10
- Decided by: owner
- Related: ADR-0008, ADR-0012, owner-log/2026-12-10.md ("Use my skills, do not create agents")

## Context
The planning session set up a `reviewer` subagent (`.claude/agents/reviewer.md`) to review every diff before commit (ADR-0008 consequences,
ADR-0012 point 7). At the start of Phase A the owner said: *"during work use my skills … do not create agents"* `[observed]`.

## Decision
We will not spawn subagents of any kind (reviewer, research, web-fetch, explore). The implementing session reviews its own diff before every
commit, using the global `code-review` skill and the checklist in `.claude/agents/reviewer.md`, and records the verdict
(blockers / should fix / nits) in the intent's bolt log. Web lookups use the session's own tools (web search, built-in browser).
This replaces "via the reviewer (subagent)" in ADR-0008 and ADR-0012; everything else in those ADRs stands.

## Alternatives considered
| Option | Why not |
|---|---|
| Keep the reviewer subagent | The owner explicitly asked for no agents |

## Consequences
+ One context, no hand-off loss, cheaper. − The reviewer is the same mind as the author, so the review must be deliberately adversarial:
read the diff fresh, walk the checklist line by line, and write findings down before fixing them. `reviewer.md` stays in the repo as that checklist.
Revisit only if the owner asks for agents again.
