# How to restore original Spotify

*How-to · works whether or not Morphfy JS Atelier is running.*

- **In the app** (after I-005): My themes → **Restore original Spotify**.
- **Without the app**: close Spotify, then run:
  ```powershell
  spicetify restore
  ```
  Spotify restarts looking stock. Your themes stay saved in `%APPDATA%\ThemeStudio\`, so you can re-apply any time.
- **If even that fails**: reinstall Spotify from spotify.com. It overwrites everything Spicetify changed.
