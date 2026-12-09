# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Static HTML/CSS/JS, no framework, loaded by TizenBrew as an "app" module from the public GitHub repo schlafyy/tv-home (served via jsDelivr). Must run on Samsung UE49RU7379 (2019, Tizen 5.0, Chromium 63 engine): ES2017 syntax only, no flex gap, no backdrop-filter, no optional chaining.

## Users
The developer and their household, on a 49" Samsung TV from the sofa, using only the TV remote (arrows, OK, Back).

## Product Purpose
A home screen inside TizenBrew that replaces hunting through Samsung's app list: see what you were watching, what's new, the time and weather, and launch any app in one or two presses. Success: from opening TizenBrew to playing something in under 5 seconds.

## Positioning
It knows the household's own Stremio account (continue watching) and the TizenBrew modules (Stremio Kai, TizenTube) that Samsung's home screen can't see.

## Operating Context
Living-room TV, viewed from about 2-3 m, often in the evening with dim lights. Only remote navigation: focus must always be obvious. Streams are played in Stremio Kai with TorBox; TizenTube for YouTube; native Samsung apps such as Netflix.

## Capabilities and Constraints
- Continue watching from the Stremio account (login by code at link.stremio.com, same as Stremio Kai).
- Trending movies and series from Stremio's public Cinemeta catalogs.
- Clock, date, current weather (location detected from the TV's IP via a free service; Open-Meteo for weather).
- App launcher: TizenBrew modules (via TizenBrew's local socket) and installed Samsung apps (tizen.application).
- Limits: cannot open Stremio Kai at a specific title (Kai has no deep links), so posters open Kai's home; cannot replace Samsung's boot home screen; becomes the home by being TizenBrew's auto-launch module.

## Evidence on Hand
Real data comes from the user's Stremio account and Cinemeta at runtime; screenshots for review use synthetic data.

## Product Principles
- Remote first: every action reachable with arrows + OK; focus is unmistakable from the sofa.
- Resume beats browse: what you were watching comes first.
- Fast on old hardware: few images in memory, no heavy effects.
