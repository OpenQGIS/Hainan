import { lazy, Suspense, useEffect } from 'react';
import { MapCanvas } from './components/map/MapCanvas';
import { MapControls } from './components/map/MapControls';
import { Sidebar } from './components/sidebar/Sidebar';
import { PoiDrawer } from './components/detail/PoiDrawer';
import { PhotoLightbox } from './components/detail/PhotoLightbox';
import { useMapStore } from './store/useMapStore';
import { loadPoiDataset } from './utils/dataLoader';

const PoiEditor = lazy(() =>
  import('./components/editor/PoiEditor').then((m) => ({ default: m.PoiEditor }))
);

export function App() {
  const appMode = useMapStore((s) => s.appMode);
  const loading = useMapStore((s) => s.loading);
  const error = useMapStore((s) => s.error);
  const setDataset = useMapStore((s) => s.setDataset);
  const setError = useMapStore((s) => s.setError);
  const setActivePoiId = useMapStore((s) => s.setActivePoiId);

  useEffect(() => {
    let cancelled = false;
    loadPoiDataset()
      .then((dataset) => {
        if (cancelled) return;
        setDataset({
          title: dataset.title || '海南环岛图志',
          crs: dataset.crs,
          pois: dataset.pois,
        });

        // Reset remembered city filter if it no longer exists in the dataset
        const currentCity = useMapStore.getState().selectedCity;
        if (currentCity !== 'all' && !dataset.pois.some((p) => p.city === currentCity)) {
          useMapStore.getState().setSelectedCity('all');
        }

        // Support deep linking via #poi=<id> (e.g. from AscendMap GPX links)
        const match = window.location.hash.match(/^#poi=(.+)$/);
        if (match) {
          const targetId = decodeURIComponent(match[1]);
          if (dataset.pois.some((p) => p.id === targetId)) {
            setActivePoiId(targetId);
          }
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : '加载数据失败');
      });

    return () => {
      cancelled = true;
    };
  }, [setDataset, setError, setActivePoiId]);

  if (appMode === 'editor') {
    return (
      <Suspense
        fallback={
          <div className="h-[100dvh] w-screen flex items-center justify-center bg-stone-50 text-xs text-stone-500">
            正在打开编辑器...
          </div>
        }
      >
        <PoiEditor />
      </Suspense>
    );
  }

  return (
    <div className="h-[100dvh] w-screen flex overflow-hidden bg-stone-100">
      <Sidebar />

      <main className="relative flex-1 h-full min-w-0">
        <MapCanvas />
        <MapControls />

        {loading && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-stone-50/80 backdrop-blur-xs">
            <div className="px-4 py-2.5 rounded-xl bg-white border border-stone-200 shadow-sm text-xs text-stone-600">
              正在加载 POI 与照片索引...
            </div>
          </div>
        )}

        {error && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs shadow-sm">
            {error}
          </div>
        )}
      </main>

      <PoiDrawer />
      <PhotoLightbox />
    </div>
  );
}
