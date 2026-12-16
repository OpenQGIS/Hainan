import type { CoordinateSystem, PoiDataset, PoiItem } from '../types/poi';

export function resolvePhotoUrl(url: string): string {
  if (!url) return '';
  if (/^(https?:)?\/\//i.test(url) || url.startsWith('data:') || url.startsWith('/')) {
    return url;
  }
  const normalized = url.replace(/^\.?\//, '');
  return `./data/${normalized}`;
}

export function resolveThumbUrl(url: string): string {
  if (!url) return '';
  if (/^(https?:)?\/\//i.test(url) || url.startsWith('data:') || url.startsWith('/')) {
    return url;
  }
  const normalized = url.replace(/^\.?\//, '');
  // Only map flat images/<filename> (non-svg/gif) to images/thumbs/<filename>.webp
  const match = normalized.match(/^images\/([^/]+)$/);
  if (match && !/\.(svg|gif)$/i.test(match[1])) {
    return `./data/images/thumbs/${match[1]}.webp`;
  }
  return `./data/${normalized}`;
}

export async function loadPoiDataset(): Promise<PoiDataset> {
  const res = await fetch('./data/pois.json', { cache: 'no-cache' });
  if (!res.ok) {
    throw new Error(`无法加载 public/data/pois.json (HTTP ${res.status})`);
  }
  const raw = (await res.json()) as Partial<PoiDataset>;
  const pois: PoiItem[] = Array.isArray(raw.pois)
    ? raw.pois.filter(
        (item): item is PoiItem =>
          Boolean(item?.id && item?.name) &&
          typeof item.lng === 'number' &&
          typeof item.lat === 'number' &&
          !Number.isNaN(item.lng) &&
          !Number.isNaN(item.lat)
      )
    : [];

  return {
    title: raw.title || '海南环岛图志',
    crs: raw.crs === 'WGS-84' ? 'WGS-84' : 'GCJ-02',
    updatedAt: raw.updatedAt,
    pois,
  };
}

export async function savePoiDataset(payload: {
  title: string;
  crs: CoordinateSystem;
  pois: PoiItem[];
}): Promise<void> {
  const res = await fetch('/api/pois', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || `保存失败 (HTTP ${res.status})`);
  }
}

export async function uploadPoiImage(file: File, prefix?: string): Promise<string> {
  const dataBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('读取本地图片失败'));
    reader.readAsDataURL(file);
  });

  const res = await fetch('/api/upload-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filename: file.name,
      dataBase64,
      prefix,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || `上传失败 (HTTP ${res.status})`);
  }
  const json = (await res.json()) as { url: string };
  return json.url;
}
