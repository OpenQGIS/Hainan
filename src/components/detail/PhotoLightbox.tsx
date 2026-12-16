import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import { useMapStore } from '../../store/useMapStore';
import { SafeImage } from '../common/SafeImage';

export function PhotoLightbox() {
  const pois = useMapStore((s) => s.pois);
  const lightbox = useMapStore((s) => s.lightbox);
  const openLightbox = useMapStore((s) => s.openLightbox);
  const closeLightbox = useMapStore((s) => s.closeLightbox);

  const poi = lightbox ? pois.find((p) => p.id === lightbox.poiId) : null;
  const photos = poi?.photos ?? [];
  const currentIdx = lightbox?.photoIndex ?? 0;
  const photo = photos[currentIdx];

  useEffect(() => {
    if (!lightbox || !poi || photos.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeLightbox();
      } else if (e.key === 'ArrowLeft') {
        openLightbox(poi.id, (currentIdx - 1 + photos.length) % photos.length);
      } else if (e.key === 'ArrowRight') {
        openLightbox(poi.id, (currentIdx + 1) % photos.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightbox, poi, photos.length, currentIdx, openLightbox, closeLightbox]);

  if (!lightbox || !poi || !photo) return null;

  const hasMultiple = photos.length > 1;
  const goPrev = () => openLightbox(poi.id, (currentIdx - 1 + photos.length) % photos.length);
  const goNext = () => openLightbox(poi.id, (currentIdx + 1) % photos.length);

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/92 backdrop-blur-sm flex flex-col items-center justify-center p-6"
      onClick={closeLightbox}
    >
      {/* Top Bar */}
      <div
        className="w-full max-w-5xl flex items-center justify-between text-stone-200 mb-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium">{poi.name}</span>
          <span className="text-xs font-mono text-stone-400">
            {currentIdx + 1} / {photos.length}
          </span>
        </div>
        <button
          type="button"
          onClick={closeLightbox}
          className="p-2 rounded-lg text-stone-300 hover:text-white hover:bg-white/10 transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Image Stage */}
      <div
        className="relative flex-1 w-full max-w-5xl flex items-center justify-center min-h-0"
        onClick={(e) => e.stopPropagation()}
      >
        {hasMultiple && (
          <button
            type="button"
            onClick={goPrev}
            className="absolute left-0 z-10 p-2.5 rounded-full bg-black/50 text-white hover:bg-black/80 transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <SafeImage
          src={photo.url}
          alt={photo.caption || poi.name}
          className="max-h-full max-w-full object-contain rounded-lg shadow-2xl"
        />

        {hasMultiple && (
          <button
            type="button"
            onClick={goNext}
            className="absolute right-0 z-10 p-2.5 rounded-full bg-black/50 text-white hover:bg-black/80 transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Caption */}
      {(photo.caption || photo.source) && (
        <div
          className="mt-4 max-w-3xl text-center space-y-1"
          onClick={(e) => e.stopPropagation()}
        >
          {photo.caption && <p className="text-sm text-stone-100">{photo.caption}</p>}
          {photo.source && (
            <p className="text-xs text-stone-400 inline-flex items-center gap-1">
              <span>来源:</span>
              {/^https?:\/\//i.test(photo.source) ? (
                <a
                  href={photo.source}
                  target="_blank"
                  rel="noreferrer"
                  className="text-teal-300 hover:underline inline-flex items-center gap-0.5"
                >
                  原链接
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <span>{photo.source}</span>
              )}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
