import React, {useState} from 'react';
import {Compass} from 'lucide-react';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
}

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  alt,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#E8ECE7] text-[#101D35] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Compass className="w-6 h-6 text-[#087F75] mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-[#101D35] line-clamp-2 max-w-[20ch]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
};
