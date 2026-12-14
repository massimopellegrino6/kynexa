import React, {useEffect, useState} from 'react';
import {Compass} from 'lucide-react';
import imageVariantsRaw from '../data/imageVariants.json';

interface ImageVariantInfo {
  width: number;
  height: number;
  webp800: string;
  webpFull: string;
  fullWidth: number;
}

const IMAGE_VARIANTS = imageVariantsRaw as Record<string, ImageVariantInfo>;

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
  decoding?: 'async' | 'sync' | 'auto';
  sizes?: string;
  width?: number;
  height?: number;
}

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  alt,
  className = '',
  loading = 'lazy',
  fetchPriority = 'auto',
  decoding,
  sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
  width,
  height,
}) => {
  const [failed, setFailed] = useState(false);

  // Reset error state whenever src changes
  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F3EBDD] text-[#241A15] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Compass className="w-6 h-6 text-[#C25E04] mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-[#241A15] line-clamp-2 max-w-[20ch]">
          {alt}
        </span>
      </div>
    );
  }

  const variant = IMAGE_VARIANTS[src];
  const resolvedWidth = width ?? variant?.width;
  const resolvedHeight = height ?? variant?.height;
  const resolvedDecoding =
    decoding ?? (fetchPriority === 'high' ? 'sync' : 'async');

  if (variant) {
    const srcSet = `${variant.webp800} 800w, ${variant.webpFull} ${variant.fullWidth}w`;
    return (
      <picture className="contents">
        <source type="image/webp" srcSet={srcSet} sizes={sizes} />
        <img
          src={src}
          alt={alt}
          width={resolvedWidth}
          height={resolvedHeight}
          sizes={sizes}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={className}
          loading={loading}
          decoding={resolvedDecoding}
          fetchPriority={fetchPriority}
        />
      </picture>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={resolvedWidth}
      height={resolvedHeight}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading={loading}
      decoding={resolvedDecoding}
      fetchPriority={fetchPriority}
    />
  );
};
