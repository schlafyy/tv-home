// Installs build/TvHome.wgt over SDB and prints the TV's full reply (the TizenBrew Installer
// only reports failures that contain "install failed"). TV: Developer mode, Host PC IP = this PC.
// Usage: node tizen/install.js <tv-ip> [wgt] [extra shell command]
'use strict';
const path = require('path');
const fs = require('fs');
const lib = (m) => require(path.join(process.env.TIZENJS_DIR || 'D:/claudiu/tools/tizenjs', 'node_modules', m));
const adbhost = lib('adbhost');
const { commands } = lib('adbhost/lib/packet.js');

const [ip, wgt = 'build/TvHome.wgt', extra] = process.argv.slice(2);
const REMOTE = '/home/owner/share/tmp/sdk_tools/package.wgt';
const adb = adbhost.createConnection({ host: ip, port: 26101 });
adb._stream.on('error', (e) => { console.error('SDB connection failed: ' + e.code + ' (is Host PC IP set to this PC?)'); process.exit(1); });
setTimeout(() => { console.error('timed out'); process.exit(1); }, 120000);

// The TV never closes the shell stream: print as it arrives and stop at the install summary.
function shell(cmd, until) {
  return new Promise((resolve) => {
    const s = adb.createStream('shell:' + cmd);
    let out = '';
    const end = () => resolve(out);
    s.on('data', (c) => { out += c; process.stdout.write(String(c)); if (until && out.indexOf(until) >= 0) setTimeout(end, 300); });
    s.on('end', end); s.on('close', end);
    setTimeout(end, 90000);
  });
}

// Same SYNC push as TizenBrew Installer's FilePusher.js.
function push(remote, data) {
  return new Promise((resolve) => {
    const s = adb.createStream('sync:');
    const t = setInterval(() => {
      if (s._remoteId === -1) return;
      clearInterval(t);
      const w = (b) => adb._writePacket(commands.WRTE, s._localId, s._remoteId, b);
      const head = (tag, n) => { const b = Buffer.alloc(8); b.write(tag, 0); b.writeUInt32LE(n, 4); return b; };
      const spec = Buffer.from(remote + ',33261');
      w(Buffer.concat([head('SEND', spec.length), spec]));
      for (let i = 0; i < data.length; i += 1420) {
        const c = data.slice(i, i + 1420);
        w(Buffer.concat([head('DATA', c.length), c]));
      }
      w(head('DONE', Math.floor(Date.now() / 1000)));
      w(head('QUIT', 0));
      setTimeout(resolve, 1500);
    }, 300);
  });
}

adb._stream.on('connect', async () => {
  console.log('connected to ' + ip);
  if (extra) { await shell(extra, 'cmd_ret'); return process.exit(0); }
  const data = fs.readFileSync(wgt);
  // vd_appinstall files the app under the id given here, whatever the package says: always use the package's own.
  const config = await (await lib('jszip').loadAsync(data)).file('config.xml').async('string');
  const pkg = (config.match(/<tizen:application\b[^>]*\bpackage="([^"]+)"/) || [])[1];
  if (!pkg) { console.error('no package id in ' + wgt); process.exit(1); }
  await push(REMOTE, data);
  console.log('pushed ' + wgt + ' (package ' + pkg + ')');
  const out = await shell('0 vd_appinstall ' + pkg + ' ' + REMOTE, 'cmd_ret');
  process.exit(/install failed/.test(out) ? 1 : 0);
});
