# Reference: project structure

*Reference · folders marked (planned) don't exist yet. Update this page when folders change. Last checked against the code: I-002 U-08.*

The app is called **Morphfy JS Atelier** (Theme Studio until 2026-12-12). Hidden names kept on purpose, so saved designs, the Spotify
button and updates carry on: the identifier `io.github.minileksi.themestudio`, the data folder `ThemeStudio`, the Spicetify
theme `ThemeStudio`, `theme-studio.exe`, `theme-studio-button.js` and the repository name.

```
spotify customizer/            ← repo root (note the space: always quote paths)
├─ README.md                   what it is, status, how to run
├─ CLAUDE.md                   rulebook for Claude sessions (canonical)
├─ AGENTS.md                   short rulebook for other AI tools
├─ HANDOFF.md                  current state + next steps for the next session
├─ .claude/
│  ├─ settings.json            project hooks + permissions (owner-installed; agents never edit it)
│  ├─ launch.json              dev servers for the Claude browser pane (the prototypes server)
│  ├─ hooks/                   notify.ps1 (toast + ring), git-guard.ps1 (blocks unsafe git), …
│  ├─ skills/                  project-only skills (workflow, spicetify-ops, palette-rules, ask-the-human, owner-log)
│  └─ agents/                  reviewer.md: the review checklist (used inline; no subagents, ADR-0013)
├─ docs/                       Diátaxis docs + adr/  (see docs/README.md)
├─ intents/                    AI-DLC intents, units, bolt logs
├─ owner-log/                  the owner's diary (every message, preferences, ideas)
├─ prototypes/                 throwaway design pages the owner picked from (node prototypes/serve.mjs)
├─ spike/                      M0 spike theme + wallpaper experiment (reference for render.ts)
├─ index.html                  Vite page entry (title "Morphfy JS Atelier")
├─ src/                        TypeScript
│  ├─ main.tsx                 loads the window's two fonts, creates the adapters once, mounts <App/> into #root
│  ├─ fonts.d.ts               type stub for the display-font package (it ships CSS only)
│  ├─ engine/                  pure logic: random.ts, colour.ts, roles.ts, contrast.ts, scheme.ts, extract.ts (photo palette),
│  │                           wallpaper.ts (looks + rule C6), parts.ts (catalogue), partStyles.ts, fonts.ts, icons.ts, search.ts,
│  │                           result.ts, theme.ts (file format v1), render.ts (color.ini + user.css)
│  │                           *.testkit.ts = test-only helpers; __snapshots__/ = reviewed renderer output files
│  │                           flat folder; lint forbids imports from outside it, and any Tauri/React import
│  ├─ adapters/                types.ts (the Adapters contract, AppError), tauri.ts (the only file that calls Tauri), fake.ts
│  │                           (in-memory, for UI tests and Playwright), index.ts (`adapters()` picks one; `?pc=` picks the fake PC)
│  └─ ui/                      React: App.tsx (Mixing-desk window, One colour), app.css (its tokens and styles), SpotifyPreview.tsx
│                              (look-alike painted with --spice-<role>), design.ts (controls → design), messages.ts (all owner-facing text)
│                              lint forbids importing @tauri-apps/* here
├─ assets/app-icon/           the app icon's masters: `icon.png` (1024, detailed) and `small-16…64.png` (no dots, thicker lines)
├─ src-tauri/                  Rust shell
│  ├─ Cargo.toml               crate `theme-studio`, library `theme_studio_lib`
│  ├─ tauri.conf.json          window (label "main", title "Morphfy JS Atelier", 1280×820), strict CSP, NSIS bundle
│  ├─ capabilities/default.json  permissions granted to the "main" window
│  ├─ icons/                   app icons, generated from `assets/app-icon/`: `npx tauri icon assets/app-icon/icon.png`,
│  │                           delete the `android/`, `ios/` and `64x64.png` it adds, then `node scripts/pack-app-icon.mjs`
│  ├─ src/main.rs, src/lib.rs  entry + `run()`, `APP_TITLE`, command registration
│  ├─ src/                     commands.rs (thin Tauri commands), places.rs (folders + test seams, design-id check), files.rs
│  │                           (atomic write), spicetify.rs (runs the CLI, no console window), store.rs (designs + theme files),
│  │                           button.rs + window.rs (the button in Spotify and its waiting helper, ADR-0025),
│  │                           environment.rs (which Spotify, versions), error.rs (AppError)
│  ├─ tests/spicetify_fake.rs  integration: apply/restore success and each scripted failure, against the fake spicetify
│  └─ examples/real_apply.rs   manual acceptance helper (commands.md)
├─ tests/                      unit tests sit next to code as *.test.ts(x); everything else is here
│  ├─ setup.ts                 Vitest setup (Testing Library cleanup)
│  ├─ integration/             cross-module tests (`npm run test:integration`)
│  ├─ e2e/                     Playwright owner journeys (`npm run test:e2e`)
│  ├─ system/                  WebdriverIO + tauri-driver on the built app (`npm run test:system`); own tsconfig (Mocha globals);
│  │                           harness.ts = setup helpers (a failed build stops the run); the app is built into src-tauri/target/system-tests/
│  ├─ perf/                    budgets: budget.ts helpers + *.perf.test.ts(x) (`npm run test:perf`)
│  ├─ fixtures/fake-spicetify/ Rust stand-in for spicetify.exe; fake-spicetify.ts is its test helper
│  ├─ fixtures/spotify-1.3.13.2972/classes.txt  Spotify's stable class names (from Spicetify's css-map), for the selector test
│  └─ .tmp/                    (git-ignored) throwaway data folders made by the system tests
├─ scripts/get-edgedriver.ps1  fetches the Edge WebDriver matching the installed WebView2
├─ .tools/                     (git-ignored) downloaded test helpers (msedgedriver)
└─ package.json, tsconfig.json, vite.config.ts (Vite + Vitest projects + coverage floors), playwright.config.ts,
   eslint.config.js, .prettierrc.json, .prettierignore
```
