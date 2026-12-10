# 0008. Main-branch-only trunk workflow, one commit per feature

- Status: Accepted
- Date: 2026-12-10
- Decided by: owner

## Context
The owner asked to use only the `main` branch, with commits "like a senior dev, per feature", and pushes to their GitHub as a backup.

## Decision
- Single branch `main`. No feature branches, worktrees, rebases or force-pushes. `.claude/hooks/git-guard.ps1` enforces this.
- One **Conventional Commit** per completed unit of work. A commit is made only when `npm run check` is green.
- Push to `origin main` after every such commit. The remote is the **public** GitHub repo `MiniLeksi/spotify-theme-studio`.
  (Planned as private. The owner asked for public during setup on 2026-12-10, before the first push, so this ADR was amended rather than superseded.)
  Being public means nothing secret or personal is ever committed.
- Milestones are tagged with annotated tags: `v0.1.0` (M1), `v0.2.0` (M2), `v0.3.0` (M3), `v1.0.0` (M4).
- The commit author email is the GitHub *noreply* address, so the owner's real email never reaches GitHub.

## Alternatives considered
| Option | Why not |
|---|---|
| Feature branches + PRs | Owner explicitly chose main-only. Solo project, no reviewers to gate on |

## Consequences
+ Simple, with a linear history that's easy to read.
− No PR review gate, so quality is enforced locally: the check script, the reviewer subagent, and the definition of done in CLAUDE.md.
− A bad commit is undone with `git revert`, never by rewriting history.
