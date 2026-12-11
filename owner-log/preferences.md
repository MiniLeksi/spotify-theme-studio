# Owner preferences (standing; read every session)

| # | Preference | Since | Source |
|---|---|---|---|
| P1 | **Not a software engineer.** Don't ask technical questions (stack, libraries, algorithms, structure). Decide yourself, flag it in plain words, and record it (ADR if hard to reverse) | 2026-12-10 | [log](2026-12-10.md#not-an-engineer-so-no-technical-questions) |
| P2 | Ask only about look, behaviour, taste, and things only the owner can do (sign in, uninstall apps, approve installs, click UAC) | 2026-12-10 | same |
| P3 | **The owner won't write docs.** Agents own and complete all documentation, deliberately and thoroughly | 2026-12-10 | [log](2026-12-10.md#keep-a-diary-of-everything-i-say) |
| P4 | Nothing the owner says may be lost. Log it in `owner-log/` | 2026-12-10 | same |
| P5 | When blocked, alert with a Windows notification + ring (and phone push), via AskUserQuestion | 2026-12-10 | [ADR-0010](../docs/adr/0010-escalation-notifications.md) |
| P6 | Work like a senior professional: use the installed skills, per-feature commits, main branch only, push to GitHub | 2026-12-10 | [ADR-0008](../docs/adr/0008-main-branch-only.md) |
| P7 | When installing a tool, check for the latest version first and state which version was chosen and why | 2026-12-10 | [log](2026-12-10.md#question-vs-2022-vs-vs-2026) |
| P8 | Recommendations first: every question comes with a recommended option marked "(Recommended)" | 2026-12-10 | planning session pattern the owner accepted |
| P9 | Personal tool, "just me, forever" | 2026-12-10 | [ADR-0002](../docs/adr/0002-personal-tool-scope.md) |
| P10 | When the owner has to do something (terminal, browser, settings), give **numbered click-by-click steps** and **open the pane on screen** for them. Never assume they can find a background tab | 2026-12-10 | [log](2026-12-10.md#couldnt-find-the-terminal) |
| P11 | GitHub repo is **public**. Nothing private goes in it | 2026-12-10 | [log](2026-12-10.md#make-the-repo-public) |
| P12 | **Never assume code works.** Test at unit, integration, system, e2e and performance level. Every bug: red → green → red → green regression test. Use the owner's testing skills | 2026-12-10 | [log](2026-12-10.md#test-everything-never-assume), [ADR-0012](../docs/adr/0012-testing-strategy.md) |
| P13 | **Use my skills, don't create agents.** Load the named global skills (code-quality, codebase-design, code-comprehension, coding-standards, project-pipeline, ui-design, verification-gates, debugging-protocol, docs-and-comments, engineering-reasoning, frontend-distinctive-design) as the work matches. Never spawn subagents; review inline | 2026-12-10 | [log](2026-12-10.md#use-my-skills-no-agents), [ADR-0013](../docs/adr/0013-no-subagents-inline-review.md) |
| P14 | **Prototypes first for anything visual.** Show design options (layout, colours, styles, fonts, image filters, blurs…) as viewable web pages and let the owner approve before building. Developing the UI in the browser first is fine | 2026-12-10 | [log](2026-12-10.md#design-prototypes-to-approve-build-the-ui-as-a-web-page-first) |
| P15 | **Look:** app window = "Mixing desk" (dark graphite, faders, LED in the design colour); Spotify designs start "Deep"; album-art areas follow the theme. Full list in `docs/explanation/visual-design.md` | 2026-12-10 | [log](2026-12-10.md#prototype-picks) |
| P16 | **While the owner sleeps: never ring the PC or the phone.** No AskUserQuestion (it rings) and no push notifications; write questions into HANDOFF "Current state" and ask them when the owner is back | 2026-12-11 | [log](2026-12-11.md#overnight-instructions-chat-0230) |
| P17 | Overnight (2026-12-11 until the owner wakes up), Spotify may be opened, closed and restarted without asking. Everything else that needs the owner waits for the morning | 2026-12-11 | same |
| P18 | **Stop at phase boundaries.** Finish Phase A, then stop; start Phase B only when the owner says so | 2026-12-11 | same |
| P19 | **Ask before installing anything** (tools, npm packages, font or icon downloads), naming the newest version and why | 2026-12-11 | [log](2026-12-11.md#ask-before-installing-chat-during-b1) |
| P20 | **Use my global skills automatically** (software-engineering, frontend, UI, transparent-reasoning and the rest from `~/.claude/skills`). Copy them into the project only if they cannot be loaded from there (they can) | 2026-12-11 | [log](2026-12-11.md#use-my-global-skills-automatically-chat-during-b2) |
| P21 | **Keep the docs lean.** Delete finished work from HANDOFF and other running notes so they don't fill the context; flag finished intents with `done: true` at the top of the file; keep READMEs current; always be able to list what is still to do | 2026-12-11 | [log](2026-12-11.md#standing-request-keep-the-docs-lean-chat) |
| P22 | **No sideways scrolling inside the app's panels, anywhere.** Everything must fit and reflow at every panel width and zoom; a test checks it on every screen | 2026-12-11 | [log](2026-12-11.md#real-spotify-test-results-and-four-changes-chat-after-trying-the-app) |
| P23 | **The installed app updates itself with one click**: releases on GitHub, a new version built automatically for every new feature commit, the app checks on start and while running and offers an Update button | 2026-12-11 | same |
