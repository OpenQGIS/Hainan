import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { BASEMAPS, DEFAULT_VIEW } from '../../config/map.config';
import { toMapCoord } from '../../utils/coord';
import { createHeadingConeElement } from '../../utils/heading';
import type { BasemapId, CoordinateSystem } from '../../types/poi';

interface LocationPickerMapProps {
  lng: number;
  lat: number;
  heading?: number;
  crs: CoordinateSystem;
  basemap: BasemapId;
  onBasemapChange: (basemap: BasemapId) => void;
  onChange: (lng: number, lat: number) => void;
  className?: string;
}

function buildStyle(basemapId: BasemapId): maplibregl.StyleSpecification {
  const cfg = BASEMAPS[basemapId];
  const sources: maplibregl.StyleSpecification['sources'] = {
    base: {
      type: 'raster',
      tiles: cfg.tiles,
      tileSize: 256,
      maxzoom: cfg.maxzoom,
    },
  };
  const layers: maplibregl.LayerSpecification[] = [
    { id: 'base', type: 'raster', source: 'base', minzoom: 0, maxzoom: 22 },
  ];
  if (cfg.overlays?.length) {
    cfg.overlays.forEach((ov) => {
      sources[ov.id] = {
        type: 'raster',
        tiles: ov.tiles,
        tileSize: 256,
        maxzoom: ov.maxzoom,
      };
      layers.push({
        id: `${ov.id}-layer`,
        type: 'raster',
        source: ov.id,
        minzoom: 0,
        maxzoom: 22,
        paint: {
          'raster-opacity': ov.opacity ?? 1,
        },
      });
    });
  }
  return { version: 8, sources, layers };
}

export function LocationPickerMap({
  lng,
  lat,
  heading,
  crs,
  basemap,
  onBasemapChange,
  onChange,
  className = 'h-full min-h-[260px]',
}: LocationPickerMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const coneHostRef = useRef<HTMLDivElement | null>(null);
  const basemapRef = useRef<BasemapId>(basemap);
  const onChangeRef = useRef(onChange);
  const crsRef = useRef(crs);

  onChangeRef.current = onChange;
  crsRef.current = crs;

  useEffect(() => {
    if (!containerRef.current) return;
    const initialCoord =
      Number.isFinite(lng) && Number.isFinite(lat)
        ? toMapCoord(lng, lat, crs, BASEMAPS[basemapRef.current].crs)
        : DEFAULT_VIEW.center;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: buildStyle(basemapRef.current),
      center: initialCoord,
      zoom: 12.5,
      minZoom: 5,
      maxZoom: 18,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

    const el = document.createElement('div');
    el.className = 'relative w-0 h-0';
    const coneHost = document.createElement('div');
    coneHost.className = 'pointer-events-none';
    el.appendChild(coneHost);
    coneHostRef.current = coneHost;

    const dot = document.createElement('div');
    dot.className =
      'absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-teal-600 border-2 border-white shadow-lg ring-4 ring-teal-500/30 cursor-grab';
    el.appendChild(dot);

    const marker = new maplibregl.Marker({
      element: el,
      anchor: 'center',
      draggable: true,
    })
      .setLngLat(initialCoord)
      .addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLngLat();
      const [outLng, outLat] = toMapCoord(
        pos.lng,
        pos.lat,
        BASEMAPS[basemapRef.current].crs,
        crsRef.current
      );
      onChangeRef.current(Number(outLng.toFixed(6)), Number(outLat.toFixed(6)));
    });

    map.on('click', (e) => {
      const [outLng, outLat] = toMapCoord(
        e.lngLat.lng,
        e.lngLat.lat,
        BASEMAPS[basemapRef.current].crs,
        crsRef.current
      );
      marker.setLngLat([e.lngLat.lng, e.lngLat.lat]);
      onChangeRef.current(Number(outLng.toFixed(6)), Number(outLat.toFixed(6)));
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      marker.remove();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Switch basemap in-place (keep current viewport, align CRS shift when switching AMap <-> OSM)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || basemapRef.current === basemap) return;
    const prevCrs = BASEMAPS[basemapRef.current].crs;
    const nextCrs = BASEMAPS[basemap].crs;
    basemapRef.current = basemap;
    if (prevCrs !== nextCrs) {
      const c = map.getCenter();
      const [alignedLng, alignedLat] = toMapCoord(c.lng, c.lat, prevCrs, nextCrs);
      map.jumpTo({ center: [alignedLng, alignedLat], zoom: map.getZoom() });
    }
    map.setStyle(buildStyle(basemap));
  }, [basemap]);

  // Sync external lng/lat changes to marker (only fly when lng/lat itself changed, not on basemap switch)
  const prevCoordRef = useRef<string>('');
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker || !Number.isFinite(lng) || !Number.isFinite(lat)) return;
    const [mLng, mLat] = toMapCoord(lng, lat, crs, BASEMAPS[basemap].crs);
    marker.setLngLat([mLng, mLat]);
    const coordKey = `${lng},${lat}`;
    if (prevCoordRef.current && prevCoordRef.current !== coordKey) {
      const currentCenter = map.getCenter();
      const dist = Math.hypot(currentCenter.lng - mLng, currentCenter.lat - mLat);
      if (dist > 0.002) {
        map.flyTo({ center: [mLng, mLat], zoom: Math.max(map.getZoom(), 12.5), duration: 450 });
      }
    }
    prevCoordRef.current = coordKey;
  }, [lng, lat, crs, basemap]);

  // Render live heading cone on editor picker marker
  useEffect(() => {
    const host = coneHostRef.current;
    if (!host) return;
    host.innerHTML = '';
    if (typeof heading === 'number' && Number.isFinite(heading)) {
      host.appendChild(createHeadingConeElement(heading, true));
    }
  }, [heading]);

  return (
    <div className={`relative w-full overflow-hidden bg-stone-100 ${className}`}>
      <div ref={containerRef} className="w-full h-full" />

      <div className="absolute bottom-2.5 left-2.5 z-10 px-2 py-0.5 rounded bg-black/55 text-white/90 text-[10px] backdrop-blur-xs pointer-events-none">
        当前底图坐标系: {BASEMAPS[basemap].crs} · 点击或拖动圆点精确定位
      </div>

      <div className="absolute top-2.5 right-2.5 z-10 flex items-center p-0.5 rounded-lg bg-white/92 backdrop-blur border border-stone-200/80 shadow-xs">
        {(Object.keys(BASEMAPS) as BasemapId[]).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => onBasemapChange(id)}
            className={`px-2 py-1 rounded-md text-[11px] font-medium transition ${
              basemap === id ? 'bg-stone-900 text-white' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            {BASEMAPS[id].label}
          </button>
        ))}
      </div>
    </div>
  );
}
