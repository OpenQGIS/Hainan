import type { BasemapId, MarkerDisplayMode, PoiCategory } from '../types/poi';

const STORAGE_KEY = 'hainan_atlas_view_prefs_v1';

export interface SavedMapCamera {
  center: [number, number];
  zoom: number;
}

export interface ViewPrefs {
  basemap?: BasemapId;
  markerMode?: MarkerDisplayMode;
  selectedCity?: string;
  selectedCategory?: PoiCategory | 'all';
  camera?: SavedMapCamera;
}

const VALID_BASEMAPS = new Set<BasemapId>(['amap-standard', 'amap-satellite', 'osm-standard']);
const VALID_MARKER_MODES = new Set<MarkerDisplayMode>(['photo', 'pin']);
const VALID_CATEGORIES = new Set<PoiCategory | 'all'>([
  'all',
  'scenic',
  'beach',
  'photo_spot',
  'food',
  'hotel',
  'cafe',
  'other',
]);

export function loadViewPrefs(): ViewPrefs {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<ViewPrefs>;
    const result: ViewPrefs = {};

    if (parsed.basemap && VALID_BASEMAPS.has(parsed.basemap)) {
      result.basemap = parsed.basemap;
    }
    if (parsed.markerMode && VALID_MARKER_MODES.has(parsed.markerMode)) {
      result.markerMode = parsed.markerMode;
    }
    if (typeof parsed.selectedCity === 'string' && parsed.selectedCity.trim()) {
      result.selectedCity = parsed.selectedCity;
    }
    if (parsed.selectedCategory && VALID_CATEGORIES.has(parsed.selectedCategory)) {
      result.selectedCategory = parsed.selectedCategory;
    }
    if (
      parsed.camera &&
      Array.isArray(parsed.camera.center) &&
      parsed.camera.center.length === 2 &&
      Number.isFinite(parsed.camera.center[0]) &&
      Number.isFinite(parsed.camera.center[1]) &&
      Number.isFinite(parsed.camera.zoom)
    ) {
      result.camera = {
        center: [parsed.camera.center[0], parsed.camera.center[1]],
        zoom: Math.min(18, Math.max(5, parsed.camera.zoom)),
      };
    }

    return result;
  } catch {
    return {};
  }
}

export function saveViewPrefs(patch: Partial<ViewPrefs>): void {
  if (typeof window === 'undefined') return;
  try {
    const current = loadViewPrefs();
    const next: ViewPrefs = { ...current, ...patch };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / private mode errors
  }
}
