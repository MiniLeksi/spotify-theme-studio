# Reference: commands

*Reference · checked against `package.json` in I-002 U-08. **Keep these names**, because CLAUDE.md and the hooks rely on them.*

| Command | Does | Must pass before commit |
|---|---|---|
| `npm install` | Install JS dependencies | — |
| `npm run dev` | Start the app in dev mode (`tauri dev`, which first runs `vite:dev`), with hot reload. First run compiles Rust (~2 min) | — |
| `npm run check` | **`lint` → `format:check` → `typecheck` → `test` → `test:integration` → `rust:clippy` → `rust:test`**, stopping at the first failure: the single gate. Proven to go red when a TS or a Rust test fails (U-01 bolt log) | ✅ |
| `npm run typecheck` | `tsc --noEmit` | (part of check) |
| `npm run format:check` | Prettier in check mode (code only; prose is ignored) | (part of check) |
| `npm run rust:clippy` | `cargo clippy --all-targets -- -D warnings` on `src-tauri` | (part of check) |
| `npm run rust:test` | `cargo test` on `src-tauri` (unit tests + doc examples) | (part of check) |
| `npm run fake-spicetify:build` | Build the fake spicetify test program (`tests/fixtures/fake-spicetify`). Run automatically by `test:integration` and `coverage` | — |
| `npm run vite:dev` / `npm run vite:build` | The UI alone in a browser (port 1420) / typecheck + build the UI to `dist/`. Tauri calls these itself | — |
| `npm test` | Unit tests (Vitest) once | (part of check) |
| `npm run test:watch` | Unit tests in watch mode | — |
| `npm run test:integration` | Integration tests (Vitest + mocked IPC; Rust with temp dirs + fake spicetify) | (part of check) |
| `npm run test:e2e` | Playwright owner journeys against the UI with fake adapters | UI/engine commits |
| `npm run test:system` | Built desktop app via WebdriverIO + tauri-driver, fake spicetify, temp data dir | Rust/IPC commits |
| `npm run test:perf` | Performance budgets (`docs/reference/testing.md` §3) | UI/engine commits |
| `npm run test:all` | check + e2e + system + perf | before milestone tags |
| `npm run coverage` | Unit + integration with a coverage report; fails below the floors (overall 80 %, `src/engine/**` 95 %; proven to fail with an untested engine file) | before milestone tags |
| `npm run lint` / `npm run format` | ESLint / Prettier | (part of check) |
| `npm run build` | Release build → `src-tauri/target/release/bundle/` | before tagging a milestone |

## Spicetify (run by the app; agents use them only through the `spicetify-ops` skill)

| Command | Does |
|---|---|
| `spicetify -v` | Version (also proves it's installed) |
| `spicetify backup apply` | First-time, and after every Spotify update: back up stock Spotify, then apply. The app runs it itself when `spicetify apply` asks for it |
| `spicetify config current_theme ThemeStudio color_scheme <id>` | Select our theme + scheme |
| `spicetify apply` | Apply; restarts Spotify |
| `spicetify restore` | Put stock Spotify back |
| `spicetify path userdata` / `spicetify -c` | Show where Spicetify keeps its config (to verify paths) |
| `spicetify config <key>` | Read ONE setting. Two words **set** a setting: read several from `config-xpui.ini` instead |

## Manual acceptance helper (agents, with the owner's OK: Spotify restarts)

| Command (in `src-tauri`) | Does |
|---|---|
| `cargo run --example real_apply -- apply <id> <color.ini> <user.css>` | Applies rendered files to the real Spotify through the app's own Rust code (`store::write_theme_files` + `Spicetify::apply`) |
| `cargo run --example real_apply -- restore` | `spicetify restore` through the same code |
