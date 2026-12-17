# How to re-apply your theme after a Spotify update

*How-to · Spotify updates replace the files Spicetify modified, so the theme disappears.*

- **In the app**: open Morphfy JS Atelier. A banner says *"Spotify updated itself, so your design is gone."* Click **Re-apply my design** (or press **Apply** on any design).
  When Spicetify answers that Spotify changed since its backup, the app runs `spicetify backup apply` by itself (since v1.2.1, I-005 U-06). Only when Spicetify says Spotify must be re-installed does the app stop with an error.
- **Without the app**: close Spotify, then run:
  ```powershell
  spicetify backup apply
  ```
  If Spicetify reports it doesn't support the new Spotify version yet, update Spicetify first:
  ```powershell
  spicetify upgrade
  ```
