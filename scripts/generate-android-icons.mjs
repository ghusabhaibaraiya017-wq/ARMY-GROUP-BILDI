import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const source = path.join(root, 'public', 'agb-logo.svg');
const navy = '#102b50';

async function makeIcon(size, output, padding = 0.16) {
  const inner = Math.round(size * (1 - padding * 2));
  const logo = await sharp(source)
    .resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  await sharp({
    create: { width: size, height: size, channels: 4, background: navy }
  }).composite([{ input: logo, gravity: 'center' }]).png().toFile(output);
}

async function makeAdaptiveForeground(size, output, padding = 0.22) {
  const inner = Math.round(size * (1 - padding * 2));
  const logo = await sharp(source)
    .resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  await sharp({
    create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
  }).composite([{ input: logo, gravity: 'center' }]).png().toFile(output);
}

const webIcons = path.join(root, 'public', 'icons');
await fs.mkdir(webIcons, { recursive: true });
await makeIcon(192, path.join(webIcons, 'icon-192.png'));
await makeIcon(512, path.join(webIcons, 'icon-512.png'));

const androidRes = path.join(root, 'android', 'app', 'src', 'main', 'res');
try {
  await fs.access(androidRes);
} catch {
  console.log('Android project not present; generated PWA icons only.');
  process.exit(0);
}

for (const [density, size] of Object.entries({
  mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192
})) {
  const dir = path.join(androidRes, `mipmap-${density}`);
  await fs.mkdir(dir, { recursive: true });
  await makeIcon(size, path.join(dir, 'ic_launcher.png'));
  await makeIcon(size, path.join(dir, 'ic_launcher_round.png'));
}

const drawable = path.join(androidRes, 'drawable-nodpi');
await fs.mkdir(drawable, { recursive: true });
await makeAdaptiveForeground(432, path.join(drawable, 'ic_launcher_foreground.png'));

const anydpi = path.join(androidRes, 'mipmap-anydpi-v26');
await fs.mkdir(anydpi, { recursive: true });
const adaptive = `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/ic_launcher_background" />\n    <foreground android:drawable="@drawable/ic_launcher_foreground" />\n</adaptive-icon>\n`;
await fs.writeFile(path.join(anydpi, 'ic_launcher.xml'), adaptive);
await fs.writeFile(path.join(anydpi, 'ic_launcher_round.xml'), adaptive);

const values = path.join(androidRes, 'values');
await fs.mkdir(values, { recursive: true });
await fs.writeFile(path.join(values, 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="ic_launcher_background">${navy}</color></resources>\n`);

console.log('Generated ARMY GROUP BILDI Android launcher icons and PWA icons.');
