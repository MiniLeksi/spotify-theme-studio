# 0002. Personal tool only

- Status: Accepted
- Date: 2026-12-10
- Decided by: owner

## Context
The owner chose "Just me, forever" over "shareable later" or "public release".

## Decision
Theme Studio is built for one Windows PC and one user. There is no installer polish, code signing, auto-update, telemetry,
user accounts, theme sharing or gallery. The release artefact is the Tauri-built `.exe`/`.msi` from `npm run build`.

## Alternatives considered
| Option | Why not |
|---|---|
| Shareable later (clean installer path) | Owner declined |
| Public from day one | Roughly 2–3× the work before v1 |

## Consequences
+ Scope roughly halved. Rough edges in setup are acceptable when they're documented.
− Turning it public later needs signing, an installer, onboarding and support work. That would need a new ADR.
