import { useState } from 'react';
import {
  Check,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  Maximize2,
  MapPin,
  PencilLine,
  Tag,
  X,
} from 'lucide-react';
import { getCategoryMeta } from '../../config/categories.config';
import { BASEMAPS } from '../../config/map.config';
import { useMapStore } from '../../store/useMapStore';
import { toMapCoord } from '../../utils/coord';
import { formatHeading } from '../../utils/heading';
import { SafeImage } from '../common/SafeImage';

export function PoiDrawer() {
  const pois = useMapStore((s) => s.pois);
  const crs = useMapStore((s) => s.crs);
  const basemap = useMapStore((s) => s.basemap);
  const activePoiId = useMapStore((s) => s.activePoiId);
  const setActivePoiId = useMapStore((s) => s.setActivePoiId);
  const setAppMode = useMapStore((s) => s.setAppMode);
  const openLightbox = useMapStore((s) => s.openLightbox);

  const [copied, setCopied] = useState(false);

  const poi = pois.find((p) => p.id === activePoiId);
  if (!poi) return null;

  const cat = getCategoryMeta(poi.category);
  const activeCrs = BASEMAPS[basemap].crs;
  const [displayLng, displayLat] = toMapCoord(poi.lng, poi.lat, crs, activeCrs);

  const handleCopyCoord = async () => {
    const text = `${displayLng.toFixed(6)}, ${displayLat.toFixed(6)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <aside className="fixed inset-x-0 bottom-0 h-[62dvh] rounded-t-2xl z-30 md:static md:w-[400px] md:h-full md:rounded-none md:z-20 shrink-0 bg-white border-t md:border-t-0 md:border-l border-stone-200/90 flex flex-col shadow-2xl md:shadow-xl">
      {/* Mobile drag indicator */}
      <div className="pt-2 pb-0.5 flex justify-center md:hidden">
        <div className="w-10 h-1 rounded-full bg-stone-300" />
      </div>

      {/* Header */}
      <div className="px-4 md:px-5 pt-2.5 md:pt-4 pb-3 border-b border-stone-100 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${cat.bgClass} ${cat.textClass} ${cat.borderClass}`}
            >
              {cat.label}
            </span>
            <span className="text-xs text-stone-500">{poi.city}</span>
            {poi.day ? (
              <span className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 text-[11px] font-mono">
                Day {poi.day}
              </span>
            ) : null}
          </div>
          <h2 className="mt-1.5 text-lg font-semibold text-stone-900 leading-snug">
            {poi.name}
          </h2>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {import.meta.env.DEV && (
            <button
              type="button"
              onClick={() => setAppMode('editor')}
              title="在编辑器中修改此点位"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-100 transition"
            >
              <PencilLine className="w-3.5 h-3.5" />
              编辑
            </button>
          )}
          <button
            type="button"
            onClick={() => setActivePoiId(null)}
            title="关闭详情"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {/* Metadata block */}
        <div className="space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-stone-50 border border-stone-200/70">
            <div className="flex items-center gap-1.5 text-stone-600 font-mono">
              <MapPin className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              <span>
                {displayLng.toFixed(6)}, {displayLat.toFixed(6)}
              </span>
              <span className="text-[10px] text-stone-400">({activeCrs})</span>
            </div>
            <button
              type="button"
              onClick={handleCopyCoord}
              className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] text-stone-600 hover:text-stone-900 hover:bg-stone-200/70 transition"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-teal-700" />
                  已复制
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  复制
                </>
              )}
            </button>
          </div>

          {typeof poi.heading === 'number' && Number.isFinite(poi.heading) && (
            <div className="flex items-center gap-2 text-stone-600">
              <Compass className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              <span>拍摄朝向：{formatHeading(poi.heading)}（地图 15 级以上显示扇形）</span>
            </div>
          )}

          {poi.bestTime && (
            <div className="flex items-start gap-2 text-stone-600 leading-relaxed">
              <Clock className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" />
              <span>{poi.bestTime}</span>
            </div>
          )}

          {poi.summary && (
            <p className="text-[13px] text-stone-700 leading-relaxed">{poi.summary}</p>
          )}

          {poi.tags && poi.tags.length > 0 && (
            <div className="flex items-center flex-wrap gap-1.5 pt-1">
              <Tag className="w-3 h-3 text-stone-400 mr-0.5" />
              {poi.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 text-[11px]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Photo Gallery */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              关联照片 ({poi.photos.length})
            </h3>
            <span className="text-[11px] text-stone-400">点击查看大图</span>
          </div>

          {poi.photos.length === 0 ? (
            <div className="py-10 rounded-xl border border-dashed border-stone-200 text-center text-xs text-stone-400">
              暂无照片，可在 pois.json 的 photos 字段中添加
            </div>
          ) : (
            <div className="space-y-3">
              {poi.photos.map((photo, idx) => (
                <figure
                  key={`${photo.url}-${idx}`}
                  className="group rounded-xl overflow-hidden border border-stone-200/80 bg-stone-50"
                >
                  <button
                    type="button"
                    onClick={() => openLightbox(poi.id, idx)}
                    className="relative block w-full overflow-hidden bg-stone-200 focus:outline-none"
                  >
                    <SafeImage
                      src={photo.url}
                      alt={photo.caption || `${poi.name} 照片 ${idx + 1}`}
                      className="w-full aspect-[4/3] object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-black/55 text-white opacity-0 group-hover:opacity-100 transition">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  </button>

                  {(photo.caption || photo.source) && (
                    <figcaption className="px-3 py-2 space-y-0.5">
                      {photo.caption && (
                        <p className="text-xs text-stone-700 leading-relaxed">
                          {photo.caption}
                        </p>
                      )}
                      {photo.source && (
                        <div className="text-[11px] text-stone-400 flex items-center gap-1">
                          <span>来源:</span>
                          {/^https?:\/\//i.test(photo.source) ? (
                            <a
                              href={photo.source}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-0.5 text-teal-700 hover:underline truncate"
                            >
                              原链接
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="truncate">{photo.source}</span>
                          )}
                        </div>
                      )}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
