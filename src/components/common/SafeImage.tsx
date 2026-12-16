import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { resolvePhotoUrl } from '../../utils/dataLoader';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function SafeImage({ src, alt, className = '' }: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const resolved = resolvePhotoUrl(src);

  if (!resolved || failed) {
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
      src={resolved}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
