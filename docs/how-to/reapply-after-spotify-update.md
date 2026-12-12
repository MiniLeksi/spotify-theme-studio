# How to re-apply your theme after a Spotify update

*How-to · Spotify updates replace the files Spicetify modified, so the theme disappears.*

- **In the app** (after I-005): open Morphfy JS Atelier. A banner says *"Spotify updated — re-apply your theme"*. Click **Re-apply**.
- **Without the app**: close Spotify, then run:
  ```powershell
  spicetify backup apply
  ```
  If Spicetify reports it doesn't support the new Spotify version yet, update Spicetify first:
  ```powershell
  spicetify upgrade
  ```
