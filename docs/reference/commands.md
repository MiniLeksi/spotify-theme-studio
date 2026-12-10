# Reference: commands

*Reference · the npm scripts are created in Phase A (I-002 U-01). **Keep these names**, because CLAUDE.md and the hooks rely on them.*

| Command | Does | Must pass before commit |
|---|---|---|
| `npm install` | Install JS dependencies | — |
| `npm run dev` | Start the app in dev mode (`tauri dev`), with hot reload | — |
| `npm run check` | **lint + typecheck + unit + integration + `cargo clippy -D warnings` + `cargo test`**: the single gate | ✅ |
| `npm test` | Unit tests (Vitest) once | (part of check) |
| `npm run test:watch` | Unit tests in watch mode | — |
| `npm run test:integration` | Integration tests (Vitest + mocked IPC; Rust with temp dirs + fake spicetify) | (part of check) |
| `npm run test:e2e` | Playwright owner journeys against the UI with fake adapters | UI/engine commits |
| `npm run test:system` | Built desktop app via WebdriverIO + tauri-driver, fake spicetify, temp data dir | Rust/IPC commits |
| `npm run test:perf` | Performance budgets (`docs/reference/testing.md` §3) | UI/engine commits |
| `npm run test:all` | check + e2e + system + perf | before milestone tags |
| `npm run coverage` | Coverage report; fails below the floors | before milestone tags |
| `npm run lint` / `npm run format` | ESLint / Prettier | (part of check) |
| `npm run build` | Release build → `src-tauri/target/release/bundle/` | before tagging a milestone |

## Spicetify (run by the app; agents use them only through the `spicetify-ops` skill)

| Command | Does |
|---|---|
| `spicetify -v` | Version (also proves it's installed) |
| `spicetify backup apply` | First-time: back up stock Spotify, then apply |
| `spicetify config current_theme ThemeStudio color_scheme <id>` | Select our theme + scheme |
| `spicetify apply` | Apply; restarts Spotify |
| `spicetify restore` | Put stock Spotify back |
| `spicetify path userdata` / `spicetify -c` | Show where Spicetify keeps its config (to verify paths) |
