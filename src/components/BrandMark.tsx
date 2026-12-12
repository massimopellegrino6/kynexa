import React from 'react';

interface BrandMarkProps {
  className?: string;
  variant?: 'dark' | 'light';
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  className = '',
  variant = 'dark',
}) => {
  const isLight = variant === 'light';
  const strokePrimary = isLight ? '#FCF7EF' : '#21160F';
  const strokeAccent = isLight ? '#FFB563' : '#A74717';
  const textClass = isLight ? 'text-[#FCF7EF]' : 'text-[#21160F]';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Two converging paths forming the geometric K */}
        <path
          d="M4.5 3.5V20.5M4.5 12L18.5 3.5"
          stroke={strokePrimary}
          strokeWidth="2.8"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path
          d="M10.5 10L19 20.5"
          stroke={strokeAccent}
          strokeWidth="2.8"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <circle cx="4.5" cy="12" r="2" fill={strokeAccent} />
      </svg>
      <span
        className={`text-[21px] leading-none font-extrabold tracking-tight ${textClass}`}
        style={{fontFamily: "'Manrope', sans-serif", fontWeight: 800}}
      >
        Kynexa
      </span>
    </span>
  );
};
