import { useEffect, useMemo, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { BASEMAPS, DEFAULT_VIEW } from '../../config/map.config';
import { getCategoryMeta } from '../../config/categories.config';
import { filterPois, useMapStore } from '../../store/useMapStore';
import { toMapCoord } from '../../utils/coord';
import { resolvePhotoUrl, resolveThumbUrl } from '../../utils/dataLoader';
import { createHeadingConeElement } from '../../utils/heading';
import { loadViewPrefs, saveViewPrefs } from '../../utils/viewPrefs';
import type { BasemapId } from '../../types/poi';

const HEADING_MIN_ZOOM = 15;

function buildBasemapStyle(basemapId: BasemapId): maplibregl.StyleSpecification {
  const cfg = BASEMAPS[basemapId];
  const sources: maplibregl.StyleSpecification['sources'] = {
    base: {
      type: 'raster',
      tiles: cfg.tiles,
      tileSize: 256,
      maxzoom: cfg.maxzoom,
      attribution: cfg.attribution,
    },
  };
  const layers: maplibregl.LayerSpecification[] = [
    {
      id: 'base-layer',
      type: 'raster',
      source: 'base',
      minzoom: 0,
      maxzoom: 22,
    },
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

  return {
    version: 8,
    sources,
    layers,
  };
}

export function MapCanvas() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const basemap = useMapStore((s) => s.basemap);
  const basemapRef = useRef<BasemapId>(basemap);

  const pois = useMapStore((s) => s.pois);
  const crs = useMapStore((s) => s.crs);
  const searchQuery = useMapStore((s) => s.searchQuery);
  const selectedCity = useMapStore((s) => s.selectedCity);
  const selectedCategory = useMapStore((s) => s.selectedCategory);
  const activePoiId = useMapStore((s) => s.activePoiId);
  const markerMode = useMapStore((s) => s.markerMode);
  const fitBoundsTrigger = useMapStore((s) => s.fitBoundsTrigger);
  const setActivePoiId = useMapStore((s) => s.setActivePoiId);

  const poisRef = useRef(pois);
  const crsRef = useRef(crs);
  const activePoiIdRef = useRef(activePoiId);
  poisRef.current = pois;
  crsRef.current = crs;
  activePoiIdRef.current = activePoiId;

  const filteredPois = useMemo(
    () => filterPois(pois, searchQuery, selectedCity, selectedCategory),
    [pois, searchQuery, selectedCity, selectedCategory]
  );

  // Initialize MapLibre instance
  useEffect(() => {
    if (!containerRef.current) return;
    const savedCamera = loadViewPrefs().camera;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: buildBasemapStyle(basemapRef.current),
      center: savedCamera?.center ?? DEFAULT_VIEW.center,
      zoom: savedCamera?.zoom ?? DEFAULT_VIEW.zoom,
      minZoom: DEFAULT_VIEW.minZoom,
      maxZoom: DEFAULT_VIEW.maxZoom,
      attributionControl: { compact: true },
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

    const syncHeadingVisibility = () => {
      const showHeading = map.getZoom() >= HEADING_MIN_ZOOM;
      markersRef.current.forEach((marker) => {
        const root = marker.getElement();
        const cone = root.querySelector<HTMLElement>('[data-heading-cone="true"]');
        if (cone) {
          cone.style.opacity = showHeading ? '1' : '0';
        }
        const photoBubble = root.querySelector<HTMLElement>('[data-hide-on-heading="true"]');
        if (photoBubble) {
          photoBubble.style.opacity = showHeading ? '0' : '1';
          photoBubble.style.pointerEvents = showHeading ? 'none' : 'auto';
        }
      });
    };

    const handleMoveEnd = () => {
      const c = map.getCenter();
      saveViewPrefs({
        camera: {
          center: [Number(c.lng.toFixed(6)), Number(c.lat.toFixed(6))],
          zoom: Number(map.getZoom().toFixed(2)),
        },
      });

      // Deselect active POI if it is no longer inside the current viewport
      const currentActiveId = activePoiIdRef.current;
      if (currentActiveId) {
        const activePoi = poisRef.current.find((p) => p.id === currentActiveId);
        if (activePoi) {
          const targetCrs = BASEMAPS[basemapRef.current].crs;
          const [lng, lat] = toMapCoord(activePoi.lng, activePoi.lat, crsRef.current, targetCrs);
          if (!map.getBounds().contains([lng, lat])) {
            setActivePoiId(null);
          }
        }
      }
    };

    map.on('zoom', syncHeadingVisibility);
    map.on('moveend', handleMoveEnd);
    mapRef.current = map;

    return () => {
      map.off('zoom', syncHeadingVisibility);
      map.off('moveend', handleMoveEnd);
      markersRef.current.forEach((m) => m.remove());
      markersRef.current.clear();
      map.remove();
      mapRef.current = null;
    };
  }, [setActivePoiId]);

  // Switch basemap in-place (keep current viewport, only align CRS shift if switching AMap <-> OSM)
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
    map.setStyle(buildBasemapStyle(basemap));
  }, [basemap]);

  // Render markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    const targetCrs = BASEMAPS[basemap].crs;

    filteredPois.forEach((poi) => {
      const [lng, lat] = toMapCoord(poi.lng, poi.lat, crs, targetCrs);
      const isActive = poi.id === activePoiId;
      const catMeta = getCategoryMeta(poi.category);
      const rawCover = poi.photos[0]?.url || '';
      const coverThumbUrl = rawCover ? resolveThumbUrl(rawCover) : '';
      const coverOrigUrl = rawCover ? resolvePhotoUrl(rawCover) : '';

      // Outer container MUST stay transform/transition-free so MapLibre's positioning never jitters
      const el = document.createElement('div');
      el.className = 'relative w-0 h-0 select-none';
      el.style.zIndex = isActive ? '30' : '10';

      const hasHeading = typeof poi.heading === 'number' && Number.isFinite(poi.heading);
      const showHeadingNow = hasHeading && map.getZoom() >= HEADING_MIN_ZOOM;

      if (hasHeading) {
        const cone = createHeadingConeElement(poi.heading!, showHeadingNow);
        el.appendChild(cone);
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.title = poi.name;
      btn.className =
        'group absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center focus:outline-none cursor-pointer';

      if (markerMode === 'photo' && coverThumbUrl) {
        // Bubble floats cleanly above the exact (0,0) coordinate anchor
        const bubbleWrap = document.createElement('div');
        bubbleWrap.className = `absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center origin-bottom transition-all duration-200 ${
          isActive ? 'scale-110' : 'group-hover:scale-105'
        }`;
        if (hasHeading) {
          bubbleWrap.dataset.hideOnHeading = 'true';
          bubbleWrap.style.opacity = showHeadingNow ? '0' : '1';
          bubbleWrap.style.pointerEvents = showHeadingNow ? 'none' : 'auto';
        }

        const frame = document.createElement('div');
        frame.className = `relative z-10 w-14 h-14 rounded-xl overflow-hidden bg-white p-0.5 shadow-lg ${
          isActive
            ? 'ring-2 ring-teal-600 shadow-teal-900/25'
            : 'ring-1 ring-black/15 group-hover:ring-teal-500'
        }`;

        const img = document.createElement('img');
        img.src = coverThumbUrl;
        img.alt = poi.name;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.onerror = () => {
          if (img.src !== coverOrigUrl && coverOrigUrl) {
            img.src = coverOrigUrl;
          }
        };
        img.className = 'w-full h-full object-cover rounded-[10px] bg-stone-200';
        frame.appendChild(img);

        if (poi.photos.length > 1) {
          const badge = document.createElement('span');
          badge.className =
            'absolute top-1 right-1 px-1.5 rounded-full bg-black/65 text-white text-[10px] font-medium leading-4';
          badge.textContent = String(poi.photos.length);
          frame.appendChild(badge);
        }

        const pointer = document.createElement('div');
        pointer.className = `relative z-0 w-2.5 h-2.5 -mt-1.5 rotate-45 shadow-sm ${
          isActive ? 'bg-teal-600' : 'bg-white'
        }`;

        bubbleWrap.appendChild(frame);
        bubbleWrap.appendChild(pointer);

        // Exact coordinate anchor dot pinned at (0,0)
        const anchorDot = document.createElement('div');
        anchorDot.className = `w-3 h-3 rounded-full border-2 border-white shadow ${
          isActive ? 'bg-teal-600 ring-4 ring-teal-500/30' : 'bg-stone-800'
        }`;

        // Label sits below the anchor dot
        const label = document.createElement('span');
        label.className = `absolute top-3 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap shadow-sm border ${
          isActive
            ? 'bg-teal-700 text-white border-teal-700'
            : 'bg-white/95 text-stone-800 border-stone-200/80'
        }`;
        label.textContent = poi.name;

        btn.appendChild(bubbleWrap);
        btn.appendChild(anchorDot);
        btn.appendChild(label);
      } else {
        const dot = document.createElement('div');
        dot.className = `w-5 h-5 rounded-full border-2 border-white shadow-md flex items-center justify-center transition-transform duration-150 ${
          isActive ? 'scale-125 ring-4 ring-teal-500/35' : 'group-hover:scale-110'
        }`;
        dot.style.backgroundColor = catMeta.color;

        const inner = document.createElement('div');
        inner.className = 'w-1.5 h-1.5 rounded-full bg-white';
        dot.appendChild(inner);

        const label = document.createElement('span');
        label.className = `absolute top-4 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap shadow-sm border ${
          isActive
            ? 'bg-stone-900 text-white border-stone-900'
            : 'bg-white/95 text-stone-800 border-stone-200/80'
        }`;
        label.textContent = poi.name;

        btn.appendChild(dot);
        btn.appendChild(label);
      }

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        setActivePoiId(poi.id);
      });

      el.appendChild(btn);

      const marker = new maplibregl.Marker({
        element: el,
        anchor: 'center',
      })
        .setLngLat([lng, lat])
        .addTo(map);

      markersRef.current.set(poi.id, marker);
    });
  }, [filteredPois, activePoiId, basemap, crs, markerMode, setActivePoiId]);

  // Fly to active POI ONLY when activePoiId changes (never on basemap switch)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !activePoiId) return;
    const poi = poisRef.current.find((p) => p.id === activePoiId);
    if (!poi) return;
    const [lng, lat] = toMapCoord(poi.lng, poi.lat, crsRef.current, BASEMAPS[basemapRef.current].crs);
    map.flyTo({
      center: [lng, lat],
      zoom: Math.max(map.getZoom(), 11.5),
      duration: 750,
      essential: true,
    });
  }, [activePoiId]);

  // Fit bounds when requested
  useEffect(() => {
    const map = mapRef.current;
    if (!map || fitBoundsTrigger === 0) return;

    if (filteredPois.length === 0) {
      map.flyTo({ center: DEFAULT_VIEW.center, zoom: DEFAULT_VIEW.zoom, duration: 600 });
      return;
    }

    const targetCrs = BASEMAPS[basemap].crs;
    if (filteredPois.length === 1) {
      const [lng, lat] = toMapCoord(filteredPois[0].lng, filteredPois[0].lat, crs, targetCrs);
      map.flyTo({ center: [lng, lat], zoom: 12, duration: 600 });
      return;
    }

    const bounds = new maplibregl.LngLatBounds();
    filteredPois.forEach((poi) => {
      bounds.extend(toMapCoord(poi.lng, poi.lat, crs, targetCrs));
    });
    map.fitBounds(bounds, { padding: 90, maxZoom: 13, duration: 700 });
  }, [fitBoundsTrigger, filteredPois, crs, basemap]);

  return <div ref={containerRef} className="w-full h-full bg-stone-200" />;
}
