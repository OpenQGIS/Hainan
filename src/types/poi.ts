export type CoordinateSystem = 'GCJ-02' | 'WGS-84';

export type PoiCategory =
  | 'scenic'
  | 'beach'
  | 'photo_spot'
  | 'food'
  | 'hotel'
  | 'cafe'
  | 'other';

export interface PoiPhoto {
  /** Local path under public/data/ (e.g. "images/riyuewan-01.jpg") or full https:// URL */
  url: string;
  /** Short caption or shooting angle note */
  caption?: string;
  /** Original source attribution (e.g. "小红书 @xxx" or URL) */
  source?: string;
}

export interface PoiItem {
  id: string;
  name: string;
  city: string;
  category: PoiCategory;
  lng: number;
  lat: number;
  /** Camera / viewing azimuth in degrees (0-359, 0 = North, clockwise) */
  heading?: number;
  summary?: string;
  bestTime?: string;
  tags?: string[];
  day?: number;
  photos: PoiPhoto[];
}

export interface PoiDataset {
  title?: string;
  crs: CoordinateSystem;
  updatedAt?: string;
  pois: PoiItem[];
}

export type BasemapId = 'amap-standard' | 'amap-satellite' | 'osm-standard';

export type MarkerDisplayMode = 'photo' | 'pin';
