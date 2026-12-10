# Reference: commands

*Reference · the npm scripts are created in Phase A (I-002 U-01). **Keep these names**, because CLAUDE.md and the hooks rely on them.*

| Command | Does | Must pass before commit |
|---|---|---|
| `npm install` | Install JS dependencies | — |
| `npm run dev` | Start the app in dev mode (`tauri dev`), with hot reload | — |
| `npm run check` | **lint + typecheck + unit tests + `cargo clippy -D warnings`**: the single gate | ✅ |
| `npm test` | Unit tests (Vitest) once | (part of check) |
| `npm run test:watch` | Unit tests in watch mode | — |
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
