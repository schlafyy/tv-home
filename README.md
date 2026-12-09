# Home for TizenBrew

A TV home screen for Samsung Tizen TVs running [TizenBrew](https://github.com/reisxd/TizenBrew).

- Continue watching from your Stremio account (log in with a code at link.stremio.com)
- Popular movies and series (Stremio Cinemeta)
- Clock, date and local weather (location from the TV's IP via geojs.io, weather from Open-Meteo)
- A sky that follows the time of day and the weather; the focused title's backdrop fills the screen
- App launcher: your TizenBrew modules and installed Samsung apps

## Install as the TV's home screen (recommended)

The installed app opens when the TV starts and comes back after the Home button: a background
watcher checks the TV's app status and reopens Home when Samsung's home screen takes over.

1. TV: Developer mode on, Host PC IP = your PC's IP.
2. PC: run the TizenBrew Installer, connect to the TV, Install from GitHub → `schlafyy/tv-home`.
3. TV: set Host PC IP back to `127.0.0.1` (TizenBrew needs that).

To reach Samsung's home screen, pick the "Samsung Home" tile (or press Home three times quickly);
the watcher waits until Home is opened again. Watcher status: `http://<TV IP>:47791/status`.

Build the package yourself: `sh build-wgt.sh` (needs [tizen.js](https://github.com/reisxd/tizen.js) and an author certificate).

## Install as a TizenBrew module

TizenBrew → Module Manager → Add module → GitHub → `schlafyy/tv-home`.
To open it every time TizenBrew starts: Autolaunch Settings → choose Home.

Remote: arrows to move, OK to open, Back closes the Stremio login code.

## Limits

- Posters open Stremio Kai at its home page; Kai cannot be opened at a specific title.
- As a module, leaving an app exits TizenBrew; the installed app does not have this problem.
- YouTube-style apps that never report themselves visible may leave the TV on Samsung's home; press Back or open Home from the app row.

## Preview

Open `assets/index.html?demo` in a browser at 1920x1080. Extra demo switches: `hour=13`, `row=1`, `idle`, `wcode=61`.
