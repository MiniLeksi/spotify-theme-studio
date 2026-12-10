# How to set up the development environment

*How-to · for a fresh Windows machine. On the owner's PC, steps 1–2 were done on 2026-12-10.*

1. Install the toolchain (winget, official publishers):
   ```powershell
   winget install --id Git.Git -e
   winget install --id GitHub.cli -e
   winget install --id OpenJS.NodeJS.LTS -e
   winget install --id Rustlang.Rustup -e
   winget install --id Microsoft.VisualStudio.2022.BuildTools -e --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
   ```
2. **Open a new terminal** so PATH updates, then check:
   ```powershell
   git --version; gh --version; node -v; npm -v; rustc -V; cargo -V
   ```
   If `rustc` is missing: `rustup default stable`.
3. Sign in to GitHub (the owner does this; it opens the browser): `gh auth login --web --git-protocol https`, then `gh auth setup-git`.
4. Clone or open the repo, then `npm install` (after Phase A has created `package.json`).
5. Run `npm run check`. It must be green before any change.
6. Spotify + Spicetify: follow [switch-to-desktop-spotify.md](switch-to-desktop-spotify.md), then the `spicetify-ops` skill.
