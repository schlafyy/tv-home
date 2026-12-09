/* TV home screen: the installed Home app (tizen/config.xml) or a TizenBrew "app" module.
   Runs on Tizen 5.0 (Chromium 63): no optional chaining, no ??, no catch without a binding,
   no Promise.finally. */
(function () {
  'use strict';
  if (window.HOME_STARTED) return; // the loader may fall back to the built-in copy while GitHub's arrives
  window.HOME_STARTED = true;

  var VERSION = '1.1.0';
  var T0 = (window.performance && performance.timing && performance.timing.navigationStart) || Date.now();
  var params = new URLSearchParams(location.search);
  var DEMO = params.has('demo');
  var API = 'https://api.strem.io/api/';
  var LINK = 'https://link.stremio.com/api/v2/';
  var CINEMETA = 'https://v3-cinemeta.strem.io';
  var IMG = function (kind, id) { return 'https://images.metahub.space/' + kind + '/medium/' + id + '/img'; };
  // Installed Samsung apps with these names come first in the default Apps row.
  var FAVOURITE_APPS = ['Netflix', 'YouTube', 'Prime Video', 'Disney+', 'HBO Max', 'Max', 'SkyShowtime', 'Spotify', 'Apple TV'];
  var DEFAULT_PINNED = 10;
  // Tile colour for an app whose icon cannot be read.
  var BRAND = { 'Netflix': '#e50914', 'YouTube': '#ff0033', 'Prime Video': '#00a8e1', 'Disney+': '#113ccf', 'HBO Max': '#5822b4', 'Max': '#002be7',
    'SkyShowtime': '#2d1e6b', 'Spotify': '#1db954', 'Apple TV': '#333a4d', 'Twitch': '#9146ff', 'Plex': '#e5a00d', 'Samsung TV Plus': '#1f6feb' };

  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('home.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('home.' + k, JSON.stringify(v)); } catch (e) { /* storage full: data is refetched */ } },
  };
  var getJSON = function (url, body) {
    var opts = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
    return fetch(url, opts).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); });
  };
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  var toastTimer;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.className = 'show';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = ''; }, 4000);
  }

  // ---------- self-measurement, shown in All apps ----------
  var perf = { opened: 0, ready: 0, fps: 0, slow: 0 };
  var pending = 4; // library, apps, two catalogs
  function settled() {
    if (--pending === 0 && !perf.ready) {
      perf.ready = Date.now() - T0;
      store.set('perf', perf);
    }
  }
  // Frame times for 700 ms after each key press: how smooth moving around is.
  var frames = [];
  var sampling = 0;
  function sampleFrames() {
    if (!window.requestAnimationFrame) return;
    var until = Date.now() + 700;
    if (sampling) { sampling = until; return; }
    sampling = until;
    var last = 0;
    (function step(t) {
      if (last) frames.push(t - last);
      last = t;
      if (Date.now() < sampling) return requestAnimationFrame(step);
      sampling = 0;
      if (frames.length > 600) frames = frames.slice(-600);
      var sum = frames.reduce(function (a, b) { return a + b; }, 0);
      perf.fps = Math.round(1000 / (sum / frames.length));
      perf.slow = Math.round(100 * frames.filter(function (f) { return f > 50; }).length / frames.length);
      store.set('perf', perf);
    }(0));
    requestAnimationFrame(function (t) { last = t; });
  }
  function perfLine() {
    var mem = window.performance && performance.memory ? ' · ' + Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : '';
    var p = function (ms) { return ms ? (ms / 1000).toFixed(1) + ' s' : '…'; };
    return 'Home ' + VERSION + ' from ' + (window.HOME_SOURCE || 'local files') + ' · on screen in ' + p(perf.opened) +
      ', everything loaded in ' + p(perf.ready) + (perf.fps ? ' · moving around ~' + perf.fps + ' fps, ' + perf.slow + '% slow frames' : '') + mem;
  }

  // ---------- rows and focus ----------
  var rows = [
    { id: 'continue', title: 'Continue watching', kind: 'wide', items: [] },
    { id: 'new', title: 'New episodes', kind: 'wide', items: [] },
    { id: 'apps', title: 'Apps', kind: 'app', items: [] },
    { id: 'movies', title: 'Popular movies', kind: 'poster', items: [] },
    { id: 'series', title: 'Popular series', kind: 'poster', items: [] },
  ];
  var ROW = { continue: rows[0], new: rows[1], apps: rows[2], movies: rows[3], series: rows[4] };
  var focus = { row: 0, col: [0, 0, 0, 0, 0] };

  function visibleRows() { return rows.filter(function (r) { return r.items.length; }); }

  function cardHTML(kind, item, i) {
    var img = item.image ? '<div class="img" style="background-image:url(\'' + esc(item.image) + '\')"></div>' : '';
    var mono = item.glyph ? '<span class="glyph">' + item.glyph + '</span>' : '<span class="mono">' + esc((item.title || '?').charAt(0)) + '</span>';
    var bar = item.progress ? '<div class="bar"><span style="width:' + Math.round(item.progress * 100) + '%"></span></div>' : '';
    var badge = item.badge ? '<span class="badge">' + esc(item.badge) + '</span>' : '';
    var label = kind === 'poster' ? '' : '<div class="label"><b>' + esc(item.title) + '</b>' + (item.sub ? '<small>' + esc(item.sub) + '</small>' : '') + '</div>';
    var cls = 'card ' + kind + (item.accent ? ' accent' : '') + (item.moving ? ' moving' : '') + (item.pinned ? ' pinned' : '') + (item.image ? '' : ' noimg');
    return '<div class="' + cls + '" data-i="' + i + '"' + (item.color ? ' style="--tile:' + item.color + '"' : '') + '>' +
      img + mono + bar + badge + label + '</div>';
  }

  // Images (local app icons, artwork) may be missing: fall back to the monogram when one fails.
  function checkIcons(root) {
    each(root.querySelectorAll('.card .img'), function (el) {
      var url = el.style.backgroundImage.slice(5, -2);
      var probe = new Image();
      probe.onerror = function () { el.parentNode.classList.add('noimg'); };
      probe.onload = function () { el.parentNode.classList.remove('noimg'); };
      probe.src = url;
    });
  }

  function render() {
    var vr = visibleRows();
    $('#rows').innerHTML = vr.map(function (row) {
      return '<section class="row" data-row="' + row.id + '"><h2>' + esc(row.title) + '</h2><div class="track">' +
        row.items.map(function (it, i) { return cardHTML(row.kind, it, i); }).join('') + '</div></section>';
    }).join('');
    checkIcons($('#rows'));
    applyFocus();
    if (!perf.opened && vr.length) perf.opened = Date.now() - T0;
  }

  function applyFocus() {
    var vr = visibleRows();
    if (!vr.length) return;
    focus.row = Math.min(focus.row, vr.length - 1);
    var sections = document.querySelectorAll('.row');
    each(sections, function (sec, r) {
      var row = vr[r];
      var idx = rows.indexOf(row);
      var col = Math.min(focus.col[idx], row.items.length - 1);
      focus.col[idx] = col;
      sec.classList.toggle('active', r === focus.row);
      sec.classList.toggle('past', r < focus.row);
      var cards = sec.querySelectorAll('.card');
      each(cards, function (c, i) { c.classList.toggle('focus', r === focus.row && i === col); });
      // keep the focused card in view: scroll the track so it sits at the left edge, never past the end
      var track = sec.querySelector('.track');
      var max = Math.max(0, track.scrollWidth - sec.clientWidth);
      var x = Math.min(Math.max(0, cards[col].offsetLeft - cards[0].offsetLeft), max);
      track.style.transform = 'translateX(' + (-x) + 'px)';
    });
    var active = sections[focus.row];
    $('#rows').style.transform = 'translateY(' + (-(active.offsetTop - sections[0].offsetTop)) + 'px)';
    showInfo(current());
  }

  function current() {
    var row = visibleRows()[focus.row];
    return row ? row.items[focus.col[rows.indexOf(row)]] : null;
  }

  var bdFront = true;
  var bdTimer;
  function showInfo(item) {
    if (!item) return;
    $('#info-title').textContent = item.title || '';
    $('#info-meta').textContent = 'meta' in item ? item.meta : item.sub || '';
    $('#info-desc').textContent = item.desc || '';
    clearTimeout(bdTimer);
    if (isIdle()) return; // the idle slideshow owns the backdrop
    // wait until focus settles so fast scrolling does not download every backdrop
    bdTimer = setTimeout(function () { setBackdrop(item.backdrop); }, 350);
  }

  function setBackdrop(url, shown) {
    var a = $('#bd-a'), b = $('#bd-b');
    var next = bdFront ? b : a, prev = bdFront ? a : b;
    if (!url) { a.classList.remove('on'); b.classList.remove('on'); $('#backdrop').classList.remove('has'); return; }
    var img = new Image();
    img.onload = function () {
      next.style.backgroundImage = 'url("' + url + '")';
      next.classList.add('on');
      prev.classList.remove('on');
      $('#backdrop').classList.add('has');
      bdFront = !bdFront;
      if (shown) shown();
    };
    img.src = url;
  }

  // ---------- keys ----------
  // OK is acted on when released, so holding it (650 ms) can mean something else: edit an app tile.
  var KEY = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, ENTER: 13, BACK: 10009, BACKSPACE: 8, ESC: 27 };
  var NAV = [KEY.LEFT, KEY.UP, KEY.RIGHT, KEY.DOWN, KEY.BACK, KEY.BACKSPACE, KEY.ESC];
  var overlay = null; // { key: function (code, long) } while a panel is open
  var held = null; // null, a pending long-press timer, or 'fired'

  function isBack(code) { return code === KEY.BACK || code === KEY.ESC || code === KEY.BACKSPACE; }

  document.addEventListener('keydown', function (e) {
    var code = e.keyCode;
    if (code !== KEY.ENTER && NAV.indexOf(code) < 0) return;
    e.preventDefault();
    if (isIdle()) { if (code !== KEY.ENTER) wake(); else held = 'fired'; return; } // the first press only wakes
    wake();
    sampleFrames();
    if (code !== KEY.ENTER) return press(code, false);
    if (held !== null) return; // auto-repeat while OK is held
    held = setTimeout(function () { held = 'fired'; press(KEY.ENTER, true); }, 650);
  });
  document.addEventListener('keyup', function (e) {
    if (e.keyCode !== KEY.ENTER) return;
    var wasIdle = held === 'fired' && isIdle();
    if (held !== null && held !== 'fired') { clearTimeout(held); press(KEY.ENTER, false); }
    held = null;
    if (wasIdle) wake();
  });

  function press(code, long) {
    if (overlay) return overlay.key(code, long);
    if (moving) return moveKey(code);
    switch (code) {
      case KEY.LEFT: return move(0, -1);
      case KEY.RIGHT: return move(0, 1);
      case KEY.UP: return move(-1, 0);
      case KEY.DOWN: return move(1, 0);
      case KEY.ENTER: {
        var it = current();
        if (!it) return;
        if (long && it.key && it.key !== 'all') return appMenu(it);
        if (it.action) it.action();
      }
    }
  }

  function move(dr, dc) {
    var vr = visibleRows();
    if (!vr.length) return;
    if (dr) focus.row = Math.max(0, Math.min(vr.length - 1, focus.row + dr));
    if (dc) {
      var idx = rows.indexOf(vr[focus.row]);
      focus.col[idx] = Math.max(0, Math.min(vr[focus.row].items.length - 1, focus.col[idx] + dc));
    }
    applyFocus();
  }

  function openOverlay(html, key, cls) {
    overlay = { key: key };
    var o = $('#overlay');
    o.className = cls || '';
    o.innerHTML = html;
    o.hidden = false;
  }
  function closeOverlay() {
    clearInterval(pollTimer);
    overlay = null;
    $('#overlay').hidden = true;
    $('#overlay').innerHTML = '';
  }

  // ---------- idle: the rows sink, the clock takes the sky over a slow slideshow of backdrops ----------
  var idleTimer, slideTimer, lastSlide;
  var IDLE_MS = DEMO && params.has('idle') ? 0 : 180000;
  function isIdle() { return document.body.classList.contains('idle'); }
  function wake() {
    if (isIdle()) {
      document.body.classList.remove('idle');
      clearInterval(slideTimer);
      $('#idle-cap').textContent = '';
      showInfo(current());
    }
    clearTimeout(idleTimer);
    idleTimer = setTimeout(sleep, IDLE_MS);
  }
  function sleep() {
    if (overlay) return wake();
    document.body.classList.add('idle');
    slide();
    slideTimer = setInterval(slide, 15000);
  }
  function slide() {
    var seen = {};
    var pool = [];
    rows.forEach(function (r) {
      r.items.forEach(function (it) {
        if (it.backdrop && !seen[it.backdrop] && it.backdrop !== lastSlide) { seen[it.backdrop] = 1; pool.push(it); }
      });
    });
    if (!pool.length) return;
    var it = pool[Math.floor(Math.random() * pool.length)];
    lastSlide = it.backdrop;
    setBackdrop(it.backdrop, function () { if (isIdle()) $('#idle-cap').textContent = it.title; });
  }

  // ---------- clock and sky ----------
  var weatherNow = null;
  function tick() {
    var now = new Date();
    if (params.get('hour')) now.setHours(+params.get('hour'), 30);
    $('#clock').textContent = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    $('#date').textContent = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    paintSky(now.getHours() + now.getMinutes() / 60);
  }

  // Sky colours by hour: [hour, top colour, horizon colour]. Interpolated between stops.
  var SKY = [
    [0, '#070b1c', '#121a35'], [5, '#0d1430', '#2a2c55'], [6.5, '#33406f', '#e8916a'], [8, '#4f7fc4', '#bcd6ee'],
    [12, '#3c78c8', '#a9d1f2'], [16.5, '#4d74b8', '#e7c79a'], [18.5, '#3b3570', '#f08a5d'], [19.8, '#1d2050', '#b4507a'],
    [21, '#0c1129', '#2b2551'], [24, '#070b1c', '#121a35'],
  ];
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function mix(a, b, t) { var x = hex(a), y = hex(b); return 'rgb(' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t); }).join(',') + ')'; }
  function paintSky(h) {
    var i = 0;
    while (i < SKY.length - 2 && SKY[i + 1][0] <= h) i++;
    var s = SKY[i], e = SKY[i + 1], t = (h - s[0]) / (e[0] - s[0]);
    var sky = $('#sky');
    sky.style.setProperty('--sky-top', mix(s[1], e[1], t));
    sky.style.setProperty('--sky-low', mix(s[2], e[2], t));
    // sun by day, moon by night: an arc across the window
    var day = h >= 6 && h < 20.5;
    var p = day ? (h - 6) / 14.5 : ((h + 24 - 20.5) % 24) / 9.5;
    sky.style.setProperty('--sun-x', (8 + p * 84).toFixed(1) + '%');
    sky.style.setProperty('--sun-y', (56 - Math.sin(p * Math.PI) * 42).toFixed(1) + '%');
    sky.classList.toggle('night', !day);
    var code = weatherNow ? weatherNow.code : 0;
    sky.classList.toggle('overcast', code >= 3 && code < 45);
    sky.classList.toggle('wet', code >= 45);
  }

  // ---------- weather ----------
  var WMO = [[0, 'Clear', 'sun'], [1, 'Mostly clear', 'sun'], [2, 'Partly cloudy', 'partly'], [3, 'Overcast', 'cloud'],
    [45, 'Fog', 'fog'], [51, 'Drizzle', 'rain'], [61, 'Rain', 'rain'], [71, 'Snow', 'snow'], [80, 'Showers', 'rain'],
    [85, 'Snow showers', 'snow'], [95, 'Thunderstorm', 'storm']];
  var ICONS = {
    sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
    partly: '<path d="M8 6.5V5M3.6 8.6l1 .8M12.4 8.6l-1 .8"/><path d="M5.5 12a3 3 0 0 1 5.4-1.9"/><path d="M8 19h9a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.5A2.8 2.8 0 0 0 8 19z"/>',
    cloud: '<path d="M7 18.5h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 2A3 3 0 0 0 7 18.5z"/>',
    fog: '<path d="M4 9h16M6 13h14M4 17h12"/>',
    rain: '<path d="M7 15.5h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 2A3 3 0 0 0 7 15.5z"/><path d="M9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5"/>',
    snow: '<path d="M7 15.5h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 2A3 3 0 0 0 7 15.5z"/><path d="M9 19h.01M13 20h.01M17 19h.01"/>',
    storm: '<path d="M7 15.5h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 2A3 3 0 0 0 7 15.5z"/><path d="M12.5 15l-2 3.5h3l-2 3.5"/>',
  };
  function describe(code, isDay) {
    var w = WMO[0];
    for (var i = 0; i < WMO.length; i++) if (code >= WMO[i][0]) w = WMO[i];
    var icon = w[2] === 'sun' && !isDay ? 'moon' : w[2] === 'partly' && !isDay ? 'cloud' : w[2];
    return { text: w[1], icon: icon };
  }
  function svg(icon) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[icon] + '</svg>'; }
  function showWeather(w) {
    weatherNow = w;
    var d = describe(w.code, w.isDay);
    $('#w-icon').innerHTML = svg(d.icon);
    $('#w-temp').textContent = Math.round(w.temp) + '°';
    $('#w-text').textContent = d.text + (w.city ? ' · ' + w.city : '');
    // the next hours, then tomorrow
    $('#w-fore').innerHTML = (w.hours || []).map(function (h) {
      return '<div class="fc"><small>' + esc(h.label) + '</small>' + svg(describe(h.code, h.isDay).icon) + '<b>' + Math.round(h.temp) + '°</b></div>';
    }).join('') + (w.tomorrow ? '<div class="fc tmrw"><small>Tomorrow</small>' + svg(describe(w.tomorrow.code, 1).icon) +
      '<b>' + Math.round(w.tomorrow.lo) + '°<i>/</i>' + Math.round(w.tomorrow.hi) + '°</b></div>' : '');
    $('#wx').hidden = false;
    tick();
  }
  function loadWeather() {
    if (DEMO) {
      return showWeather({ temp: 6.4, code: params.get('wcode') ? +params.get('wcode') : 2, isDay: 1, city: 'Munich',
        hours: [{ label: '18:00', code: 3, isDay: 1, temp: 5 }, { label: '21:00', code: 61, isDay: 0, temp: 3 }, { label: '00:00', code: 0, isDay: 0, temp: 1 }],
        tomorrow: { lo: 0, hi: 7, code: 2 } });
    }
    var geo = store.get('geo', null);
    var geoP = geo && Date.now() - geo.at < 86400000 ? Promise.resolve(geo)
      : getJSON('https://get.geojs.io/v1/ip/geo.json').then(function (g) {
        var v = { lat: +g.latitude, lon: +g.longitude, city: g.city, at: Date.now() };
        store.set('geo', v);
        return v;
      });
    geoP.then(function (g) {
      return getJSON('https://api.open-meteo.com/v1/forecast?latitude=' + g.lat + '&longitude=' + g.lon +
        '&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code,is_day' +
        '&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=3&timezone=auto')
        .then(function (r) {
          var now = r.current.time.slice(0, 13); // 'YYYY-MM-DDTHH', the TV's local time
          var at = r.hourly.time.findIndex(function (t) { return t.slice(0, 13) === now; });
          var hours = at < 0 ? [] : [3, 6, 9].map(function (n) {
            var i = at + n;
            return { label: r.hourly.time[i].slice(11, 16), code: r.hourly.weather_code[i], isDay: r.hourly.is_day[i], temp: r.hourly.temperature_2m[i] };
          });
          showWeather({ temp: r.current.temperature_2m, code: r.current.weather_code, isDay: r.current.is_day, city: g.city, hours: hours,
            tomorrow: { lo: r.daily.temperature_2m_min[1], hi: r.daily.temperature_2m_max[1], code: r.daily.weather_code[1] } });
        });
    }).catch(function () { /* no weather is fine; the clock still works */ });
  }

  // ---------- TizenBrew modules and Samsung apps ----------
  var IS_APP = (function () {
    try { return /^TvHomeSky1\./.test(tizen.application.getCurrentApplication().appInfo.id); } catch (e) { return false; }
  }());
  var TIZENBREW_ID = 'xvvl3S1bvH.TizenBrewStandalone';
  // Used when TizenBrew's service is not running to list its modules.
  var KNOWN_MODULES = [{ appName: 'Stremio Kai', fullName: 'gh/ITzAkai/kai' }, { appName: 'TizenTube', fullName: 'npm/@foxreis/tizentube' }];
  var MODULE_COLORS = ['#7b5cff', '#ff3b3b', '#1db954', '#f5a623', '#00a8e1'];
  var modules = [];
  var ws;
  var native = null; // installed Samsung apps once read
  var allApps = []; // every launchable app, in All apps order
  var byKey = {};

  function connectTizenBrew() {
    if (DEMO) {
      modules = KNOWN_MODULES;
      return buildApps();
    }
    var done = false;
    var fallback = function () {
      if (done) return;
      done = true;
      if (IS_APP) modules = KNOWN_MODULES;
      buildApps();
    };
    setTimeout(fallback, 2500);
    try { ws = new WebSocket('ws://localhost:8081'); } catch (e) { return fallback(); }
    ws.onopen = function () { ws.send(JSON.stringify({ type: 4 })); };
    ws.onmessage = function (ev) {
      var msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (msg.type !== 4) return;
      if (msg.payload === null) { setTimeout(function () { ws.send(JSON.stringify({ type: 4 })); }, 500); return; }
      done = true;
      modules = (msg.payload || []).filter(function (m) { return m.fullName.indexOf('tv-home') < 0; });
      buildApps();
    };
    ws.onerror = fallback;
  }

  function launchModule(m) {
    if (DEMO) return toast('Opening ' + m.appName);
    if (IS_APP) return openInTizenBrew(m);
    // Same steps as TizenBrew's own module list (tizenbrew-ui Modules.jsx).
    (m.keys || []).forEach(function (k) { try { tizen.tvinputdevice.registerKey(k); } catch (e) { /* key not on remote */ } });
    if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 5, payload: m }));
    if (!m.evaluateScriptOnDocumentStart && m.appPath) location.href = m.appPath;
  }

  // TizenBrew opens a module named in its app-control data (tizenbrew-ui WebSocketClient.js onOpen).
  function openInTizenBrew(m) {
    var data = [];
    if (m) {
      var cut = m.fullName.indexOf('/');
      data = [new tizen.ApplicationControlData('module', [JSON.stringify({ moduleType: m.fullName.slice(0, cut), moduleName: m.fullName.slice(cut + 1), args: '' })])];
    }
    try {
      tizen.application.launchAppControl(new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/view', null, null, null, data),
        TIZENBREW_ID, function () {}, function () { toast('TizenBrew could not be opened.'); });
    } catch (e) { toast('TizenBrew could not be opened.'); }
  }

  function stremioModule() {
    return modules.filter(function (m) { return /kai|stremio/i.test(m.appName + m.fullName); })[0];
  }
  function openStremio() {
    var m = stremioModule();
    if (m) launchModule(m);
    else toast('Add Stremio Kai in TizenBrew to play from here.');
  }

  function launchApp(id, name) {
    if (DEMO) return toast('Opening ' + name);
    try {
      tizen.application.launch(id, null, function () { toast(name + ' could not be opened.'); });
    } catch (e) {
      toast(name + ' could not be opened.');
    }
  }

  function readNative(done) {
    if (native) return done();
    if (DEMO) {
      native = [['Netflix', '#e50914'], ['YouTube', '#ff0033'], ['Prime Video', '#00a8e1'], ['Disney+', '#113ccf'], ['Spotify', '#1db954'],
        ['Internet', '#5b6b8c'], ['Gallery', '#8a5cf5'], ['Apple TV', '#333a4d'], ['Twitch', '#9146ff'], ['SmartThings', '#2f80ed'],
        ['Samsung TV Plus', '#1f6feb'], ['e-Manual', '#4a5677'], ['Universal Guide', '#6b5bd6'], ['Media Player', '#3a7a6a']]
        .map(function (a) { return { id: a[0], name: a[0], color: a[1] }; });
      return done();
    }
    if (!window.tizen || !tizen.application) { native = []; return done(); }
    tizen.application.getAppsInfo(function (list) {
      var own = tizen.application.getCurrentApplication().appInfo.id;
      native = list.filter(function (a) { return a.show !== false && a.id !== own && a.id !== TIZENBREW_ID && a.name; })
        .map(function (a) { return { id: a.id, name: a.name, icon: a.iconPath, color: BRAND[a.name] }; });
      done();
    }, function () { native = []; done(); });
  }

  function buildApps() {
    readNative(function () {
      var favs = native.slice().sort(function (a, b) {
        var fa = FAVOURITE_APPS.indexOf(a.name), fb = FAVOURITE_APPS.indexOf(b.name);
        return (fa < 0 ? 99 : fa) - (fb < 0 ? 99 : fb) || a.name.localeCompare(b.name);
      });
      allApps = modules.map(function (m, i) {
        return { key: 'm:' + m.fullName, title: m.appName, sub: 'TizenBrew', color: MODULE_COLORS[i % MODULE_COLORS.length], action: function () { launchModule(m); } };
      });
      if (IS_APP || DEMO) {
        allApps.push({ key: 'tb', title: 'TizenBrew', sub: 'App', color: '#3a4366', action: function () { if (DEMO) toast('Opening TizenBrew'); else openInTizenBrew(null); } });
      }
      favs.forEach(function (a) {
        allApps.push({ key: 'a:' + a.id, title: a.name, sub: 'App', image: a.icon, color: a.color, action: function () { launchApp(a.id, a.name); } });
      });
      byKey = {};
      allApps.forEach(function (it) { it.meta = 'Hold OK to move or remove'; byKey[it.key] = it; });
      refreshApps();
      if (!buildApps.counted) { buildApps.counted = true; settled(); }
    });
  }

  // The Apps row: what you pinned (hold OK on a tile to move or remove it; add more from All apps).
  var moving = null; // key of the tile being moved
  function pinned() {
    var saved = store.get('pinned', null);
    var keys = saved || allApps.slice(0, DEFAULT_PINNED).map(function (it) { return it.key; });
    return keys.filter(function (k) { return byKey[k]; });
  }
  function savePinned(keys) { store.set('pinned', keys); }
  function refreshApps() {
    var keys = pinned();
    ROW.apps.items = keys.map(function (k) {
      var it = byKey[k];
      it.moving = moving === k;
      return it;
    }).concat([{ key: 'all', title: 'All apps', sub: allApps.length + ' apps', meta: 'Every app on the TV, and pin the ones you use',
      color: '#262d44', glyph: '<svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>', action: showAllApps }]);
    render();
  }

  function appMenu(it) {
    var keys = pinned();
    var isPinned = keys.indexOf(it.key) >= 0;
    var options = isPinned ? [['Move', function () { startMove(it.key); }], ['Remove from Apps', function () { unpin(it.key); }], ['Cancel', null]]
      : [['Add to Apps', function () { pin(it.key); }], ['Cancel', null]];
    var sel = 0;
    var draw = function () {
      openOverlay('<div class="panel menu"><h2>' + esc(it.title) + '</h2><ul>' + options.map(function (o, i) {
        return '<li' + (i === sel ? ' class="on"' : '') + '>' + esc(o[0]) + '</li>';
      }).join('') + '</ul></div>', function (code) {
        if (code === KEY.UP) { sel = Math.max(0, sel - 1); draw(); } else if (code === KEY.DOWN) { sel = Math.min(options.length - 1, sel + 1); draw(); } else if (code === KEY.ENTER) {
          closeOverlay();
          if (options[sel][1]) options[sel][1]();
        } else if (isBack(code)) closeOverlay();
      });
    };
    draw();
  }
  function pin(key) {
    var keys = pinned();
    if (keys.indexOf(key) < 0) keys.push(key);
    savePinned(keys);
    refreshApps();
    toast(byKey[key].title + ' added to Apps.');
  }
  function unpin(key) {
    savePinned(pinned().filter(function (k) { return k !== key; }));
    refreshApps();
    toast(byKey[key].title + ' removed from Apps. Find it again in All apps.');
  }
  function startMove(key) {
    moving = key;
    refreshApps();
    toast('Use left and right to move it. OK when done.');
  }
  function moveKey(code) {
    var keys = pinned();
    var i = keys.indexOf(moving);
    var appsIdx = rows.indexOf(ROW.apps);
    if (code === KEY.LEFT || code === KEY.RIGHT) {
      var j = i + (code === KEY.LEFT ? -1 : 1);
      if (j < 0 || j >= keys.length) return;
      keys[i] = keys[j];
      keys[j] = moving;
      savePinned(keys);
      focus.col[appsIdx] = j;
      refreshApps();
    } else if (code === KEY.ENTER || isBack(code)) {
      moving = null;
      refreshApps();
    }
  }

  // All apps: a grid of every app. OK opens it, holding OK adds it to or removes it from the Apps row.
  var GRID_COLS = 6;
  function showAllApps() {
    var sel = 0;
    var keys = pinned();
    openOverlay('<div class="allapps"><h2>All apps</h2><p class="hint">OK opens · hold OK to add to or remove from your Apps row</p>' +
      '<div class="gridwin"><div class="grid">' + allApps.map(function (it, i) {
        return cardHTML('app', { title: it.title, image: it.image, color: it.color, pinned: keys.indexOf(it.key) >= 0 }, i);
      }).join('') + '</div></div><p class="diag">' + esc(perfLine()) + '</p></div>', function (code, long) {
      if (isBack(code)) return closeOverlay();
      if (code === KEY.ENTER) {
        var it = allApps[sel];
        if (!it) return;
        if (!long) { closeOverlay(); return it.action(); }
        if (pinned().indexOf(it.key) >= 0) unpin(it.key); else pin(it.key);
        tiles[sel].classList.toggle('pinned', pinned().indexOf(it.key) >= 0);
        return;
      }
      var d = { 37: -1, 39: 1, 38: -GRID_COLS, 40: GRID_COLS }[code] || 0;
      var n = sel + d;
      if (!d || n < 0 || n >= allApps.length || (Math.abs(d) === 1 && Math.floor(n / GRID_COLS) !== Math.floor(sel / GRID_COLS))) return;
      sel = n;
      show();
    }, 'solid');
    var tiles = $('#overlay').querySelectorAll('.card');
    var grid = $('#overlay .grid');
    checkIcons($('#overlay'));
    function show() {
      each(tiles, function (t, i) { t.classList.toggle('focus', i === sel); });
      // keep the focused row in view: two rows above it stay visible
      grid.style.transform = 'translateY(' + (-Math.max(0, Math.floor(sel / GRID_COLS) - 2) * 176) + 'px)';
    }
    show();
  }

  // ---------- Stremio account ----------
  var auth = store.get('auth', null);

  function libraryItem(it) {
    var st = it.state || {};
    var parts = (st.video_id || '').split(':');
    var season = st.season || +parts[1], episode = st.episode || +parts[2];
    var left = st.duration ? Math.max(1, Math.round((st.duration - st.timeOffset) / 60000)) : 0;
    var sub = it.type === 'series' && season ? 'S' + season + ' · E' + episode : left ? left + ' min left' : '';
    return {
      title: it.name, sub: sub, meta: sub, image: IMG('background', it._id), backdrop: IMG('background', it._id),
      progress: st.duration ? Math.min(1, st.timeOffset / st.duration) : 0, action: openStremio,
    };
  }

  var DEMO_LIBRARY = [
    { _id: 'tt0903747', name: 'Breaking Bad', type: 'series', state: { video_id: 'tt0903747:3:7', timeOffset: 1250000, duration: 2820000, lastWatched: '2026-12-01' } },
    { _id: 'tt1375666', name: 'Inception', type: 'movie', state: { timeOffset: 5400000, duration: 8880000 } },
    { _id: 'tt2861424', name: 'Rick and Morty', type: 'series', state: { video_id: 'tt2861424:5:2', timeOffset: 400000, duration: 1320000, lastWatched: '2026-11-20' } },
    { _id: 'tt0816692', name: 'Interstellar', type: 'movie', state: { timeOffset: 2100000, duration: 10140000 } },
    { _id: 'tt0944947', name: 'Game of Thrones', type: 'series', state: { video_id: 'tt0944947:2:4', timeOffset: 900000, duration: 3300000 } },
  ];

  var libraryCounted = false;
  function loadLibrary() {
    var count = function () { if (!libraryCounted) { libraryCounted = true; settled(); } };
    if (DEMO) {
      ROW.continue.items = DEMO_LIBRARY.map(libraryItem);
      ROW.new.items = [
        { title: 'The Bear', sub: 'S4 · E1 · 2 days ago', meta: 'S4 · E1 · Out 2 days ago', desc: 'A new season begins.', badge: 'New', image: IMG('background', 'tt14452776'), backdrop: IMG('background', 'tt14452776'), action: openStremio },
        { title: 'Severance', sub: '3 new episodes · yesterday', meta: 'S2 · E7 is next', badge: 'New', image: IMG('background', 'tt11280740'), backdrop: IMG('background', 'tt11280740'), action: openStremio },
      ];
      count();
      return render();
    }
    if (!auth) {
      ROW.continue.items = [{ title: 'Connect Stremio', sub: 'Show what you are watching here', accent: true, action: showLogin }];
      count();
      return render();
    }
    getJSON(API + 'datastoreGet', { authKey: auth.authKey, collection: 'libraryItem', ids: [], all: true }).then(function (res) {
      if (res.error) {
        if (res.error.code === 1) { auth = null; store.set('auth', null); return loadLibrary(); }
        throw new Error(res.error.message);
      }
      var lib = res.result || [];
      var items = lib.filter(function (it) {
        var st = it.state || {};
        return it.type !== 'other' && (!it.removed || it.temp) && (st.timeOffset > 0 || (it.type === 'series' && st.video_id));
      });
      items.sort(function (a, b) { return new Date(b.state.lastWatched || b._mtime) - new Date(a.state.lastWatched || a._mtime); });
      ROW.continue.items = items.slice(0, 15).map(libraryItem);
      if (!ROW.continue.items.length) ROW.continue.items = [{ title: 'Nothing in progress', sub: 'Start something in Stremio', action: openStremio }];
      render();
      count();
      loadNewEpisodes(lib);
    }).catch(function () { count(); toast('Could not load your Stremio library.'); });
  }

  // ---------- new episodes of series in the library ----------
  var metaCache = {};
  function seriesMeta(id) {
    var c = metaCache[id];
    if (c && Date.now() - c.at < 6 * 3600000) return Promise.resolve(c.meta);
    return getJSON(CINEMETA + '/meta/series/' + id + '.json').then(function (r) {
      metaCache[id] = { at: Date.now(), meta: r.meta };
      return r.meta;
    });
  }
  function ago(t) {
    var days = Math.floor((Date.now() - t) / 86400000);
    return days <= 0 ? 'today' : days === 1 ? 'yesterday' : days + ' days ago';
  }
  // Episodes that came out after you last watched the series and come after the one you watched.
  function newFor(it, meta) {
    var st = it.state || {};
    var parts = (st.video_id || '').split(':');
    var ls = +parts[1] || 0, le = +parts[2] || 0;
    var since = Date.parse(st.lastWatched);
    var now = Date.now();
    var eps = ((meta && meta.videos) || []).filter(function (v) {
      var t = Date.parse(v.released);
      return v.season > 0 && t <= now && t > since && (v.season > ls || (v.season === ls && v.episode > le));
    });
    if (!eps.length) return null;
    eps.sort(function (a, b) { return a.season - b.season || a.episode - b.episode; });
    var first = eps[0];
    var latest = Math.max.apply(null, eps.map(function (v) { return Date.parse(v.released); }));
    var code = 'S' + first.season + ' · E' + first.episode;
    return {
      title: it.name, released: latest, badge: 'New', action: openStremio,
      sub: eps.length === 1 ? code + ' · ' + ago(latest) : eps.length + ' new episodes · ' + ago(latest),
      meta: code + (first.name || first.title ? ' · ' + (first.name || first.title) : '') + (eps.length > 1 ? ' · then ' + (eps.length - 1) + ' more' : ''),
      desc: first.overview || first.description || '',
      image: first.thumbnail || IMG('background', it._id), backdrop: IMG('background', it._id),
    };
  }
  function loadNewEpisodes(lib) {
    var series = lib.filter(function (it) { return it.type === 'series' && !it.removed && it.state && it.state.lastWatched; });
    series.sort(function (a, b) { return Date.parse(b.state.lastWatched) - Date.parse(a.state.lastWatched); });
    Promise.all(series.slice(0, 12).map(function (it) {
      return seriesMeta(it._id).then(function (meta) { return newFor(it, meta); }).catch(function () { return null; });
    })).then(function (list) {
      ROW.new.items = list.filter(Boolean).sort(function (a, b) { return b.released - a.released; });
      render();
    });
  }

  var pollTimer;
  function showLogin() {
    var o = function (body) { openOverlay('<div class="panel"><h2>Connect Stremio</h2>' + body + '</div>', function (code) { if (isBack(code)) closeOverlay(); }); };
    o('<p>Getting a code…</p>');
    getJSON(LINK + 'create?type=Create').then(function (res) {
      var code = res && res.result && res.result.code;
      if (!code) throw new Error('no code');
      o('<p>On your phone, open <b>link.stremio.com</b>, log in and enter this code:</p><div class="code">' + esc(code) + '</div><p class="soft">Press Back to cancel.</p>');
      var tries = 0;
      clearInterval(pollTimer);
      pollTimer = setInterval(function () {
        if (++tries > 200) { closeOverlay(); return; }
        getJSON(LINK + 'read?type=Read&code=' + encodeURIComponent(code)).then(function (r) {
          if (r && r.result && r.result.authKey) {
            auth = { authKey: r.result.authKey };
            store.set('auth', auth);
            closeOverlay();
            toast('Stremio connected.');
            loadLibrary();
          }
        }).catch(function () { /* not confirmed yet */ });
      }, 3000);
    }).catch(function () {
      o('<p>Could not reach Stremio. Check the internet connection and try again.</p>');
    });
  }

  // ---------- popular titles ----------
  function loadCatalog(type, row) {
    getJSON(CINEMETA + '/catalog/' + type + '/top.json').then(function (res) {
      row.items = (res.metas || []).slice(0, 20).map(function (m) {
        var meta = [m.releaseInfo, m.imdbRating ? '★ ' + m.imdbRating : '', (m.genres || m.genre || []).slice(0, 2).join(', ')].filter(Boolean).join('  ·  ');
        return { title: m.name, meta: meta, desc: m.description, image: m.poster, backdrop: m.background || IMG('background', m.id), action: openStremio };
      });
      render();
      settled();
    }).catch(function () { settled(); /* row stays hidden when offline */ });
  }

  // ---------- start ----------
  tick();
  setInterval(tick, 10000);
  loadWeather();
  setInterval(loadWeather, 1800000);
  connectTizenBrew();
  loadLibrary();
  // Coming back to Home: refresh what is in progress.
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && !DEMO) loadLibrary();
  });
  loadCatalog('movie', ROW.movies);
  loadCatalog('series', ROW.series);
  wake();
  // screenshot harness: ?demo&row=N focuses a row once the async rows exist; &all opens All apps
  if (DEMO && params.get('row')) setTimeout(function () { focus.row = +params.get('row'); applyFocus(); }, 2500);
  if (DEMO && params.has('all')) setTimeout(showAllApps, 2500);
  if (DEMO && params.has('menu')) setTimeout(function () { focus.row = 2; applyFocus(); appMenu(current()); }, 2500);
}());
