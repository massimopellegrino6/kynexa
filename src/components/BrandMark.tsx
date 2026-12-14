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
  const strokeAccent = isLight ? '#FFB347' : '#C25E04';
  const textClass = isLight
    ? 'text-[#FFFCF7] drop-shadow-[0_1px_8px_rgba(16,10,6,0.42)]'
    : 'text-[#241A15]';

  return (
    <span
      className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}
    >
      {/* +14% refined scale linear dog-profile & horizon mark */}
      <svg
        width="37"
        height="25"
        viewBox="0 0 36 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`shrink-0 ${
          isLight ? 'drop-shadow-[0_1px_6px_rgba(16,10,6,0.35)]' : ''
        }`}
      >
        <path
          d="M2.5 16.5C5.2 15.2 8.1 13.9 10.6 11.4C12.1 9.9 13.7 5.2 16.2 4.3C17.6 3.8 18.8 5.4 18.8 7.6C18.8 8.3 18.6 9.1 18.3 9.7C20.4 9.1 22.8 8.9 25.1 9.6C27.4 10.3 29.8 12.6 32.5 16.8"
          stroke={strokeAccent}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9.4 12.5C11.1 14.3 13.6 15.6 16.4 15.7C19.6 15.8 22.4 14.4 25.4 15.3"
          stroke={strokeAccent}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M14.2 6.8C13.6 8.3 13.2 9.8 13.5 11.2"
          stroke={strokeAccent}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`text-[23px] sm:text-[24px] leading-none font-extrabold tracking-[-0.03em] ${textClass}`}
        style={{
          fontFamily: "'Plus Jakarta Sans', 'Manrope', sans-serif",
          fontWeight: 800,
        }}
      >
        Kynexa
      </span>
    </span>
  );
};
