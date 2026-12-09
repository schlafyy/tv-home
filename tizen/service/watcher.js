'use strict';
/* Home watcher: a background service that brings the Home app back when Samsung's home screen
   takes over (Home button, an app closing, TV start). Written in ES5 because 2019 TVs run services
   on Node 4. Approach adapted from AeroTizen's watcher (MIT, github.com/helalaou/AeroTizen):
   poll the TV's local app-status API and relaunch Home when it is hidden and no other app shows. */

var http = require('http');

var SELF = 'TvHomeSky1.Home';
var PORT = 47791; // control from the Home app (loopback) and read-only /status from the LAN
var POLL_MS = 400;
var HIDDEN_GRACE_MS = 300; // Samsung Home appears almost at once after Home is pressed
var WATCHED_HIDDEN_GRACE_MS = 1500; // an app can briefly report invisible while switching
var APP_GRACE_MS = 2500; // an app opened from Home may take this long to cover it
var WATCH_COVER_MS = 10000;
var STOP_GRACE_MS = 1500;
var SCAN_EVERY_MS = 5000;
var LAUNCH_COOLDOWN_MS = 2500;
var BOOT_DELAY_MS = 4000;
// Anti-fight guard: if Home is covered again within FIGHT_MS of being brought back, twice in a row
// (Live TV or an HDMI input the API does not report, or Home pressed three times quickly to reach
// Samsung's home on purpose), stop until Home is opened again.
var FIGHT_MS = 6000;
var FIGHT_LIMIT = 2;

var state = {
  apps: [], running: {}, watched: null, seen: false, watchAt: 0, watchedHiddenSince: 0,
  watchedRan: false, watchedStoppedSince: 0, selfVisible: null, hiddenSince: 0,
  paused: false, pauseReason: '', lastLaunch: 0, fights: 0, scanAt: 0, unseenScanAt: 0,
  startedAt: Date.now(), last: 'starting',
};
var logLines = [];
function log(msg) {
  logLines.push(new Date().toISOString().substr(11, 12) + ' ' + msg);
  if (logLines.length > 120) logLines.shift();
  state.last = msg;
}

function get(path, cb) {
  var done = false;
  function finish(v) { if (!done) { done = true; cb(v); } }
  var req = http.get({ host: '127.0.0.1', port: 8001, path: path, timeout: 1500 }, function (res) {
    var body = '';
    res.setEncoding('utf8');
    res.on('data', function (c) { if (body.length < 65536) body += c; });
    res.on('end', function () { try { finish(JSON.parse(body)); } catch (e) { finish(null); } });
    res.on('error', function () { finish(null); });
  });
  req.on('error', function () { finish(null); });
  setTimeout(function () { if (!done) { req.abort(); finish(null); } }, 1500);
}
function appStatus(id, cb) { get('/api/v2/applications/' + encodeURIComponent(id), cb); }

// Status of every known app, 4 at a time: which are running, and which one (if any) is visible.
function scan(cb) {
  var ids = state.apps.filter(function (id) { return id !== SELF; });
  var result = { running: {}, visible: null };
  var i = 0, active = 0, left = ids.length;
  if (!left) return cb(result);
  function next() {
    while (active < 4 && i < ids.length) one(ids[i++]);
  }
  function one(id) {
    active++;
    appStatus(id, function (s) {
      active--; left--;
      result.running[id] = !!(s && s.running);
      if (s && s.visible) result.visible = id;
      if (left === 0) cb(result); else next();
    });
  }
  next();
}

// Follow an app that took over (visible, or newly running) instead of fighting it.
function standAside(result, known) {
  var id = result.visible;
  if (!id) {
    for (var k in result.running) {
      if (k !== known && result.running[k] && !state.running[k]) { id = k; break; }
    }
  }
  state.running = result.running;
  if (!id) return false;
  watch(id);
  state.seen = result.visible === id;
  log('stand aside: ' + id);
  return true;
}

function watch(id) {
  state.watched = id;
  state.seen = false;
  state.watchAt = Date.now();
  state.watchedHiddenSince = 0;
  state.watchedRan = false;
  state.watchedStoppedSince = 0;
}

function launchSelf(why) {
  var now = Date.now();
  if (state.paused || now - state.lastLaunch < LAUNCH_COOLDOWN_MS) return;
  state.fights = now - state.lastLaunch < FIGHT_MS ? state.fights + 1 : 0;
  if (state.fights >= FIGHT_LIMIT) {
    state.fights = 0;
    pause('kept being covered (' + why + ')');
    return;
  }
  state.lastLaunch = now;
  state.watched = null;
  log('launch: ' + why);
  try {
    tizen.application.launch(SELF, function () {}, function (e) { log('launch failed: ' + (e && e.message)); });
  } catch (e) {
    log('launch threw: ' + e.message);
  }
}

function pause(reason) {
  state.paused = true;
  state.pauseReason = reason;
  state.watched = null;
  log('paused: ' + reason);
}

var busy = false;
function tick() {
  if (busy || Date.now() - state.startedAt < BOOT_DELAY_MS) return;
  busy = true;
  var watchdog = setTimeout(function () { busy = false; }, 8000);
  function done() { clearTimeout(watchdog); busy = false; }

  appStatus(SELF, function (me) {
    if (!me) return done();
    var now = Date.now();
    if (me.visible) {
      if (state.selfVisible === false) log('home visible');
      state.selfVisible = true;
      if (state.paused) { state.paused = false; log('resumed: home opened'); }
      if (now - state.watchAt >= WATCH_COVER_MS) state.watched = null;
      if (now - state.scanAt > SCAN_EVERY_MS) {
        state.scanAt = now;
        return scan(function (r) { state.running = r.running; done(); });
      }
      return done();
    }
    if (state.selfVisible !== false) state.hiddenSince = now;
    state.selfVisible = false;
    if (state.paused) return done();
    var settling = now - state.hiddenSince < HIDDEN_GRACE_MS || now - state.watchAt < APP_GRACE_MS;

    if (state.watched) {
      var id = state.watched;
      return appStatus(id, function (w) {
        if (!w || state.watched !== id) return done();
        if (w.visible) {
          state.seen = true;
          state.watchedHiddenSince = 0;
        } else if (state.seen) {
          if (!state.watchedHiddenSince) state.watchedHiddenSince = Date.now();
          if (Date.now() - state.watchedHiddenSince >= WATCHED_HIDDEN_GRACE_MS) launchSelf('left ' + id);
        } else if (w.running) {
          state.watchedRan = true;
          state.watchedStoppedSince = 0;
          // Some apps never report themselves visible; follow any app that does meanwhile.
          if (Date.now() - state.unseenScanAt >= SCAN_EVERY_MS) {
            state.unseenScanAt = Date.now();
            return scan(function (r) {
              if (state.watched === id && r.visible && r.visible !== id) standAside(r, id);
              done();
            });
          }
        } else if (state.watchedRan) {
          if (!state.watchedStoppedSince) state.watchedStoppedSince = Date.now();
          if (Date.now() - state.watchedStoppedSince >= STOP_GRACE_MS) {
            log('unwatched: ' + id + ' stopped');
            state.watched = null;
          }
        }
        done();
      });
    }
    if (settling) return done();
    scan(function (r) {
      if (!standAside(r)) launchSelf(me.running ? 'covered without an app' : 'home not running');
      done();
    });
  });
}

function reply(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

var server, timer;
module.exports.onStart = function () {
  log('service started');
  server = http.createServer(function (req, res) {
    var url = require('url').parse(req.url || '', true);
    var local = /127\.0\.0\.1|::1$/.test(req.connection.remoteAddress || '');
    if (url.pathname === '/status') return reply(res, 200, { state: state, log: logLines });
    if (!local) return reply(res, 403, { error: 'loopback only' });
    var q = url.query;
    if (url.pathname === '/apps' && typeof q.ids === 'string') {
      state.apps = q.ids.split(',').filter(Boolean).slice(0, 400);
      state.scanAt = 0;
    } else if (url.pathname === '/watch' && typeof q.id === 'string') {
      state.paused = false;
      watch(q.id);
      log('watch: ' + q.id);
    } else if (url.pathname === '/leave') {
      pause('Samsung Home chosen');
    } else if (url.pathname === '/home') {
      if (state.paused) log('resumed: home shown');
      state.paused = false;
    } else if (url.pathname !== '/ping') {
      return reply(res, 404, { error: 'unknown' });
    }
    reply(res, 200, { ok: true, paused: state.paused });
  });
  server.on('error', function (e) { log('server error: ' + e.message); });
  server.listen(PORT, '0.0.0.0');
  timer = setInterval(tick, POLL_MS);
};
module.exports.onRequest = function () {};
module.exports.onExit = function () {
  clearInterval(timer);
  if (server) server.close();
};
