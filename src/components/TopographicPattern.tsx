import React from 'react';

interface TopographicPatternProps {
  className?: string;
  position?: 'top-right' | 'bottom-right' | 'top-left' | 'full';
  variant?: 'warm' | 'dark';
}

/**
 * Canine Motion Connection Lines & KineXa Slash backdrop geometry.
 * Uses restrained Midnight/Slate lines on Porcelain/Mist and Orange/Lime accents on Midnight.
 */
export const TopographicPattern: React.FC<TopographicPatternProps> = ({
  className = '',
  position = 'top-right',
  variant = 'warm',
}) => {
  const isDark = variant === 'dark';
  const primaryStroke = isDark ? '#FF6B35' : '#626D7B';
  const secondaryStroke = isDark ? '#D5E86C' : '#963818';
  const positionClass =
    position === 'top-right'
      ? 'top-0 right-0 w-[340px] sm:w-[460px] h-[220px] sm:h-[280px]'
      : position === 'bottom-right'
      ? 'bottom-0 right-0 w-[320px] sm:w-[420px] h-[200px] sm:h-[260px]'
      : position === 'top-left'
      ? 'top-0 left-0 w-[320px] sm:w-[420px] h-[200px] sm:h-[260px]'
      : 'inset-0 w-full h-full';

  return (
    <div
      className={`pointer-events-none absolute overflow-hidden select-none ${positionClass} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 460 280"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
        className="w-full h-full"
      >
        {/* Connection Lines */}
        <g stroke={primaryStroke} strokeWidth="1.1" opacity={isDark ? 0.2 : 0.14}>
          <path d="M90 -10 C160 40, 210 105, 310 110 C380 114, 425 75, 475 95" />
          <path d="M135 -12 C195 36, 235 84, 325 88 C392 91, 432 58, 475 72" />
          <path d="M180 -12 C230 30, 265 65, 342 68 C400 70, 438 42, 475 50" />
          <path d="M40 -8 C125 58, 185 138, 295 142 C372 145, 420 106, 475 126" />
        </g>
        {/* Subtle KineXa Slash ascending geometry */}
        <path
          d="M275 265 L455 15"
          stroke={secondaryStroke}
          strokeWidth="1.5"
          opacity={isDark ? 0.24 : 0.12}
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};
