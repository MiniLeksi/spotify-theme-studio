# 0025. A button inside Spotify, answered by a small waiting helper

- Status: Accepted
- Date: 2026-12-12
- Decided by: the owner (chat, 2026-12-12: "start making the theme studio button inside spotify", then "can you make a little program listener that does not waste resourses and waits, so when i click the button it gets that and opens my app"). The shape is Claude's.
- Related: intents/I-008 U-07, ADR-0001 (Spotify is changed only through Spicetify)

## Context
The owner wants a button in Spotify that opens Theme Studio. Tried on the owner's Spotify 1.3.13 with a temporary extension `[observed]`:
- a custom link type (`window.open`, a clicked link, a hidden frame) never reached Windows, although the link type itself worked from Windows;
- `window.open` of an `http` address opens the web browser;
- `fetch` to a program listening on `127.0.0.1` reaches it, and Spotify can read the answer (origin `https://xpui.app.spotify.com`).

## Decision
1. A **Spicetify extension** (`theme-studio-button.js`) adds one button to Spotify's top bar. It sends `POST http://127.0.0.1:47821/open`.
2. **A waiting helper** answers. It is Theme Studio's own program started as `theme-studio.exe --listen`: no window and no web view, one thread
   asleep in `accept` until a request arrives. It brings Theme Studio's window to the front if one is open, otherwise it starts the app, which
   then brings itself to the front (`--from-button`). Windows only allows that for the program that sent the last input, so it first sends
   a mouse move of zero distance. Each start of the app replaces a waiting helper, so an
   install or update never leaves the old program answering.
3. It **starts with Windows** (a value under `HKCU\…\CurrentVersion\Run`) only while the button is switched on.
4. **Settings** has one switch: add the button (Spicetify config + apply) or remove it (and the helper and the start-with-Windows value).
5. The helper listens on this PC only and does one thing. `/open` needs Spotify's web origin; `/ping` and `/quit` refuse any request that has an
   origin (a browser always sends one with a `POST`, so no web page can stop the helper).

## Alternatives considered
| Option | Why not |
|---|---|
| Link type `themestudio://` | Spotify does not pass it to Windows `[observed]` |
| Through the web browser | Leaves a tab, asks every time, and needs a public web page |
| Keep the whole app running by the clock | The owner asked for something that does not waste resources |
| A second, separate helper program | The installer and updater would have to ship and close two programs |

## Consequences
- The button works only where Spicetify's extension is applied. `spicetify restore` removes it until the next apply.
- One small process runs while the button is on. The app stops it before installing an update and starts it again afterwards.
- Another local program could ask the helper to open Theme Studio. That is all it can do.
- The development build never registers itself to start with Windows.
- Revisit if Spotify starts blocking requests to `127.0.0.1`.
