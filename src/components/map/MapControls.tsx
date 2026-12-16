import { Compass, Image as ImageIcon, Layers, MapPin, PanelLeft } from 'lucide-react';
import { BASEMAPS } from '../../config/map.config';
import { useMapStore } from '../../store/useMapStore';
import type { BasemapId } from '../../types/poi';

export function MapControls() {
  const basemap = useMapStore((s) => s.basemap);
  const markerMode = useMapStore((s) => s.markerMode);
  const sidebarOpen = useMapStore((s) => s.sidebarOpen);
  const poiCount = useMapStore((s) => s.pois.length);
  const setBasemap = useMapStore((s) => s.setBasemap);
  const setMarkerMode = useMapStore((s) => s.setMarkerMode);
  const setSidebarOpen = useMapStore((s) => s.setSidebarOpen);
  const triggerFitBounds = useMapStore((s) => s.triggerFitBounds);

  return (
    <>
      {!sidebarOpen && (
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="absolute top-3 left-3 md:top-4 md:left-4 z-20 flex items-center gap-1.5 px-2.5 py-1.5 md:px-3 md:py-2 rounded-xl bg-white/95 backdrop-blur border border-stone-200/90 shadow-sm text-stone-700 hover:text-stone-950 hover:bg-white text-xs font-medium transition"
        >
          <PanelLeft className="w-4 h-4" />
          <span>列表 ({poiCount})</span>
        </button>
      )}

      <div className="absolute top-3 right-3 md:top-4 md:right-4 z-20 flex flex-col items-end sm:flex-row sm:flex-wrap sm:items-center gap-1.5 md:gap-2 max-w-[68vw] sm:max-w-none">
        {/* Basemap switcher */}
        <div className="flex items-center p-0.5 md:p-1 rounded-xl bg-white/95 backdrop-blur border border-stone-200/90 shadow-sm">
          <Layers className="hidden sm:block w-3.5 h-3.5 text-stone-400 mx-1.5" />
          {(Object.keys(BASEMAPS) as BasemapId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setBasemap(id)}
              className={`px-2 py-1 md:px-2.5 md:py-1.5 rounded-lg text-[11px] md:text-xs font-medium transition ${
                basemap === id
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {BASEMAPS[id].label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 md:gap-2">
          {/* Marker mode toggle */}
          <div className="flex items-center p-0.5 md:p-1 rounded-xl bg-white/95 backdrop-blur border border-stone-200/90 shadow-sm">
            <button
              type="button"
              onClick={() => setMarkerMode('photo')}
              title="照片气泡模式"
              className={`flex items-center gap-1 px-2 py-1 md:px-2.5 md:py-1.5 rounded-lg text-[11px] md:text-xs font-medium transition ${
                markerMode === 'photo'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">照片气泡</span>
            </button>
            <button
              type="button"
              onClick={() => setMarkerMode('pin')}
              title="分类图钉模式"
              className={`flex items-center gap-1 px-2 py-1 md:px-2.5 md:py-1.5 rounded-lg text-[11px] md:text-xs font-medium transition ${
                markerMode === 'pin'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">分类图钉</span>
            </button>
          </div>

          {/* Fit all POIs */}
          <button
            type="button"
            onClick={triggerFitBounds}
            title="全景查看全部点位"
            className="flex items-center gap-1.5 px-2.5 py-1.5 md:px-3 md:py-2 rounded-xl bg-white/95 backdrop-blur border border-stone-200/90 shadow-sm text-stone-700 hover:text-stone-950 hover:bg-white text-[11px] md:text-xs font-medium transition"
          >
            <Compass className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">全岛视野</span>
          </button>
        </div>
      </div>
    </>
  );
}
