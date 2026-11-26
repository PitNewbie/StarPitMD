import fs from 'fs';
import path from 'path';
import { tmpdir } from 'os';
import sharp from 'sharp';

export async function writeExifImg(buffer, metadata = {}) {
  const webpBuf = await sharp(buffer)
    .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 85 })
    .toBuffer();

  const outPath = path.join(tmpdir(), `starpit_sticker_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.webp`);
  fs.writeFileSync(outPath, webpBuf);
  return outPath;
}

export async function convert(buffer) {
  return writeExifImg(buffer);
}

export default { writeExifImg, convert };
