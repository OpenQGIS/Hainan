import { create } from 'zustand';
import { loadViewPrefs, saveViewPrefs } from '../utils/viewPrefs';
import type {
  BasemapId,
  CoordinateSystem,
  MarkerDisplayMode,
  PoiCategory,
  PoiItem,
} from '../types/poi';

const initialPrefs = loadViewPrefs();

export type AppMode = 'map' | 'editor';

interface LightboxState {
  poiId: string;
  photoIndex: number;
}

interface MapStoreState {
  appMode: AppMode;
  title: string;
  crs: CoordinateSystem;
  pois: PoiItem[];
  loading: boolean;
  error: string | null;

  // Filters
  searchQuery: string;
  selectedCity: string;
  selectedCategory: PoiCategory | 'all';

  // Active selection & view controls
  activePoiId: string | null;
  basemap: BasemapId;
  markerMode: MarkerDisplayMode;
  sidebarOpen: boolean;
  fitBoundsTrigger: number;
  lightbox: LightboxState | null;

  // Actions
  setAppMode: (mode: AppMode) => void;
  setDataset: (payload: { title: string; crs: CoordinateSystem; pois: PoiItem[] }) => void;
  setPois: (pois: PoiItem[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setSearchQuery: (q: string) => void;
  setSelectedCity: (city: string) => void;
  setSelectedCategory: (category: PoiCategory | 'all') => void;
  setActivePoiId: (id: string | null) => void;
  setBasemap: (basemap: BasemapId) => void;
  setMarkerMode: (mode: MarkerDisplayMode) => void;
  setSidebarOpen: (open: boolean) => void;
  triggerFitBounds: () => void;
  openLightbox: (poiId: string, photoIndex: number) => void;
  closeLightbox: () => void;
}

export const useMapStore = create<MapStoreState>((set) => ({
  appMode: 'map',
  title: '海南环岛图志',
  crs: 'GCJ-02',
  pois: [],
  loading: true,
  error: null,

  searchQuery: '',
  selectedCity: initialPrefs.selectedCity ?? 'all',
  selectedCategory: initialPrefs.selectedCategory ?? 'all',

  activePoiId: null,
  basemap: initialPrefs.basemap ?? 'amap-standard',
  markerMode: initialPrefs.markerMode ?? 'photo',
  sidebarOpen: typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  fitBoundsTrigger: 0,
  lightbox: null,

  setAppMode: (appMode) => set({ appMode }),
  setDataset: ({ title, crs, pois }) => set({ title, crs, pois, loading: false, error: null }),
  setPois: (pois) => set({ pois }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error, loading: false }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSelectedCity: (selectedCity) => {
    saveViewPrefs({ selectedCity });
    set({ selectedCity });
  },
  setSelectedCategory: (selectedCategory) => {
    saveViewPrefs({ selectedCategory });
    set({ selectedCategory });
  },
  setActivePoiId: (activePoiId) => {
    if (activePoiId) {
      window.history.replaceState(null, '', `#poi=${encodeURIComponent(activePoiId)}`);
    } else if (window.location.hash.startsWith('#poi=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    set({ activePoiId });
  },
  setBasemap: (basemap) => {
    saveViewPrefs({ basemap });
    set({ basemap });
  },
  setMarkerMode: (markerMode) => {
    saveViewPrefs({ markerMode });
    set({ markerMode });
  },
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  triggerFitBounds: () => set((s) => ({ fitBoundsTrigger: s.fitBoundsTrigger + 1 })),
  openLightbox: (poiId, photoIndex) => set({ lightbox: { poiId, photoIndex } }),
  closeLightbox: () => set({ lightbox: null }),
}));

export function filterPois(
  pois: PoiItem[],
  searchQuery: string,
  selectedCity: string,
  selectedCategory: PoiCategory | 'all'
): PoiItem[] {
  const q = searchQuery.trim().toLowerCase();
  return pois.filter((poi) => {
    if (selectedCity !== 'all' && poi.city !== selectedCity) return false;
    if (selectedCategory !== 'all' && poi.category !== selectedCategory) return false;
    if (!q) return true;
    const haystack = [
      poi.name,
      poi.city,
      poi.summary || '',
      ...(poi.tags || []),
      ...poi.photos.map((p) => p.caption || ''),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}
