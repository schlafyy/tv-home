/* TV home screen, a TizenBrew "app" module. Runs on Tizen 5.0 (Chromium 63): ES2017 only,
   so no optional chaining, no ?? and no catch without a binding. */
(function () {
  'use strict';

  var params = new URLSearchParams(location.search);
  var DEMO = params.has('demo');
  var API = 'https://api.strem.io/api/';
  var LINK = 'https://link.stremio.com/api/v2/';
  var CINEMETA = 'https://v3-cinemeta.strem.io';
  var IMG = function (kind, id) { return 'https://images.metahub.space/' + kind + '/medium/' + id + '/img'; };
  // Installed Samsung apps with these names come first; the rest follow alphabetically.
  var FAVOURITE_APPS = ['Netflix', 'YouTube', 'Prime Video', 'Disney+', 'HBO Max', 'Max', 'SkyShowtime', 'Spotify', 'Apple TV'];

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

  var toastTimer;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.className = 'show';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = ''; }, 4000);
  }

  // ---------- rows and focus ----------
  var rows = [
    { id: 'continue', title: 'Continue watching', kind: 'wide', items: [] },
    { id: 'apps', title: 'Apps', kind: 'app', items: [] },
    { id: 'movies', title: 'Popular movies', kind: 'poster', items: [] },
    { id: 'series', title: 'Popular series', kind: 'poster', items: [] },
  ];
  var focus = { row: 0, col: [0, 0, 0, 0] };

  function visibleRows() { return rows.filter(function (r) { return r.items.length; }); }

  function cardHTML(row, item, i) {
    var img = item.image ? '<div class="img" style="background-image:url(\'' + esc(item.image) + '\')"></div>' : '';
    var mono = '<span class="mono">' + esc((item.title || '?').charAt(0)) + '</span>';
    var bar = item.progress ? '<div class="bar"><span style="width:' + Math.round(item.progress * 100) + '%"></span></div>' : '';
    var label = row.kind === 'poster' ? '' : '<div class="label"><b>' + esc(item.title) + '</b>' + (item.sub ? '<small>' + esc(item.sub) + '</small>' : '') + '</div>';
    return '<div class="card ' + row.kind + (item.accent ? ' accent' : '') + '" data-i="' + i + '"' +
      (item.color ? ' style="--tile:' + item.color + '"' : '') + '>' + img + mono + bar + label + '</div>';
  }

  function render() {
    var vr = visibleRows();
    $('#rows').innerHTML = vr.map(function (row) {
      return '<section class="row" data-row="' + row.id + '"><h2>' + esc(row.title) + '</h2><div class="track">' +
        row.items.map(function (it, i) { return cardHTML(row, it, i); }).join('') + '</div></section>';
    }).join('');
    // icons that fail to load (file:// app icons, missing art) fall back to the monogram
    Array.prototype.forEach.call(document.querySelectorAll('.card .img'), function (el) {
      var url = el.style.backgroundImage.slice(5, -2);
      var probe = new Image();
      probe.onerror = function () { el.parentNode.classList.add('noimg'); };
      probe.src = url;
    });
    applyFocus();
  }

  function applyFocus() {
    var vr = visibleRows();
    if (!vr.length) return;
    focus.row = Math.min(focus.row, vr.length - 1);
    var sections = document.querySelectorAll('.row');
    Array.prototype.forEach.call(sections, function (sec, r) {
      var row = vr[r];
      var idx = rows.indexOf(row);
      var col = Math.min(focus.col[idx], row.items.length - 1);
      focus.col[idx] = col;
      sec.classList.toggle('active', r === focus.row);
      sec.classList.toggle('past', r < focus.row);
      var cards = sec.querySelectorAll('.card');
      Array.prototype.forEach.call(cards, function (c, i) { c.classList.toggle('focus', r === focus.row && i === col); });
      // keep the focused card in view: scroll the track so it sits at the left edge, never past the end
      var track = sec.querySelector('.track');
      var target = cards[col];
      var max = Math.max(0, track.scrollWidth - sec.clientWidth);
      var x = Math.min(Math.max(0, target.offsetLeft - cards[0].offsetLeft), max);
      track.style.transform = 'translateX(' + (-x) + 'px)';
    });
    var rowsEl = $('#rows');
    var active = sections[focus.row];
    rowsEl.style.transform = 'translateY(' + (-(active.offsetTop - sections[0].offsetTop)) + 'px)';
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
    // wait until focus settles so fast scrolling does not download every backdrop
    bdTimer = setTimeout(function () { setBackdrop(item.backdrop); }, 350);
  }

  function setBackdrop(url) {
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
    };
    img.src = url;
  }

  // ---------- keys ----------
  var KEY = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, ENTER: 13, BACK: 10009, BACKSPACE: 8, ESC: 27 };
  var overlayOpen = false;
  var idleTimer;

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

  document.addEventListener('keydown', function (e) {
    wake();
    if (overlayOpen) {
      if (e.keyCode === KEY.BACK || e.keyCode === KEY.ESC || e.keyCode === KEY.BACKSPACE) { closeOverlay(); e.preventDefault(); }
      return;
    }
    switch (e.keyCode) {
      case KEY.LEFT: move(0, -1); break;
      case KEY.RIGHT: move(0, 1); break;
      case KEY.UP: move(-1, 0); break;
      case KEY.DOWN: move(1, 0); break;
      case KEY.ENTER: { var it = current(); if (it && it.action) it.action(); break; }
      default: return;
    }
    e.preventDefault();
  });

  // Idle: after 3 minutes the rows fade and the clock takes the screen.
  function wake() {
    document.body.classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () { document.body.classList.add('idle'); }, DEMO && params.has('idle') ? 0 : 180000);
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
    var icon = w[2] === 'sun' && !isDay ? 'moon' : w[2];
    return { text: w[1], icon: icon };
  }
  function showWeather(w) {
    weatherNow = w;
    var d = describe(w.code, w.isDay);
    $('#w-icon').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[d.icon] + '</svg>';
    $('#w-temp').textContent = Math.round(w.temp) + '°';
    $('#w-text').textContent = d.text + (w.city ? ' · ' + w.city : '') + (w.hi != null ? ' · ' + Math.round(w.lo) + '° / ' + Math.round(w.hi) + '°' : '');
    $('#weather').hidden = false;
    tick();
  }
  function loadWeather() {
    if (DEMO) return showWeather({ temp: 6.4, code: params.get('wcode') ? +params.get('wcode') : 2, isDay: 1, city: 'Munich', lo: 2, hi: 8 });
    var geo = store.get('geo', null);
    var geoP = geo && Date.now() - geo.at < 86400000 ? Promise.resolve(geo)
      : getJSON('https://get.geojs.io/v1/ip/geo.json').then(function (g) {
        var v = { lat: +g.latitude, lon: +g.longitude, city: g.city, at: Date.now() };
        store.set('geo', v);
        return v;
      });
    geoP.then(function (g) {
      return getJSON('https://api.open-meteo.com/v1/forecast?latitude=' + g.lat + '&longitude=' + g.lon +
        '&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto')
        .then(function (r) {
          showWeather({ temp: r.current.temperature_2m, code: r.current.weather_code, isDay: r.current.is_day, city: g.city,
            lo: r.daily.temperature_2m_min[0], hi: r.daily.temperature_2m_max[0] });
        });
    }).catch(function () { /* no weather is fine; the clock still works */ });
  }

  // ---------- TizenBrew modules and Samsung apps ----------
  // Two ways to run: as a TizenBrew module (inside TizenBrew), or as the installed Home app
  // (tizen/config.xml) whose watcher service brings it back after the Home button.
  var IS_APP = (function () {
    try { return /^TvHomeSky1\./.test(tizen.application.getCurrentApplication().appInfo.id); } catch (e) { return false; }
  }());
  var TIZENBREW_ID = 'xvvl3S1bvH.TizenBrewStandalone';
  var WATCHER = 'http://127.0.0.1:47791';
  // Used when TizenBrew's service is not running to list its modules.
  var KNOWN_MODULES = [{ appName: 'Stremio Kai', fullName: 'gh/ITzAkai/kai' }, { appName: 'TizenTube', fullName: 'npm/@foxreis/tizentube' }];
  var modules = [];
  var ws;
  var appsBuilt = false;

  function watcher(path) {
    if (!IS_APP) return Promise.resolve(null);
    return fetch(WATCHER + path).then(function (r) { return r.json(); }).catch(function () { return null; });
  }
  function startWatcher() {
    if (!IS_APP) return;
    watcher('/ping').then(function (ok) {
      if (ok) return;
      try {
        tizen.application.launchAppControl(new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/service'),
          'TvHomeSky1.Watcher', function () {}, function (e) { toast('Home button helper did not start: ' + e.message); });
      } catch (e) { toast('Home button helper did not start.'); }
    });
  }

  function connectTizenBrew() {
    if (DEMO) {
      modules = KNOWN_MODULES;
      return buildApps();
    }
    var fallback = function () {
      if (appsBuilt) return;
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
    watcher('/watch?id=' + encodeURIComponent(TIZENBREW_ID)).then(function () {
      try {
        tizen.application.launchAppControl(new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/view', null, null, null, data),
          TIZENBREW_ID, function () {}, function () { toast('TizenBrew could not be opened.'); });
      } catch (e) { toast('TizenBrew could not be opened.'); }
    });
  }

  function samsungHome() {
    watcher('/leave').then(function () {
      try { tizen.application.getCurrentApplication().hide(); } catch (e) { toast('Press Home on the remote.'); }
    });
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
    watcher('/watch?id=' + encodeURIComponent(id)).then(function () {
      try {
        tizen.application.launch(id, null, function () { toast(name + ' could not be opened.'); });
      } catch (e) {
        toast(name + ' could not be opened.');
      }
    });
  }

  var MODULE_COLORS = ['#7b5cff', '#ff3b3b', '#1db954', '#f5a623', '#00a8e1'];
  function buildApps() {
    var items = modules.map(function (m, i) {
      return { title: m.appName, sub: 'TizenBrew', meta: '', color: MODULE_COLORS[i % MODULE_COLORS.length], action: function () { launchModule(m); } };
    });
    var extra = IS_APP || DEMO ? [
      { title: 'TizenBrew', sub: 'App', meta: '', color: '#3a4366', action: function () { if (DEMO) toast('Opening TizenBrew'); else openInTizenBrew(null); } },
      { title: 'Samsung Home', sub: 'App', meta: 'Home button brings this screen back', color: '#2b3350', action: function () { if (DEMO) toast('Opening Samsung Home'); else samsungHome(); } },
    ] : [];
    var finish = function (native) {
      appsBuilt = true;
      rows[1].items = items.concat(native, extra);
      render();
    };
    if (DEMO) {
      return finish([['Netflix', '#e50914'], ['Prime Video', '#00a8e1'], ['Spotify', '#1db954'], ['Disney+', '#113ccf'], ['Internet', '#5b6b8c'], ['Gallery', '#8a5cf5']]
        .map(function (a) { return { title: a[0], sub: 'App', meta: '', color: a[1], action: function () { launchApp('', a[0]); } }; }));
    }
    if (!window.tizen || !tizen.application) return finish([]);
    tizen.application.getAppsInfo(function (list) {
      var own = tizen.application.getCurrentApplication().appInfo.id;
      // the watcher checks every installed app to tell Samsung's home apart from another app
      watcher('/apps?ids=' + list.map(function (a) { return encodeURIComponent(a.id); }).join(','));
      var apps = list.filter(function (a) { return a.show !== false && a.id !== own && a.id !== TIZENBREW_ID && a.name; });
      apps.sort(function (a, b) {
        var fa = FAVOURITE_APPS.indexOf(a.name), fb = FAVOURITE_APPS.indexOf(b.name);
        return (fa < 0 ? 99 : fa) - (fb < 0 ? 99 : fb) || a.name.localeCompare(b.name);
      });
      finish(apps.slice(0, 24).map(function (a) {
        return { title: a.name, sub: 'App', meta: '', image: a.iconPath, action: function () { launchApp(a.id, a.name); } };
      }));
    }, function () { finish([]); });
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

  function loadLibrary() {
    if (DEMO) {
      rows[0].items = [
        { _id: 'tt0903747', name: 'Breaking Bad', type: 'series', state: { video_id: 'tt0903747:3:7', timeOffset: 1250000, duration: 2820000 } },
        { _id: 'tt1375666', name: 'Inception', type: 'movie', state: { timeOffset: 5400000, duration: 8880000 } },
        { _id: 'tt2861424', name: 'Rick and Morty', type: 'series', state: { video_id: 'tt2861424:5:2', timeOffset: 400000, duration: 1320000 } },
        { _id: 'tt0816692', name: 'Interstellar', type: 'movie', state: { timeOffset: 2100000, duration: 10140000 } },
        { _id: 'tt0944947', name: 'Game of Thrones', type: 'series', state: { video_id: 'tt0944947:2:4', timeOffset: 900000, duration: 3300000 } },
      ].map(libraryItem);
      return render();
    }
    if (!auth) {
      rows[0].items = [{ title: 'Connect Stremio', sub: 'Show what you are watching here', accent: true, action: showLogin }];
      return render();
    }
    getJSON(API + 'datastoreGet', { authKey: auth.authKey, collection: 'libraryItem', ids: [], all: true }).then(function (res) {
      if (res.error) {
        if (res.error.code === 1) { auth = null; store.set('auth', null); return loadLibrary(); }
        throw new Error(res.error.message);
      }
      var items = (res.result || []).filter(function (it) {
        var st = it.state || {};
        return it.type !== 'other' && (!it.removed || it.temp) && (st.timeOffset > 0 || (it.type === 'series' && st.video_id));
      });
      items.sort(function (a, b) { return new Date(b.state.lastWatched || b._mtime) - new Date(a.state.lastWatched || a._mtime); });
      rows[0].items = items.slice(0, 15).map(libraryItem);
      if (!rows[0].items.length) rows[0].items = [{ title: 'Nothing in progress', sub: 'Start something in Stremio', action: openStremio }];
      render();
    }).catch(function () { toast('Could not load your Stremio library.'); });
  }

  var pollTimer;
  function showLogin() {
    overlayOpen = true;
    var o = $('#overlay');
    o.hidden = false;
    o.innerHTML = '<div class="panel"><h2>Connect Stremio</h2><p>Getting a code…</p></div>';
    getJSON(LINK + 'create?type=Create').then(function (res) {
      var code = res && res.result && res.result.code;
      if (!code) throw new Error('no code');
      o.innerHTML = '<div class="panel"><h2>Connect Stremio</h2><p>On your phone, open <b>link.stremio.com</b>, log in and enter this code:</p>' +
        '<div class="code">' + esc(code) + '</div><p class="soft">Press Back to cancel.</p></div>';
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
      o.innerHTML = '<div class="panel"><h2>Connect Stremio</h2><p>Could not reach Stremio. Check the internet connection and try again.</p></div>';
    });
  }
  function closeOverlay() {
    clearInterval(pollTimer);
    overlayOpen = false;
    $('#overlay').hidden = true;
  }

  // ---------- popular titles ----------
  function loadCatalog(type, row) {
    getJSON(CINEMETA + '/catalog/' + type + '/top.json').then(function (res) {
      row.items = (res.metas || []).slice(0, 20).map(function (m) {
        var meta = [m.releaseInfo, m.imdbRating ? '★ ' + m.imdbRating : '', (m.genres || m.genre || []).slice(0, 2).join(', ')].filter(Boolean).join('  ·  ');
        return { title: m.name, meta: meta, desc: m.description, image: m.poster, backdrop: m.background || IMG('background', m.id), action: openStremio };
      });
      render();
    }).catch(function () { /* row stays hidden when offline */ });
  }

  // ---------- start ----------
  tick();
  setInterval(tick, 10000);
  loadWeather();
  setInterval(loadWeather, 1800000);
  startWatcher();
  connectTizenBrew();
  loadLibrary();
  // Back on the home screen comes back here: tell the watcher, and refresh what is in progress.
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    watcher('/home');
    if (!DEMO) loadLibrary();
  });
  loadCatalog('movie', rows[2]);
  loadCatalog('series', rows[3]);
  wake();
  // screenshot harness: ?demo&row=N focuses a row once the async rows exist
  if (DEMO && params.get('row')) setTimeout(function () { focus.row = +params.get('row'); applyFocus(); }, 2500);
}());
