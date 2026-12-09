'use strict';
/* Home helper: a background service that opens Home when the TV starts or wakes from standby.
   ES5 because 2019 TVs run services on Node 4.

   Why not the Home button: on this 2019 TV (Tizen 5) the Home key opens Samsung's ribbon over the
   current app. Measured on the TV: no app starts or stops, Home stays "visible" and only loses
   focus, exactly like the Source and Settings menus; the TV's status API (port 8001) does not
   report sideloaded apps at all. Taking the screen back on focus loss would block HDMI switching,
   so the button is left to Samsung. Leaving an app with Back returns to Home while it stays open. */

var http = require('http');

var SELF = 'TvHomeSky1.Home';
var PORT = 47791; // read-only /status for diagnostics from the LAN
var BOOT_DELAY_MS = 6000;
var TICK_MS = 2000;
var WAKE_GAP_MS = 30000; // timers stop in standby; a gap this long means the TV just woke up
var WAKE_DELAY_MS = 3000;

var state = { startedAt: Date.now(), lastTick: Date.now(), launches: 0, last: 'starting' };
var logLines = [];
function log(msg) {
  logLines.push(new Date().toISOString().substr(11, 12) + ' ' + msg);
  if (logLines.length > 100) logLines.shift();
  state.last = msg;
}

function launchSelf(why) {
  state.launches++;
  log('launch: ' + why);
  try {
    tizen.application.launch(SELF, function () {}, function (e) { log('launch failed: ' + (e && e.message)); });
  } catch (e) {
    log('launch threw: ' + e.message);
  }
}

function tick() {
  var now = Date.now();
  var gap = now - state.lastTick;
  state.lastTick = now;
  if (gap > WAKE_GAP_MS) {
    log('woke after ' + Math.round(gap / 1000) + ' s');
    setTimeout(function () { launchSelf('wake'); }, WAKE_DELAY_MS);
  }
}

var server, timer;
module.exports.onStart = function () {
  log('service started');
  setTimeout(function () { launchSelf('start'); }, BOOT_DELAY_MS);
  timer = setInterval(tick, TICK_MS);
  server = http.createServer(function (req, res) {
    var body = require('url').parse(req.url || '').pathname === '/status' ? { state: state, log: logLines } : { ok: true };
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
  });
  server.on('error', function (e) { log('server error: ' + e.message); });
  server.listen(PORT, '0.0.0.0');
};
module.exports.onRequest = function () {};
module.exports.onExit = function () {
  clearInterval(timer);
  if (server) server.close();
};
