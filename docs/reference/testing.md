# Reference: testing

*Reference · normative (ADR-0012). The tooling is set up in Phase A (I-002 U-01 and U-08). Keep the script names.*

## 1. Levels

| Level | What it proves | Where tests live | Tool | Command | Runs |
|---|---|---|---|---|---|
| **Unit** | One function or module is correct in isolation | next to code: `src/**/*.test.ts`; Rust `#[cfg(test)]` | Vitest · cargo test | `npm test` | every commit (in `check`) |
| **Integration** | Modules work together: engine → render → file text; adapters ↔ mocked IPC; Rust commands ↔ temp files ↔ fake spicetify | `tests/integration/*.test.ts`; `src-tauri/tests/*.rs` | Vitest + `@tauri-apps/api/mocks` · cargo test | `npm run test:integration` | every commit (in `check`) |
| **System** | The real built app (window, IPC, Rust, file system, process spawning) works as one, with the fake spicetify and a temp data dir | `tests/system/*.spec.ts` | WebdriverIO + tauri-driver (+ msedgedriver) | `npm run test:system` | before milestone tags; after any Rust or IPC change |
| **End-to-end** | Owner journeys work start to finish: pick colour → preview → apply; template → save → re-apply; photo → wallpaper → apply | `tests/e2e/*.spec.ts` | Playwright against the Vite UI with fake adapters | `npm run test:e2e` | every UI commit; before tags |
| **Real-Spotify acceptance** | The theme really appears in the owner's Spotify | checklist in §5 | manual + screenshots (computer-use) | n/a | each milestone, **with the owner's OK** |
| **Performance** | Budgets in §3 hold | `**/*.bench.ts`, `tests/perf/*` | Vitest bench + assertions; Playwright timing | `npm run test:perf` | engine or UI commits; before tags |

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

## 3. Performance budgets (fail the test if exceeded; 2× margin allowed on slow CI machines via `PERF_MARGIN`)

| What | Budget |
|---|---|
| `schemeFromSeed` + readability enforcement | < 2 ms |
| `extractPalette` on 128×128 pixels | < 50 ms |
| Preview update after a colour change (UI, Playwright) | < 50 ms to repaint |
| Photo drop → swatches shown (2 MP JPEG) | < 500 ms |
| App cold start to interactive (system test) | < 2 s |
| `renderSpicetifyTheme` with a wallpaper | < 30 ms, output `user.css` < 1.5 MB |

## 4. Test seams (built in I-002 U-05/U-08)

| Seam | Env var | Used by |
|---|---|---|
| spicetify executable path | `THEME_STUDIO_SPICETIFY_BIN` | integration + system tests point it at `tests/fixtures/fake-spicetify/` |
| Data directory (instead of `%APPDATA%\ThemeStudio` and the Spicetify themes folder) | `THEME_STUDIO_DATA_DIR` | integration + system tests use a temp dir |
| Adapters in the UI | `src/adapters/fake.ts` | e2e (Playwright) and UI unit tests |

The fake spicetify writes each call's arguments to `calls.jsonl` and returns the result from `scenario.json`
(success, "version not supported", crash…), so error paths can be tested.

## 5. Real-Spotify acceptance checklist (milestones only; ask the owner first: Spotify restarts)
1. `spicetify -v` works, and Spotify is the desktop build (`spicetify-ops` step 1).
2. Apply the milestone's theme from the **built** app (not dev mode).
3. Screenshot Home, a playlist, search, the right-click menu, Now Playing and lyrics. Compare them with the app preview.
4. Text is readable on every screenshot. Nothing is left in stock green (except items listed as known in `spike-findings.md`).
5. Restore works, and re-apply works.
6. Store the screenshots in `docs/tutorials/img/acceptance/<milestone>/` and record the result in the intent's bolt log.
