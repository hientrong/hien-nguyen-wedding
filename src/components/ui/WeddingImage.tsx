import { useState } from 'react';
import { ImageIcon } from 'lucide-react';
import { resolveAssetUrl } from '../../services/imagePreloadService';

interface WeddingImageProps {
  src: string;
  alt: string;
  hint?: string;
  className?: string;
  loading?: 'eager' | 'lazy';
}

export function WeddingImage({
  src,
  alt,
  hint,
  className = '',
  loading = 'lazy',
}: WeddingImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-paper p-6 text-center text-mocha ${className}`}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-champagne/40 bg-ivory text-champagne">
          <ImageIcon className="h-5 w-5" />
        </div>
        <p className="mt-3 font-serif text-sm text-charcoal">{alt}</p>
        {hint && <p className="mt-1 text-xs text-mocha/80">{hint}</p>}
      </div>
    );
  }

  return (
    <img
      src={resolveAssetUrl(src)}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
