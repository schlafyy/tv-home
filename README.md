# Home for TizenBrew

A TV home screen for Samsung Tizen TVs running [TizenBrew](https://github.com/reisxd/TizenBrew).

- Continue watching from your Trakt account, which Nuvio keeps up to date (log in with a code at trakt.tv/activate)
- New episodes of the series you watch, released since you last watched them, and what comes out this week
- Search films and series (Cinemeta): press up from the top row to reach the magnifier above it
- OK on a title opens its page in the installed Nuvio TV app (`NuvioTV001.NuvioTV`, the Tizen WGT from
  github.com/NuvioMedia/NuvioTVSmart releases), through a `nuvio://movie|series/<imdb id>` link
- Popular movies and series (Stremio Cinemeta)
- Clock, date and local weather with the next hours and tomorrow (location from the TV's IP via geojs.io, or a city typed in Settings; weather from Open-Meteo)
- A sky that follows the time of day and the weather; the focused title's backdrop fills the screen
- App launcher: your TizenBrew modules and installed Samsung apps. Hold OK on a tile to move or remove it;
  All apps (end of the row) lists everything; hold OK there to add an app to the row or hide it
  (Settings shows hidden apps again). Common apps get their App Store icon; others the TV's icon
  or a brand-coloured letter
- After 3 minutes without a key press: a slow slideshow with the clock, date and weather in the bottom-left corner. Settings (end of the Apps row)
  chooses photos of Japan, big cities or both (Wikimedia Commons featured pictures, credited on screen),
  backdrops of your shows and films, or a mix. Night mode (on by default) shows only a dim clock 23:00–06:00

## Install as an app (recommended)

The installed app takes its code from this repo (via jsDelivr) each time it opens, so changes pushed
here reach the TV without reinstalling; offline it uses the copy inside the app. jsDelivr can take up
to 12 hours to pick up a push (purge: `https://purge.jsdelivr.net/gh/schlafyy/tv-home@main/assets/app.js`). The Home button stays Samsung's: on 2019 TVs it opens Samsung's ribbon over the
current app without telling apps anything (measured on a UE49RU7379), so it cannot be taken over
safely. Put Home first in Samsung's ribbon so Home, OK reaches it.

1. TV: Developer mode on, Host PC IP = your PC's IP.
2. PC: `sh build-wgt.sh && node tizen/install.js <TV IP>` (or TizenBrew Installer → Install from GitHub → `schlafyy/tv-home`).
3. TV: set Host PC IP back to `127.0.0.1` (TizenBrew needs that).

Signing needs an author certificate: `node tizen/make-cert.js author.p12 <password> "<name>"`
(after `tizenjs create-tizen-cert` once to fetch Tizen's CA files). Keep it: updates must use the
same certificate.

All apps shows the version, where the code came from and measured speed (time to open, frame rate
while moving around).

### Trakt

Home reads Trakt as the "TV Home" app at developer.trakt.tv/apps; its Client ID is in `app.js`
(public by design; Trakt's newer apps have no client secret). On the TV, OK on *Connect Trakt*
shows a code for trakt.tv/activate.

## Install as a TizenBrew module

TizenBrew → Module Manager → Add module → GitHub → `schlafyy/tv-home`.
To open it every time TizenBrew starts: Autolaunch Settings → choose Home.

Remote: arrows to move, OK to open, hold OK to edit an app tile, Back closes panels.

## Limits

- Nuvio's TizenBrew module (NuvioMedia/NuvioTVTizen) no longer works: its site, web.nuvioapp.space, is gone. Install the WGT:
  unzip it, `node tizen/sign.js <folder> <out.wgt> <author.p12> <password>`, then `node tizen/install.js <TV IP> <out.wgt>`.
- Continue watching shows what Trakt has: titles paused in Nuvio (with progress), and the last episode watched of each series.
- As a module, leaving an app exits TizenBrew; the installed app does not have this problem.

## Preview

Open `assets/index.html?demo` in a browser at 1920x1080. Extra demo switches: `hour=13`, `row=1`, `idle`, `wcode=61`, `all` (All apps), `menu` (tile menu), `settings`, `place` (weather place; `q=<city>` looks one up), `idlemode=photos|shows|both`.

## Before pushing

`git config core.hooksPath .githooks` once: each push then checks that `assets/app.js` only uses syntax the TV's
browser can run (ES2017).
