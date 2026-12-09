# Home for TizenBrew

A TV home screen for Samsung Tizen TVs running [TizenBrew](https://github.com/reisxd/TizenBrew).

- Continue watching from your Stremio account (log in with a code at link.stremio.com)
- Popular movies and series (Stremio Cinemeta)
- Clock, date and local weather (location from the TV's IP via geojs.io, weather from Open-Meteo)
- A sky that follows the time of day and the weather; the focused title's backdrop fills the screen
- App launcher: your TizenBrew modules and installed Samsung apps

## Install as an app (recommended)

The installed app opens when the TV starts or wakes from standby, and leaving an app with Back
returns to it. The Home button stays Samsung's: on 2019 TVs it opens Samsung's ribbon over the
current app without telling apps anything (measured on a UE49RU7379), so it cannot be taken over
safely. Put Home first in Samsung's ribbon so Home, OK reaches it.

1. TV: Developer mode on, Host PC IP = your PC's IP.
2. PC: `sh build-wgt.sh && node tizen/install.js <TV IP>` (or TizenBrew Installer → Install from GitHub → `schlafyy/tv-home`).
3. TV: set Host PC IP back to `127.0.0.1` (TizenBrew needs that).

Signing needs an author certificate: `node tizen/make-cert.js author.p12 <password> "<name>"`
(after `tizenjs create-tizen-cert` once to fetch Tizen's CA files). Keep it: updates must use the
same certificate. Helper log: `http://<TV IP>:47791/status`.

## Install as a TizenBrew module

TizenBrew → Module Manager → Add module → GitHub → `schlafyy/tv-home`.
To open it every time TizenBrew starts: Autolaunch Settings → choose Home.

Remote: arrows to move, OK to open, Back closes the Stremio login code.

## Limits

- Posters open Stremio Kai at its home page; Kai cannot be opened at a specific title.
- As a module, leaving an app exits TizenBrew; the installed app does not have this problem.

## Preview

Open `assets/index.html?demo` in a browser at 1920x1080. Extra demo switches: `hour=13`, `row=1`, `idle`, `wcode=61`.
