import React from 'react';

interface BrandMarkProps {
  className?: string;
  variant?: 'dark' | 'light' | 'mono';
  iconOnly?: boolean;
}

/**
 * KineXa Canine Motion Wordmark & Standalone App Symbol.
 * - `dark` (Primary): Midnight (#171D26) letters + Electric Orange (#FF6B35) & Soft Lime (#D5E86C) Canine X.
 * - `light` (Inverse): Porcelain (#F8F8F4) letters + Electric Orange (#FF6B35) & Soft Lime (#D5E86C) Canine X.
 * - `mono`: Single solid ink (Midnight #171D26 via currentColor) keeping the canine silhouette crisp without color.
 */
export const CanineXSymbol: React.FC<{
  className?: string;
  mono?: boolean;
  innerDetailFill?: string;
}> = ({className = 'w-8 h-7', mono = false, innerDetailFill = '#F8F8F4'}) => {
  const primaryColor = mono ? 'currentColor' : '#FF6B35';
  const secondaryColor = mono ? 'currentColor' : '#D5E86C';

  return (
    <svg
      viewBox="0 0 64 46"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Upper-left sweeping wing feeding into the crossing */}
      <path
        d="M9.5 11.2 C16.5 10.6 22.8 13.6 27.6 19.6 L22.2 25.1 C18.2 19.6 14.3 15.8 7.5 13.6 C6.7 13.3 7.2 11.4 9.5 11.2 Z"
        fill={primaryColor}
      />

      {/* Lower-right Soft Lime branch descending cleanly away from 'a' */}
      <path
        d="M28.4 25.4 L34.6 19.8 C38.8 25.2 43.2 31.8 49.4 38.2 C50.5 39.3 49.8 41 48.2 41 L40.6 41 C36.2 41 33.4 36.2 28.4 25.4 Z"
        fill={secondaryColor}
      />

      {/* Main ascending Canine Motion stroke + integrated right-facing dog profile */}
      <path
        d="M5.8 41.2 C13.2 35.4 20.4 27.4 28.2 17.6 C33.2 11.4 37.8 5.6 42.4 2.4 C43.6 1.6 45.2 2.4 44.8 4.1 C44.4 5.6 43.8 6.8 43.4 7.7 C46.4 6.9 49.4 7.5 51.8 9.2 C53.8 10.6 56.2 11.1 58.3 11.6 C59.8 12.0 60.2 13.8 58.9 15.1 C57.2 16.9 55.2 17.8 52.8 18.0 C49.4 18.2 46.8 18.2 43.8 19.6 C41.6 20.6 39.2 22.8 36.8 25.4 C29.8 33.0 23.6 38.4 16.8 41.2 Z"
        fill={primaryColor}
      />

      {/* Clean cutout defining the ear & muzzle line without cluttering small sizes */}
      <path
        d="M41.4 11.8 C43.2 9.4 45.8 8.7 48.6 9.6 C50.4 10.2 52.4 11.5 54.6 12.1 C51.6 12.4 49.2 11.4 47.0 11.1 C44.8 10.8 43.0 11.3 41.4 11.8 Z"
        fill={innerDetailFill}
        opacity={mono ? 0.85 : 0.96}
      />
    </svg>
  );
};

export const BrandMark: React.FC<BrandMarkProps> = ({
  className = '',
  variant = 'dark',
  iconOnly = false,
}) => {
  const isLight = variant === 'light';
  const isMono = variant === 'mono';

  if (iconOnly) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-[10px] ${
          isLight ? 'bg-[#171D26] border border-[#252D38]' : 'bg-[#171D26]'
        } p-1.5 shrink-0 ${className}`}
      >
        <CanineXSymbol className="w-6 h-5" innerDetailFill="#171D26" />
        <span className="sr-only">KineXa</span>
      </span>
    );
  }

  const textColor = isLight
    ? 'text-[#F8F8F4]'
    : 'text-[#171D26]';

  const detailCutout = isLight ? '#171D26' : '#F8F8F4';

  return (
    <span
      className={`inline-flex items-baseline whitespace-nowrap shrink-0 select-none ${textColor} ${className}`}
    >
      <span
        className="text-[23px] sm:text-[25px] leading-none font-bold tracking-[-0.045em]"
        style={{fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700}}
      >
        Kine
      </span>
      <span className="relative inline-flex items-center -mx-[3px] translate-y-[2.5px]">
        <CanineXSymbol
          className="w-[34px] h-[25px] sm:w-[37px] sm:h-[27px]"
          mono={isMono}
          innerDetailFill={detailCutout}
        />
      </span>
      <span
        className="text-[23px] sm:text-[25px] leading-none font-bold tracking-[-0.04em] pl-[1px]"
        style={{fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700}}
      >
        a
      </span>
    </span>
  );
};
