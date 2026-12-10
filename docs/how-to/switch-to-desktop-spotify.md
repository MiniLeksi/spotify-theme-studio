# How to switch from Microsoft Store Spotify to desktop Spotify

*How-to · the owner does this themselves (it uninstalls an app). Takes about 5 minutes.*

**Why:** Spicetify can't reliably modify the Microsoft Store version of Spotify ([risk R5](../explanation/risks.md)).

1. Close Spotify completely: right-click its tray icon → Quit.
2. **Start → Settings → Apps → Apps & features → Spotify → Uninstall.**
3. Download the installer from **spotify.com/download** (the "Download" button, *not* the Microsoft Store link) and run it.
4. Log in. Playlists and your library come back automatically. **Downloaded songs need to be downloaded again.**
5. Check it worked: this command should print `True`:
   ```powershell
   Test-Path "$env:APPDATA\Spotify\Spotify.exe"
   ```
6. Optional but recommended: in Spotify, turn off *"Open Spotify automatically after you log into the computer"*.
   It makes re-applying themes after updates less fiddly.
