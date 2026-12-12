import React from 'react';

interface BrandMarkProps {
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({className = ''}) => {
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Two converging geometric paths forming the K in petrolio #087F75 */}
        <path
          d="M4.5 3.5V20.5M4.5 12L18.5 3.5"
          stroke="#087F75"
          strokeWidth="2.8"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path
          d="M10.5 8.5L19 20.5"
          stroke="#087F75"
          strokeWidth="2.8"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <rect x="3.1" y="10.6" width="2.8" height="2.8" fill="#101D35" />
      </svg>
      <span
        className="text-[20px] leading-none font-extrabold tracking-tight text-[#101D35]"
        style={{fontFamily: "'Manrope', sans-serif", fontWeight: 800}}
      >
        Kynexa
      </span>
    </span>
  );
};
