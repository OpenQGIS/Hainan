import fs from 'node:fs';
import path from 'node:path';

const PI = Math.PI;
const A = 6378245.0;
const EE = 0.00669342162296594323;

function transformLat(x, y) {
  let ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
  ret += ((20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0) / 3.0;
  ret += ((20.0 * Math.sin(y * PI) + 40.0 * Math.sin((y / 3.0) * PI)) * 2.0) / 3.0;
  ret += ((160.0 * Math.sin((y / 12.0) * PI) + 320 * Math.sin((y * PI) / 30.0)) * 2.0) / 3.0;
  return ret;
}

function transformLng(x, y) {
  let ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
  ret += ((20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0) / 3.0;
  ret += ((20.0 * Math.sin(x * PI) + 40.0 * Math.sin((x / 3.0) * PI)) * 2.0) / 3.0;
  ret += ((150.0 * Math.sin((x / 12.0) * PI) + 300.0 * Math.sin((x / 30.0) * PI)) * 2.0) / 3.0;
  return ret;
}

function gcj02ToWgs84(lng, lat) {
  let dLat = transformLat(lng - 105.0, lat - 35.0);
  let dLng = transformLng(lng - 105.0, lat - 35.0);
  const radLat = (lat / 180.0) * PI;
  let magic = Math.sin(radLat);
  magic = 1 - EE * magic * magic;
  const sqrtMagic = Math.sqrt(magic);
  dLat = (dLat * 180.0) / (((A * (1 - EE)) / (magic * sqrtMagic)) * PI);
  dLng = (dLng * 180.0) / ((A / sqrtMagic) * Math.cos(radLat) * PI);
  return [lng - dLng, lat - dLat];
}

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function main() {
  const baseUrl = process.env.WEB_BASE_URL || 'http://localhost:5173/';
  const dataFile = path.resolve(process.cwd(), 'public', 'data', 'pois.json');
  const outDir = path.resolve(process.cwd(), 'public', 'data', 'exports');
  const outFile = path.join(outDir, 'hainan-pois.gpx');

  const data = JSON.parse(fs.readFileSync(dataFile, 'utf-8'));
  fs.mkdirSync(outDir, { recursive: true });

  const waypoints = (data.pois || []).map((poi) => {
    const [wgsLng, wgsLat] =
      data.crs === 'GCJ-02' ? gcj02ToWgs84(poi.lng, poi.lat) : [poi.lng, poi.lat];
    const link = `${baseUrl.replace(/\/$/, '')}/#poi=${encodeURIComponent(poi.id)}`;
    const descParts = [
      poi.city ? `[${poi.city}]` : '',
      poi.summary || '',
      poi.bestTime ? `最佳时间: ${poi.bestTime}` : '',
      `照片数: ${(poi.photos || []).length}`,
    ].filter(Boolean);

    return `  <wpt lat="${wgsLat.toFixed(6)}" lon="${wgsLng.toFixed(6)}">
    <name>${escapeXml(poi.name)}</name>
    <desc>${escapeXml(descParts.join(' | '))}</desc>
    <type>${escapeXml(poi.category || 'other')}</type>
    <link href="${escapeXml(link)}">
      <text>在网页中查看高清图集</text>
    </link>
  </wpt>`;
  });

  const gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Hainan POI Atlas" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${escapeXml(data.title || '海南环岛图志')}</name>
    <time>${new Date().toISOString()}</time>
  </metadata>
${waypoints.join('\n')}
</gpx>
`;

  fs.writeFileSync(outFile, gpx, 'utf-8');
  console.log(`[OK] Exported ${waypoints.length} WGS-84 waypoints to ${outFile}`);
}

main();
