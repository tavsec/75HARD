import sharp from 'sharp';
import { mkdir } from 'fs/promises';
import { fileURLToPath } from 'url';
import { resolve, dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const iconsDir = resolve(__dirname, '../public/icons');

const svg = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">` +
  `<rect width="512" height="512" fill="#0a0a09"/>` +
  `<text x="256" y="380" text-anchor="middle" font-size="300" font-weight="700" font-family="sans-serif" fill="#22C55E">75</text>` +
  `</svg>`
);

await mkdir(iconsDir, { recursive: true });

for (const [name, size] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) {
  await sharp(svg).resize(size, size).png().toFile(resolve(iconsDir, `${name}.png`));
  console.log(`Generated public/icons/${name}.png`);
}
