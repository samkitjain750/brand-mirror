import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.resolve(root, '../frontend/public/brand/logo-white.webp');
const out = path.resolve(root, 'src/emails/assets/logo-white.png');

const meta = await sharp(src).metadata();
const width = 400;
const height =
  meta.height && meta.width ? Math.round((meta.height / meta.width) * width) : 96;

await sharp(src).resize(width, height, { fit: 'inside' }).png({ compressionLevel: 9 }).toFile(out);

console.log(`Email logo PNG: ${out} (${width}×${height})`);
