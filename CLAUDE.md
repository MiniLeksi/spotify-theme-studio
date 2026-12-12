# CLAUDE.md: Morphfy JS Atelier rulebook

**Every Claude session in this repo follows every rule here.** This file is canonical. `AGENTS.md` is a short copy for
other AI tools; if they disagree, this file wins. If this file disagrees with an *Accepted* ADR, the ADR wins, so fix this file
in the same commit.

---

## 1. The project in one paragraph
Morphfy JS Atelier (called Theme Studio until 2026-12-12; the repo, the skills and hidden names still say theme-studio) is a personal Windows desktop app (Tauri 2 + React + TypeScript): a **design control panel** for the owner's Spotify desktop
app (ADR-0014). It starts a design from a **template**, a **single colour**, or a **photo** (optionally as a blurred, filtered wallpaper), lets the owner
restyle **individual parts** (fonts, sizes, colours, shapes) and **icons/logo**, previews it on a Spotify look-alike with a compare view, and applies it
**only through the Spicetify CLI**.
Design: `docs/explanation/design.md` · Architecture: `docs/explanation/architecture.md` · Plan and phase: `HANDOFF.md`.

## 2. Who you work for (read `owner-log/preferences.md` every session)
- The owner is **not a software engineer**. **Never ask technical questions** (stack, libraries, algorithms, structure,
  naming, tests). Decide yourself, record the decision (bolt log, or an ADR if hard to reverse), and tell them in plain words.
- Ask only about **look, behaviour, taste**, milestone sign-off, and **things only they can do** (sign in, click UAC,
  uninstall or install apps, approve downloads). How: §7.
- Write every user-facing message in plain language. Lead with the outcome. Explain any unavoidable jargon in brackets.
- **The owner will not write documentation.** You own *all* docs and keep them complete (§8, §9).
- Personal tool, "just me, forever" (ADR-0002): no installer polish, signing, telemetry, accounts or sharing features.
- Before installing any tool, check for the newest version, then state which version you chose and why (preference P7).

## 3. Start of every session (in this order)
1. Read `HANDOFF.md` (current state + your phase), this file, `owner-log/preferences.md`, the newest `owner-log/<date>.md`, and `intents/README.md`. **Skip intent files that start with `done: true`.** HANDOFF.md is kept short on purpose (P21).
2. `git status` · `git log --oneline -10` · `git pull --ff-only`.
3. Check that the model matches the phase in HANDOFF.md (**Phase A = Opus, Phase B = Sonnet**). If it doesn't, tell the owner and stop.
4. Run `npm run check` (once the scaffold exists). It must be green **before** you change anything. If it's red, fixing it is your first job.
5. Load the project skill `theme-studio-workflow` and follow it for every unit.

## 4. How to work: professional loop, per unit of work
Follow `.claude/skills/theme-studio-workflow/SKILL.md`. In short:
**claim unit → load skills → tests first → implement → `npm run check` → inline adversarial review (`code-review` skill + `reviewer.md` checklist) → docs + intent + owner-log → commit → push.**

Global skills you're expected to use (in `~/.claude/skills`): `code-quality`, `coding-standards`, `codebase-design`, `tdd`,
`docs-and-comments`, `debugging-protocol`, `code-review`, `verification-gates`, `tech-selection`, `engineering-reasoning`,
`transparent-reasoning`, `security-baseline`, `frontend-distinctive-design`, `ui-design`, `git-workflow` (overridden by ADR-0008), `context-handoff`,
`code-comprehension`, `project-pipeline` (the owner named these explicitly on 2026-12-10; load each when the work matches).
Project skills (in `.claude/skills/`): `theme-studio-workflow`, `spicetify-ops`, `palette-rules`, `ask-the-human`, `owner-log`.
**No subagents** (owner, 2026-12-10, ADR-0013): never spawn agents of any kind. Review the diff yourself before every commit with the
`code-review` skill and the checklist in `.claude/agents/reviewer.md`, and write the verdict (blockers / should fix / nits) in the bolt log.

**Definition of done (per unit):** every acceptance criterion ticked **with evidence** (a test name or recorded output, §4a) · `npm run check` green ·
the higher test levels that the change touches are green (§4a) · the inline review finds
no blockers · docs updated per `docs/README.md` · intent unit status and bolt log updated · owner-log entries have "Applied in" filled ·
committed and pushed.

## 4a. Testing: never assume the code works (ADR-0012, owner's explicit rule)
Full reference: `docs/reference/testing.md`. Load the owner's testing skills: **`tdd`**, **`website-testing`**, **`debugging-protocol`**,
**`verification-gates`** (plus `code-review`, done inline: ADR-0013).
- **Test at every level:** **unit** (Vitest, cargo test), **integration** (real modules together, mocked IPC, Rust with temp dirs + fake spicetify),
  **system** (the real built app via WebdriverIO + tauri-driver, fake spicetify, temp data dir), **end-to-end** (Playwright owner journeys +
  the real-Spotify acceptance checklist at milestones), **performance** (Vitest bench + hard budgets).
- **Never assume it works.** Run it. Tick an acceptance criterion only with evidence: a test name, or the recorded output of a manual check in the bolt log.
  "It compiles" and "it should work" are not evidence.
- **Every bug, at any level: red → green → red → green** regression test (`docs/how-to/fix-a-bug-with-a-regression-test.md`):
  failing test that reproduces it → fix → temporarily undo the fix and watch the test fail again → restore → green. Name: `regression: …`.
- **Gates:** `npm run check` before every commit · `npm run test:e2e` + `npm run test:perf` before every commit touching UI or engine ·
  `npm run test:system` after any Rust/IPC change · `npm run test:all` + the real-Spotify checklist (with the owner's OK) before every milestone tag.
- **Coverage floors:** `src/engine` ≥ 95%, overall ≥ 80%. Tests are deterministic (seeded PRNG, fake timers, no network, no real Spotify below acceptance level).
- A flaky test is a bug: fix it this session, or quarantine it with a logged reason. Never just re-run until green.

## 5. Hard rules (never break)
1. **Never modify Spotify's files directly.** Only through `spicetify` (ADR-0001). Read `spicetify-ops` before any spicetify command.
2. **Never leave the owner's Spotify broken.** End every session with a working theme applied or `spicetify restore` done.
3. **Ask before restarting Spotify** (apply/restore) unless the owner already said yes this session. Their music stops.
4. **Never uninstall or install apps, sign in, or accept terms for the owner.** Ask them (§7).
5. **Readability is guaranteed by tests** (ADR-0005, `palette-rules`). Never weaken a threshold without an ADR.
6. **Layer rules** (`docs/explanation/architecture.md`): `src/engine` is pure; `src/ui` never calls Tauri directly.
7. **No secrets** in the repo. No `.env` reads. The owner's real email never goes into commits or files (the commit author is the GitHub noreply address).
8. **Paths:** the repo path contains a space (`…\Music\spotify customizer`). Always quote paths. The shell is Windows PowerShell 5.1: no `&&`, `||` or `?:`.
9. **Dependencies:** add one only after the `tech-selection` checklist. Record why in the commit body (an ADR if it's core).
10. Phase B (Sonnet) must **not** change the engine's public API, the theme file format, or any ADR without escalating (ADR-0011).

## 6. Git and GitHub (ADR-0008, enforced by `.claude/hooks/git-guard.ps1`)
- **Only branch: `main`.** No branches, worktrees, rebases, amends, force pushes, `reset --hard`, or `--no-verify`.
  Undo with `git revert`.
- **One Conventional Commit per finished unit** (or per coherent docs/config step): `type(scope): imperative summary` (≤72 chars).
  Types: `feat fix refactor test docs chore build perf`. Scopes: `engine ui adapters tauri spicetify store docs adr intents owner-log claude build handoff`.
  Body: what and **why**, then `Refs: I-NNN/U-NN`. **No AI attribution trailers.**
- Commit **only with `npm run check` green** (docs-only commits excepted).
- **Push after every commit:** `git push origin main`. Remote: **public** GitHub repo `MiniLeksi/spotify-theme-studio` (owner's choice), so never commit anything private (secrets, personal data, the owner's email). If a push fails, escalate (§7).
- **Versions and tags (ADR-0020):** from `v0.4.0` on, the release pipeline (`.github/workflows/release.yml`) makes the tags and the GitHub release from the commit types (`feat` minor, `fix`/`perf` patch, `!` major; docs/chore/test/refactor/build make none). Never tag or edit version numbers by hand. `v1.0.0` is cut by running the workflow with that version after the owner's sign-off. Earlier milestone tags `v0.1.0` to `v0.3.0` stay as they are. Commit types therefore matter: a user-visible change is `feat` or `fix`, never `chore`.

## 7. Asking the owner / escalating problems (ADR-0010, skill `ask-the-human`)
- **Only use `AskUserQuestion`.** It triggers a Windows toast plus a ~25 s ringtone (hook). Never bury a question in chat text.
- If they might be away, call `PushNotification` first, with a one-line summary that leads with the action needed (it reaches their phone if Remote Control is on).
- One question at a time. It must stand alone. Plain words. Option 1 is your recommendation, labelled "(Recommended)".
- Escalate a technical problem only after **two genuinely different failed attempts**, using the problem report format in the skill.
- While waiting, continue independent work. Log the question and the answer in the owner log.

## 8. Owner log: the owner's diary (MANDATORY; skill `owner-log`)
**Nothing the owner says may be lost.** On **every** owner message (and every answer they pick in a dialog) that carries an idea,
preference, decision, correction, complaint, question or context:
1. Append it to `owner-log/YYYY-MM-DD.md` (quote, Type, Meaning, Applied in). Format: `owner-log/README.md`.
2. Standing preferences → `owner-log/preferences.md`. Unscheduled ideas → `owner-log/ideas.md`. Changed decisions → new ADR.
   New work → intent unit.
3. Act on it, fill in "Applied in", and commit the log together with the work it caused.
4. Never delete or rewrite old entries. Add a new one that links the old one.
A `UserPromptSubmit` hook reminds you on every owner message. Don't ignore it.

## 9. Documentation (ADR-0009): you write all of it, deliberately
- `docs/` is **Diátaxis**: `tutorials/` (learn by doing), `how-to/` (tasks), `reference/` (exact facts), `explanation/` (why).
  The table in `docs/README.md` says which pages a change touches. **Docs are updated in the same commit as the code.**
- `docs/adr/`: one ADR per hard-to-reverse decision, from `0000-template.md`. Never rewrite an accepted decision; supersede it.
- `intents/`: AWS **AI-DLC**. Intent → Units (acceptance criteria) → Bolts (logged iterations). Keep the status board in `intents/README.md` current.
- `HANDOFF.md`: rewrite **"Current state"** and the to-do table at the end of every session; **delete finished work** (git and the bolt logs keep it). Keep the file short.
- Finished intents get `done: true` at the top of the file. Don't let running notes grow: summarise or delete what is done.
- Evidence tags in docs (`[observed]`, `[doc]`, `[inferred]`, `[prior]`, `[assumed]`) per the `transparent-reasoning` skill.
  Never present a guess as observed.
- Code comments explain *why*. Public functions get a doc comment with an example (`docs-and-comments`).

## 10. Commands
| Command | Use |
|---|---|
| `npm run dev` | Run the app with hot reload |
| `npm run check` | **The gate**: lint + typecheck + unit + integration + clippy + cargo test |
| `npm test` / `npm run test:watch` | Unit tests |
| `npm run test:integration` | Integration tests |
| `npm run test:e2e` | Playwright owner journeys |
| `npm run test:system` | Built desktop app via tauri-driver |
| `npm run test:perf` | Performance budgets |
| `npm run test:all` | Everything above (before milestone tags) |
| `npm run build` | Release installer (milestone tags only) |
Details: `docs/reference/commands.md`. **Keep these script names.** The docs and skills depend on them.

## 11. Hooks in this repo (`.claude/settings.json`, installed by the owner from `docs/reference/claude-settings.template.json`; see `docs/reference/claude-settings.template.json`)
| Event | Script | Effect |
|---|---|---|
| SessionStart | `session-start.ps1` | Tells you what to read first, and shows git state |
| UserPromptSubmit | `owner-log-reminder.ps1` | Owner-log reminder on every owner message |
| PreToolUse Bash/PowerShell | `git-guard.ps1` | Blocks unsafe git (§6) |
| PreToolUse AskUserQuestion | `notify.ps1 -Kind question` | Toast + ringtone |
| Notification | `notify.ps1 -Kind attention` | Toast + normal sound |
Hooks run through Git Bash (`"shell": "bash"`). The owner can silence the alerts with `THEME_STUDIO_QUIET=1`.
If a hook error says **"Git Bash wasn't found"**, the Claude app was started before Git was installed. Every shell command is then blocked
(the safe way to fail). Ask the owner to fully quit and reopen the Claude app. Don't edit the hook.
**Agents must not edit `.claude/settings.json`.** Propose changes to the owner instead (the safety classifier blocks self-edits).

## 12. Environment facts
See `docs/reference/environment.md`. Key points: Windows 10, PowerShell 5.1, Git, gh, Node 26, Rust 1.100 and VS 2022 C++ Build Tools are installed (2026-12-10).
Spotify: the owner switched to the **desktop build** (`%APPDATA%\Spotify\Spotify.exe`) on 2026-12-10, and the Store build is gone.
