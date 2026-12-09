# Home for TizenBrew

A TV home screen for Samsung Tizen TVs running [TizenBrew](https://github.com/reisxd/TizenBrew).

- Continue watching from your Stremio account (log in with a code at link.stremio.com)
- Popular movies and series (Stremio Cinemeta)
- Clock, date and local weather (location from the TV's IP via geojs.io, weather from Open-Meteo)
- A sky that follows the time of day and the weather; the focused title's backdrop fills the screen
- App launcher: your TizenBrew modules and installed Samsung apps

## Install

TizenBrew → Module Manager → Add module → GitHub → `schlafyy/tv-home`.
To open it every time TizenBrew starts: Autolaunch Settings → choose Home.

Remote: arrows to move, OK to open, Back closes the Stremio login code.

## Limits

- Posters open Stremio Kai at its home page; Kai cannot be opened at a specific title.
- Leaving an app exits TizenBrew; open TizenBrew again to come back here.

## Preview

Open `assets/index.html?demo` in a browser at 1920x1080. Extra demo switches: `hour=13`, `row=1`, `idle`, `wcode=61`.
