// Creates the author certificate (author.p12) the way tizen.js does, minus its bug: tizen.js
// stores the Tizen Developers CA's private key in the .p12 instead of the author's, so packages
// signed with it fail on the TV with "Signed with wrong key". Keep the output: updates must be
// signed with the same author certificate. Usage: node tizen/make-cert.js <out.p12> <password> <name>
'use strict';
const path = require('path');
const fs = require('fs');
const home = require('os').homedir();
const forge = require(path.join(process.env.TIZENJS_DIR || 'D:/claudiu/tools/tizenjs', 'node_modules', 'node-forge'));
const [out, password, name] = process.argv.slice(2);
const dev = path.join(home, 'share/.tizen-cert/developer'); // fetched by tizenjs create-tizen-cert

const key = forge.pki.rsa.generateKeyPair(2048);
const cert = forge.pki.createCertificate();
cert.publicKey = key.publicKey;
cert.serialNumber = '01' + forge.util.bytesToHex(forge.random.getBytesSync(8));
cert.validity.notBefore = new Date();
cert.validity.notAfter = new Date(Date.now() + 20 * 365 * 24 * 3600 * 1000);
cert.setSubject([{ name: 'commonName', value: name }]);
cert.setIssuer([{ name: 'organizationName', value: 'Tizen Association' }, { shortName: 'OU', value: 'Tizen Association' }, { shortName: 'CN', value: 'Tizen Developers CA' }]);
cert.setExtensions([
  { name: 'basicConstraints', cA: true },
  { name: 'keyUsage', keyCertSign: true, digitalSignature: true, nonRepudiation: true, keyEncipherment: true, dataEncipherment: true },
  { name: 'extKeyUsage', codeSigning: true },
]);
const caKey = forge.pki.decryptRsaPrivateKey(fs.readFileSync(path.join(dev, 'tizen-developer-ca-privatekey.pem'), 'utf8'), 'tizencertificatefordevelopercaroqkfwk');
cert.sign(caKey, forge.md.sha512.create());
const ca = fs.readFileSync(path.join(dev, 'tizen-developer-ca.cer'), 'utf8');
const p12 = forge.pkcs12.toPkcs12Asn1(key.privateKey, [forge.pki.certificateToPem(cert), ca], password, { generateLocalKeyId: true, friendlyName: 'UserCertificate' });
fs.writeFileSync(out, forge.asn1.toDer(p12).getBytes(), 'binary');
console.log('author certificate written: ' + out);
