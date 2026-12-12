# Reference: testing

*Reference · normative (ADR-0012). Tooling set up and proven in I-002 U-01 and U-08 (2026-12-10). Keep the script names.*

## 1. Levels

| Level | What it proves | Where tests live | Tool | Command | Runs |
|---|---|---|---|---|---|
| **Unit** | One function or module is correct in isolation | next to code: `src/**/*.test.ts`; Rust `#[cfg(test)]` | Vitest · cargo test | `npm test` | every commit (in `check`) |
| **Integration** | Modules work together: engine → render → file text; adapters ↔ mocked IPC; Rust commands ↔ temp files ↔ fake spicetify | `tests/integration/*.test.ts`; `src-tauri/tests/*.rs` | Vitest + `@tauri-apps/api/mocks` · cargo test | `npm run test:integration` | every commit (in `check`) |
| **System** | The real built app (window, IPC, Rust, file system, process spawning) works as one, with the fake spicetify and a temp data dir | `tests/system/*.spec.ts` | WebdriverIO + tauri-driver (+ msedgedriver) | `npm run test:system` | before milestone tags; after any Rust or IPC change |
| **End-to-end** | Responsive window: `tests/e2e/responsive.spec.ts` resizes a live page between 320 and 1440 px and checks nothing spills sideways and every button stays reachable. Owner journeys work start to finish: pick colour → preview → apply; template → save → re-apply; photo → wallpaper → apply | `tests/e2e/*.spec.ts` | Playwright against the Vite UI with fake adapters | `npm run test:e2e` | every UI commit; before tags |
| **Real-Spotify acceptance** | The theme really appears in the owner's Spotify | checklist in §5 | manual + screenshots **the owner pastes** (computer-use is blocked for Spotify by policy) | n/a | each milestone, **with the owner's OK** |
| **Performance** | Budgets in §3 hold | `tests/perf/*.perf.test.ts` (helpers in `tests/perf/budget.ts`); UI timings in Playwright | Vitest (project `perf`, files run one at a time) + median-of-101 budget assertions | `npm run test:perf` | engine or UI commits; before tags |

### Tools as installed (versions: `docs/reference/environment.md`)
- **Unit / integration:** Vitest projects `unit` (`src/**/*.test.ts(x)`) and `integration` (`tests/integration/**`). React tests opt into jsdom with `// @vitest-environment jsdom`.
- **End-to-end:** Playwright on the **installed Microsoft Edge** (`channel: 'msedge'`, headless; no browser download). `playwright.config.ts` starts `npm run vite:dev` itself. No retries: a flaky test is a bug.
- **System:** `tests/system/wdio.conf.ts`. `onPrepare` builds the real app (`tauri build --debug --no-bundle`, bundled UI, not the dev server) into its **own build folder** `src-tauri/target/system-tests/` (Windows locks a running `.exe`, so an open Morphfy JS Atelier window built in `src-tauri/target/debug` must not block the build), and the fake spicetify. A failed setup step throws WebdriverIO's `SevereServiceError` (`tests/system/harness.ts`), which **stops the run**: an ordinary error is only logged and the tests would run against an old copy of the app (`regression: a failed build step stops the system tests…`, 2026-12-11). Each session starts `tauri-driver` (from `~/.cargo/bin`) with the **matching** Edge WebDriver from `scripts/get-edgedriver.ps1`, and the test seams pointing at `tests/.tmp/system/`. The window reports itself as `webview2 <version>`. Before each spec, a `before` hook waits (up to 15 s) until the page is complete and Tauri's IPC bridge exists: the session can start before the page has loaded (flaky failure seen once, 2026-12-11). A JavaScript error inside `apply.spec.ts`'s bridge calls now arrives as text with the page state, not as an empty `{}`.
- **Fake spicetify:** a small Rust program in `tests/fixtures/fake-spicetify/` (a real `.exe`, so it is spawned exactly like Spicetify). `npm run fake-spicetify:build` builds it; `test:integration` and `coverage` run that first. Its state folder comes from `FAKE_SPICETIFY_STATE_DIR`. Without it, or with a broken `scenario.json`, it exits 3 with a message. Helper: `tests/fixtures/fake-spicetify.ts` (`createFakeSpicetify()`).
- **Recorded Spotify class list:** `tests/fixtures/spotify-1.3.13.2972/classes.txt` (the 1,481 stable names from Spicetify's `css-map.json`). Next to it, `testids.txt` (327 `data-testid` values) and `icon-paths.txt` (the first characters of the play/pause shapes, enough to tell them apart without copying the artwork), read from Spicetify's untouched copy `%APPDATA%\spicetify\Extracted\Raw\xpui` (I-007 U-01). Renew all three together when Spotify updates.
  `tests/integration/render-selectors.test.ts` fails if `user.css` targets a class that isn't in it (besides Spotify's own `encore-*` / `Root__*`).
  **After a Spotify update:** record a new list next to it and point the test at it (risk R8).
- **Snapshots:** `src/engine/__snapshots__/*.color.ini` / `*.user.css` are real files, readable in review. Update them only on purpose
  (`npx vitest run -u`), and say why in the commit body (palette-rules).
- **When Edge updates:** WebView2 updates with it, and the driver must match. `scripts/get-edgedriver.ps1` fetches the new matching driver on the next system run (Microsoft-signed check, version check).
- Each level's smoke test was broken on purpose once and seen red (I-002 bolt log, U-08).

`npm run check` = lint + typecheck + unit + integration + `cargo clippy -D warnings` + `cargo test`. It must stay **under about 90 s**.
`npm run test:all` = check + e2e + system + perf. Required before every milestone tag.

## 2. Rules
- **Never assume it works.** A criterion is ticked only with evidence (a test name, or recorded manual output) in the bolt log.
- **Test first** for engine and adapters (`tdd` skill). UI gets tests in the same commit as the code.
- **Regression tests** for every bug: red → green → red → green (see the [how-to](../how-to/fix-a-bug-with-a-regression-test.md)).
  Name them `regression: <short bug description>` and link the bolt log entry in a comment.
- **Deterministic:** no real time, randomness or network in tests. Use a seeded PRNG and fake timers. Flaky tests get fixed or quarantined
  with an issue in the bolt log within the same session. They're never ignored.
- **No real Spotify** below the acceptance level. Use the fake spicetify and a temp data dir (seams below).
- **Coverage floors:** `src/engine` ≥ 95% lines and branches; overall ≥ 80% (enforced by Vitest config).
- **Test names describe behaviour:** `"keeps subtext readable on a white photo wallpaper"`, not `"test3"`.
- No tautological tests (asserting the mock returns what you told it to) and no tests coupled to implementation details (`tdd` skill).

### GitHub CI and the release checks (I-012)
`.github/workflows/ci.yml` runs every level above in parallel jobs on a clean Windows machine (static, unit, integration, Rust, browser journeys in 2 shards, performance). `release.yml` publishes only when they are green. After publishing, two more checks read the release back:

| Check | What it proves | Where |
|---|---|---|
| `scripts/verify-release.ts <tag>` | the installer, its `.sig` and `latest.json` are all there, agree on the version and signature, and the signature verifies against the public key inside the app (a failing release is pulled back to a draft) | tests: `tests/integration/verify-release.test.ts` (one real-release fixture in `tests/fixtures/release/`) |
| `installer-smoke.yml` → `scripts/smoke-installer.ps1 -Tag <tag>` | the real installer installs silently with no admin question, the app starts and keeps running, Windows lists the right version, and the silent uninstall removes it all. **Runs only on GitHub** (the script refuses to run elsewhere: it uninstalls the app). Run it by hand from the Actions tab for any tag | workflow |

The built-app tests (`system` job in `ci.yml`) run in the release path. On GitHub's machine the runner is an administrator and the app's web view cannot be reached while the app runs elevated (`DevToolsActivePort file doesn't exist`), so the job builds everything as administrator and runs `npm run test:system` as a throwaway ordinary user (`scripts/system-as-ordinary-user.ps1`, which refuses to run off GitHub). On your PC `npm run test:system` is unchanged.

## 3. Performance budgets (fail the test if exceeded; 2× margin allowed on slow CI machines via `PERF_MARGIN`)

| What | Budget |
|---|---|
| `schemeFromSeed` + readability enforcement | < 2 ms |
| `parseTheme` (open a saved design, incl. `JSON.parse`) | < 1 ms |
| `renderSpicetifyTheme` (color.ini + user.css) | < 1 ms |
| `extractPalette` on 128×128 pixels | < 50 ms |
| `schemeFromPhoto` | < 2 ms |
| Preview update after a colour change | < 50 ms input-to-paint, median of 15 in real Edge (`tests/e2e/one-colour.spec.ts`); the screen's own share (scheme + React update) < 16 ms (`tests/perf/preview.perf.test.tsx`, measured 1.3 ms) |
| Photo drop → swatches shown (2 MP JPEG) | < 500 ms |
| App cold start to interactive (system test) | < 2 s |
| `renderSpicetifyTheme` with a wallpaper | < 30 ms, output `user.css` < 1.5 MB |
| `enforceWallpaperReadability` (C6, worst case) | < 5 ms |
| `renderSpicetifyTheme` with three 300 KB embedded fonts | < 30 ms |
| A PC with a lot on it (250 saved designs, 400 Windows fonts, 150 starred fonts and 150 starred colours; `tests/perf/many-records.perf.test.tsx`, measured here in brackets) | read and sort the 250 designs < 25 ms (5); draw My designs < 500 ms (109); draw the 400-font list with its stars < 600 ms (152). Real-browser layout: `tests/e2e/many-records.spec.ts` (no sideways spill at 360, 800, 1300 px; long names wrap inside their cards; lists scroll to the end; saving one more answers within 2.5 s (alone it takes 0.3 to 0.5 s; the exact budgets are the speed tests); screenshots in `test-results/many/`) |
| `user.css` size (any design) | refused above 1.5 MB with a plain message (`USER_CSS_LIMIT`, render.ts) |

## 4. Test seams (built in I-002 U-05/U-08)

| Seam | Env var | Used by |
|---|---|---|
| spicetify executable path | `THEME_STUDIO_SPICETIFY_BIN` | integration + system tests point it at `tests/fixtures/fake-spicetify/` |
| Data directory: stands in for **both** `%APPDATA%` and `%LOCALAPPDATA%`, so designs (`<dir>\ThemeStudio\themes`), the Spicetify theme folder (`<dir>\spicetify\Themes\ThemeStudio`), "Spotify" (`<dir>\Spotify`) and Store packages (`<dir>\Packages`) all move into one throwaway folder (`src-tauri/src/places.rs`) | `THEME_STUDIO_DATA_DIR` | integration + system tests use a temp dir |
| Where the app looks for updates: another `latest.json` address (an update must still be signed with the app's key, so this cannot install anything unsigned; the system-test build also allows plain http, only for that build) | `THEME_STUDIO_UPDATE_URL` | `tests/system/update.spec.ts` serves a fake one |
| The port of the Spotify button's waiting helper, so a test never meets the owner's | `THEME_STUDIO_BUTTON_PORT` | `tests/system/button.spec.ts` |
| Adapters in the UI | `src/adapters/fake.ts` | e2e (Playwright) and UI unit tests |
| Which menu is open at the start | page address `?start=colour` (or `photo`, `templates`, `parts`, `icons`, `menus`, `designs`, `settings`); tests open a menu with `openScreen` (`src/ui/navigate.testkit.ts`, `tests/e2e/nav.ts`, `tests/system/harness.ts`): click the menu's name in the left column unless it is already open | every UI test |
| Which PC the browser fake pretends to be | page address `?pc=spicetify-missing` / `store-spotify` / `no-spotify` / `spotify-updated` / `update-ready` / `many-records` (250 saved designs, 400 fonts; `src/adapters/manyRecords.testkit.ts`) (`fakeEnvironment`, `src/adapters/index.ts`) | e2e journeys for broken PCs |

The two "comes to the front" tests in `button.spec.ts` need a real desktop, so they run on the owner's PC and are skipped on GitHub.

The fake spicetify writes each call's arguments to `calls.jsonl` (one `{"args":[…]}` per line, each in a single write so fakes running at once never merge lines) and returns the result from `scenario.json`
(success, "version not supported", crash…), so error paths can be tested. Format, keyed by the first argument:
`{ "commands": { "apply": { "exit": 1, "stdout": "", "stderr": "error: …", "sleepMs": 0 } } }`. Unscripted commands answer like a
healthy Spicetify 2.46.7 (`-v` → `2.46.7`, exit 0). The system tests also set `FAKE_SPICETIFY_STATE_DIR`, which the app passes on to the fake (child processes inherit it); the Rust
integration tests give each run its own state folder with `Spicetify::with_env`, so they never change the test process's environment.
The screen asks for Spicetify's version (`-v`) whenever it opens, so system tests that read `calls.jsonl` ignore `-v` calls. `tests/system/one-colour.spec.ts` drives the screen itself, with a pretend desktop Spotify (empty `Spotify.exe` + `prefs`) in the data folder for that file only.
System tests call commands through the window's own IPC bridge (`tests/system/apply.spec.ts`); inside the page a failure must travel
under a key other than `error`, because WebDriver reads a returned `error` field as its own failure (observed 2026-12-11).

## 5. Real-Spotify acceptance checklist (milestones only; ask the owner first: Spotify restarts)
1. `spicetify -v` works, and Spotify is the desktop build (`spicetify-ops` step 1).
2. Apply the milestone's theme from the **built** app (not dev mode).
3. Screenshot Home, a playlist, search, the right-click menu, Now Playing and lyrics. Compare them with the app preview.
4. Text is readable on every screenshot. Nothing is left in stock green (except items listed as known in `spike-findings.md`).
5. Restore works, and re-apply works.
6. Store the screenshots in `docs/tutorials/img/acceptance/<milestone>/` and record the result in the intent's bolt log.
