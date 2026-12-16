import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), 'public', 'data');
const POIS_FILE = path.join(DATA_DIR, 'pois.json');

function main() {
  if (!fs.existsSync(POIS_FILE)) {
    console.error(`[ERROR] Missing ${POIS_FILE}`);
    process.exit(1);
  }

  let data;
  try {
    data = JSON.parse(fs.readFileSync(POIS_FILE, 'utf-8'));
  } catch (err) {
    console.error(`[ERROR] Invalid JSON in pois.json: ${err.message}`);
    process.exit(1);
  }

  const errors = [];
  const warnings = [];

  if (!['GCJ-02', 'WGS-84'].includes(data.crs)) {
    errors.push(`Invalid "crs": expected "GCJ-02" or "WGS-84", got ${JSON.stringify(data.crs)}`);
  }

  if (!Array.isArray(data.pois)) {
    errors.push(`"pois" must be an array`);
  } else {
    const seenIds = new Set();
    data.pois.forEach((poi, idx) => {
      const prefix = `pois[${idx}] (${poi?.id || poi?.name || 'unnamed'})`;
      if (!poi.id || typeof poi.id !== 'string') {
        errors.push(`${prefix}: missing string "id"`);
      } else if (seenIds.has(poi.id)) {
        errors.push(`${prefix}: duplicate id "${poi.id}"`);
      } else {
        seenIds.add(poi.id);
      }

      if (!poi.name || typeof poi.name !== 'string') {
        errors.push(`${prefix}: missing string "name"`);
      }

      if (typeof poi.lng !== 'number' || typeof poi.lat !== 'number') {
        errors.push(`${prefix}: "lng" and "lat" must be numbers`);
      } else {
        if (poi.lng < 73 || poi.lng > 136 || poi.lat < 3 || poi.lat > 54) {
          warnings.push(`${prefix}: coordinates (${poi.lng}, ${poi.lat}) look outside China, check lng/lat order`);
        }
      }

      if (poi.heading !== undefined) {
        if (typeof poi.heading !== 'number' || Number.isNaN(poi.heading) || poi.heading < 0 || poi.heading >= 360) {
          errors.push(`${prefix}: "heading" must be a number in [0, 360)`);
        }
      }

      if (!Array.isArray(poi.photos) || poi.photos.length === 0) {
        warnings.push(`${prefix}: no photos attached`);
      } else {
        poi.photos.forEach((photo, pIdx) => {
          if (!photo?.url) {
            errors.push(`${prefix}.photos[${pIdx}]: missing "url"`);
            return;
          }
          if (!/^https?:\/\//i.test(photo.url) && !photo.url.startsWith('data:')) {
            const imgPath = path.join(DATA_DIR, photo.url.replace(/^\.?\//, ''));
            if (!fs.existsSync(imgPath)) {
              errors.push(`${prefix}.photos[${pIdx}]: local image not found at ${imgPath}`);
            }
          }
        });
      }
    });
  }

  if (warnings.length) {
    console.warn(`Warnings (${warnings.length}):`);
    warnings.forEach((w) => console.warn(`  - ${w}`));
  }

  if (errors.length) {
    console.error(`Validation failed with ${errors.length} error(s):`);
    errors.forEach((e) => console.error(`  - ${e}`));
    process.exit(1);
  }

  console.log(`[OK] Validated ${data.pois.length} POI(s) in ${POIS_FILE} (CRS: ${data.crs}).`);
}

main();
