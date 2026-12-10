# Reference: project structure

*Reference · the `src/` and `src-tauri/` parts are created in Phase A (I-002). Update this page when folders change.*

```
spotify customizer/            ← repo root (note the space: always quote paths)
├─ README.md                   what it is, status, how to run
├─ CLAUDE.md                   rulebook for Claude sessions (canonical)
├─ AGENTS.md                   short rulebook for other AI tools
├─ HANDOFF.md                  current state + next steps for the next session
├─ .claude/
│  ├─ settings.json            project hooks + permissions (committed)
│  ├─ hooks/                   notify.ps1 (toast + ring), git-guard.ps1 (blocks unsafe git)
│  ├─ skills/                  project-only skills (workflow, spicetify-ops, palette-rules, ask-the-human)
│  └─ agents/                  project subagents (reviewer)
├─ docs/                       Diátaxis docs + adr/  (see docs/README.md)
├─ intents/                    AI-DLC intents, units, bolt logs
├─ src/                        (Phase A) TypeScript
│  ├─ engine/                  pure logic: colour.ts, contrast.ts, scheme.ts, extract.ts, theme.ts, render.ts
│  ├─ adapters/                Tauri command wrappers: spicetify.ts, themeStore.ts, system.ts
│  ├─ ui/                      React: App.tsx, screens/, components/, preview/, messages.ts
│  └─ main.tsx
├─ src-tauri/                  (Phase A) Rust shell: src/main.rs, src/commands/*.rs, tauri.conf.json
├─ tests/                      (Phase A) cross-module tests; unit tests sit next to code as *.test.ts
└─ package.json, tsconfig.json, vite.config.ts, eslint config, .prettierrc
```
