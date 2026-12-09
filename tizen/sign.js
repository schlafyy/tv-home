// Signs build/wgt into build/TvHome.wgt with tizen.js's Signature class.
// Not `tizenjs build`: it writes reference URIs as encodeURIComponent(path), so "assets/app.js"
// becomes "assets%2Fapp.js" and the TV rejects the package ("Invalid signature", -12).
'use strict';
const path = require('path');
const fs = require('fs');
const lib = (m) => require(path.join(process.env.TIZENJS_DIR || 'D:/claudiu/tools/tizenjs', 'node_modules', m));
const { Signature } = lib('tizen');
const forge = lib('node-forge');
const JSZip = lib('jszip');

const [src, out, authorP12, authorPwd] = process.argv.slice(2);
const home = require('os').homedir();
const p12 = (file, pwd) => forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(forge.util.createBuffer(fs.readFileSync(file).toString('binary'))), false, pwd);

const files = [];
(function walk(dir) {
  for (const name of fs.readdirSync(path.join(src, dir)).sort()) {
    const rel = dir ? dir + '/' + name : name;
    if (fs.statSync(path.join(src, rel)).isDirectory()) walk(rel);
    else files.push({ uri: rel.split('/').map(encodeURIComponent).join('/'), data: fs.readFileSync(path.join(src, rel)) });
  }
}(''));

(async () => {
  const author = await new Signature('AuthorSignature', files).sign(p12(authorP12, authorPwd));
  const signed = await new Signature('DistributorSignature', author)
    .sign(p12(path.join(home, 'share/.tizen-cert/distributor/sdk-public/tizen-distributor-signer.p12'), 'tizenpkcs12passfordsigner'));
  const zip = new JSZip();
  for (const f of signed) zip.file(decodeURIComponent(f.uri), f.data, { createFolders: false });
  fs.writeFileSync(out, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  console.log('signed ' + out + ' (' + files.length + ' files)');
})().catch((e) => { console.error(e); process.exit(1); });
