// Signs build/wgt into build/TvHome.wgt with tizen.js's Signature class, working around two
// tizen.js bugs that make the TV reject the package ("Invalid signature", -12):
// - `tizenjs build` writes reference URIs as encodeURIComponent(path): "assets%2Fapp.js";
// - its author .p12 also holds the CA's private key and Signature signs with the last key found,
//   so the signature does not match the author certificate. We pick the key matching that cert.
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

class Signed extends Signature {
  _addKeyInfo(p12) {
    super._addKeyInfo(p12);
    const bags = (type) => [].concat.apply([], p12.safeContents.map((c) => c.safeBags.filter((b) => b.type === type)));
    const leaf = bags(forge.pki.oids.certBag)[0].cert; // the first certificate KeyInfo lists
    const key = bags(forge.pki.oids.pkcs8ShroudedKeyBag).map((b) => b.key).find((k) => k.n.equals(leaf.publicKey.n));
    if (!key) throw new Error('no private key matches ' + leaf.subject.getField('CN').value);
    this.privateKey = forge.pki.privateKeyToPem(key);
  }
}

const files = [];
(function walk(dir) {
  for (const name of fs.readdirSync(path.join(src, dir)).sort()) {
    const rel = dir ? dir + '/' + name : name;
    if (fs.statSync(path.join(src, rel)).isDirectory()) walk(rel);
    else files.push({ uri: rel.split('/').map(encodeURIComponent).join('/'), data: fs.readFileSync(path.join(src, rel)) });
  }
}(''));

(async () => {
  const author = await new Signed('AuthorSignature', files).sign(p12(authorP12, authorPwd));
  const signed = await new Signed('DistributorSignature', author)
    .sign(p12(path.join(home, 'share/.tizen-cert/distributor/sdk-public/tizen-distributor-signer.p12'), 'tizenpkcs12passfordsigner'));
  const zip = new JSZip();
  for (const f of signed) zip.file(decodeURIComponent(f.uri), f.data, { createFolders: false });
  fs.writeFileSync(out, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  console.log('signed ' + out + ' (' + files.length + ' files)');
})().catch((e) => { console.error(e); process.exit(1); });
