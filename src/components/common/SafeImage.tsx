import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { resolvePhotoUrl, resolveThumbUrl } from '../../utils/dataLoader';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  /** Use 320px WebP thumbnail when available, with automatic fallback to original */
  preferThumb?: boolean;
}

export function SafeImage({ src, alt, className = '', preferThumb = false }: SafeImageProps) {
  const thumbUrl = preferThumb ? resolveThumbUrl(src) : '';
  const origUrl = resolvePhotoUrl(src);
  const initialUrl = preferThumb && thumbUrl ? thumbUrl : origUrl;

  const [activeSrc, setActiveSrc] = useState(initialUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setActiveSrc(initialUrl);
    setFailed(false);
  }, [initialUrl]);

  if (!activeSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-stone-100 text-stone-400 p-3 text-center ${className}`}
      >
        <ImageOff className="w-5 h-5 mb-1 opacity-70" />
        <span className="text-[11px] leading-tight break-all max-w-full">
          图片加载失败
          {src ? `\n${src}` : ''}
        </span>
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => {
        if (activeSrc !== origUrl && origUrl) {
          setActiveSrc(origUrl);
        } else {
          setFailed(true);
        }
      }}
      className={className}
    />
  );
}
