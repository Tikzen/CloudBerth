'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const asar = require('@electron/asar');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist/linux');
const sourcePackage = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const application = path.join(output, 'linux-unpacked');
const binary = fs.readFileSync(path.join(application, 'cloudberth'));
assert(binary.subarray(0, 4).equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46])), 'The application binary must be an ELF executable');
assert.equal(binary[4], 2, 'The Linux application must be 64-bit ELF');
assert.equal(binary.readUInt16LE(18), 0x003e, 'The Linux application must be x86_64');

const archive = path.join(application, 'resources/app.asar');
const archivedFiles = new Set(asar.listPackage(archive).map((file) => file.replaceAll('\\', '/')));
const packageJson = JSON.parse(asar.extractFile(archive, 'package.json'));
assert.deepEqual(JSON.parse(asar.extractFile(archive, 'config.default.json')).shortcuts,
  { toggleDisplay: 'Alt+Shift+F', quit: 'Alt+Q', home: 'Alt+Shift+H' });
for (const key of ['name', 'productName', 'version', 'description']) {
  assert.equal(packageJson[key], sourcePackage[key]);
}
for (const file of ['main.js', 'src/identity.js', 'src/platform.js', 'src/runtime.js',
  'src/window.js', 'src/shortcuts.js', 'src/permissions.js', 'src/library.js', 'src/icons.js',
  'src/updater/index.js', 'src/updater/install.js', 'src/launcher/update-ui.js',
  'src/preload.js', 'src/launcher/index.html', 'src/launcher/app.js',
  'src/launcher/styles.css', 'src/launcher/brand-mark.svg',
  'build/icon.png', 'LICENSE', 'THIRD_PARTY_NOTICES.md']) {
  assert(archivedFiles.has(`/${file}`), `${file} must be included in the package`);
  assert(asar.extractFile(archive, path.normalize(file)).equals(fs.readFileSync(path.join(root, file))), file);
}
assert(![...archivedFiles].some((file) =>
  /^\/(tools|tmp|docs|node_modules)\//.test(file) || /(^|\/)(launcher|config)\.json$/.test(file)));

console.log('PASS: Linux x86_64 ELF architecture, production source and metadata, excluded personal/developer data.');
if (!process.argv.includes('--unpacked-only')) {
  const appImageName = `CloudBerth-${sourcePackage.version}-linux-x86_64.AppImage`;
  const debName = `CloudBerth-${sourcePackage.version}-linux-amd64.deb`;
  const appImage = fs.readFileSync(path.join(output, appImageName));
  assert(appImage.subarray(0, 4).equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46])), 'The AppImage must be an ELF executable');
  const deb = fs.readFileSync(path.join(output, debName));
  assert.equal(deb.toString('ascii', 0, 8), '!<arch>\n', 'The Debian package must be a valid ar archive');
  const sha256 = (data) => crypto.createHash('sha256').update(data).digest('hex');
  const sums = [
    `${sha256(appImage)}  ${appImageName}`,
    `${sha256(deb)}  ${debName}`
  ].join('\n') + '\n';
  fs.writeFileSync(path.join(output, 'SHA256SUMS-linux.txt'), sums, 'utf8');
  console.log('PASS: Linux AppImage, deb package and SHA-256 checksums.');
}
