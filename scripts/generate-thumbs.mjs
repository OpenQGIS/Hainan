import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const IMAGES_DIR = path.resolve(process.cwd(), 'public', 'data', 'images');
const THUMBS_DIR = path.join(IMAGES_DIR, 'thumbs');
const SUPPORTED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);

async function main() {
  if (!fs.existsSync(IMAGES_DIR)) {
    console.log('[OK] No images directory found, skipping thumbnails.');
    return;
  }

  fs.mkdirSync(THUMBS_DIR, { recursive: true });
  const entries = fs.readdirSync(IMAGES_DIR, { withFileTypes: true });

  let generated = 0;
  let skipped = 0;
  let totalOrigBytes = 0;
  let totalThumbBytes = 0;

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (!SUPPORTED_EXT.has(ext)) continue;

    const srcPath = path.join(IMAGES_DIR, entry.name);
    const destPath = path.join(THUMBS_DIR, `${entry.name}.webp`);

    const srcStat = fs.statSync(srcPath);
    totalOrigBytes += srcStat.size;

    if (fs.existsSync(destPath)) {
      const destStat = fs.statSync(destPath);
      if (destStat.mtimeMs >= srcStat.mtimeMs) {
        totalThumbBytes += destStat.size;
        skipped += 1;
        continue;
      }
    }

    await sharp(srcPath)
      .rotate()
      .resize({ width: 320, withoutEnlargement: true })
      .webp({ quality: 76 })
      .toFile(destPath);

    totalThumbBytes += fs.statSync(destPath).size;
    generated += 1;
  }

  console.log(
    `[OK] Thumbnails ready: ${generated} generated, ${skipped} cached | ` +
      `${(totalOrigBytes / 1024 / 1024).toFixed(2)} MB -> ${(totalThumbBytes / 1024).toFixed(1)} KB`
  );
}

main().catch((err) => {
  console.error('[ERROR] Failed to generate thumbnails:', err);
  process.exit(1);
});
