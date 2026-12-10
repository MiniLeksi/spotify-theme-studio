# 0004. Tauri 2 + React + TypeScript; logic in TypeScript

- Status: Accepted
- Date: 2026-12-10
- Decided by: owner (picked the recommended option; owner isn't an engineer, so future stack questions are Claude's)
- Related: docs/explanation/architecture.md

## Context
Spotify's UI is HTML/CSS, so a web-tech UI can render a preview mock using the same colour variables Spicetify writes,
which gives a faithful preview. WebView2 is already installed `[observed]`.

## Decision
Desktop shell: **Tauri 2**. UI: **React + TypeScript + Vite**. Tests: **Vitest**. All business logic lives in TypeScript
(`src/engine`, which is pure). Rust is limited to glue: file I/O, running `spicetify.exe`, reading versions.

## Alternatives considered
| Option | Why not |
|---|---|
| Electron | About 150 MB, heavier on RAM; no benefit for this app |
| C# WPF / WinUI 3 | The preview would have to re-create Spotify's look in XAML, so it would match less closely |
| Python + PySide6 | Clunky packaging, dated UI |

## Consequences
+ About a 10 MB app, and one language for nearly all logic and tests.
− Needs the Rust toolchain and the VS C++ Build Tools to build (installed 2026-12-10).
