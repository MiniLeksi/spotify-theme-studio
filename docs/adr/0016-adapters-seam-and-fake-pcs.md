# 0016. Reach the PC only through one `Adapters` interface, with fakes at every level

- Status: Accepted
- Date: 2026-12-11
- Decided by: Claude (technical; flagged to the owner in plain words), following ADR-0004 and ADR-0012
- Related: ADR-0004, ADR-0011, ADR-0012, [architecture](../explanation/architecture.md), [engine-api](../reference/engine-api.md), [testing](../reference/testing.md) §4, I-002 U-05, U-06, U-08

## Context
ADR-0012 asks for tests at five levels, and no level below the real-Spotify check may touch the owner's Spotify `[doc]`.
The UI needs the PC for six things (which Spotify, apply, restore, save, list, delete designs), and every one of them can fail
in ways the owner must understand in plain words (architecture.md, "Error model"). Phase B adds screens on top of whatever
shape is chosen now, so changing it later means rewriting every screen and every test `[inferred]`.

## Decision
1. **One interface, `Adapters`** (`src/adapters/types.ts`), is the only way the UI reaches the PC. Every method returns a
   `Promise<Result<T, AppError>>` and **never rejects or throws**; `AppError.kind` is one of a fixed list, shared word for word
   with Rust's `ErrorKind`, and the UI maps each kind to one message and one action (`src/ui/messages.ts`).
2. **One real implementation** (`src/adapters/tauri.ts`, the only file that imports `@tauri-apps/api`; lint forbids it in `src/ui` and `src/engine`)
   and **one in-memory fake** (`src/adapters/fake.ts`) that records every call and can be told to fail.
3. **One injection point:** `adapters()` in `src/adapters/index.ts` returns the real ones inside the app window and the fake in a plain
   browser. `main.tsx` calls it **once** and passes the result to `<App adapters={…}>`; components never pick their own.
4. **Fake PCs by address:** in a browser, `?pc=spicetify-missing`, `?pc=store-spotify` or `?pc=no-spotify` makes the fake pretend to be
   that PC, so Playwright journeys (and the owner, in `npm run vite:dev`) can see every environment screen. Unknown names mean a healthy PC.
5. **Below the adapters, two environment seams in Rust:** `THEME_STUDIO_SPICETIFY_BIN` (run this program instead of `spicetify`) and
   `THEME_STUDIO_DATA_DIR` (one folder that stands in for `%APPDATA%` and `%LOCALAPPDATA%`). Only `commands.rs` reads them. Integration
   and system tests point them at a **fake spicetify**, a real `.exe` (`tests/fixtures/fake-spicetify/`) that records its arguments and
   plays scripted results, and at a throwaway folder.

## Alternatives considered
| Option | Why not |
|---|---|
| Call `invoke` from components | Every screen test would need Tauri mocked by hand; the error shape would differ per screen |
| Adapters that throw on failure | A forgotten `try` shows a raw error or leaves "Applying…" stuck; `Result` makes the failure path impossible to skip in TypeScript |
| Mock the Tauri IPC in Playwright instead of a fake | Couples the journeys to command names and argument shapes; the fake is smaller and is itself tested (`fake.test.ts`) |
| Mock `spicetify` inside Rust (a trait) instead of a fake `.exe` | Would not test the real process spawning, quoting, exit codes and console-window flags, which is where Windows surprises live |
| A settings file for the test seams | Could be left behind on the owner's PC and silently redirect the real app; environment variables die with the test process |

## Consequences
+ Every screen is testable at unit and e2e level with no PC behind it, and every failure has a plain message (a test fails if a kind lacks one).
+ The system tests run the real built app end to end without ever touching the owner's Spotify or designs.
− Each new PC capability costs four pieces: a Rust command, an `Adapters` method, the fake's version, and tests at each level. That is the
  price of honest tests; Phase B adds capabilities this way (engine-api.md, "Stability rules").
− The fake can drift from the real thing. Guard: the system tests call the same commands through the real window.
Revisit if Theme Studio ever needs a second front end (it doesn't: ADR-0002).
