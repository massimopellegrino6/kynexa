import React from 'react';

interface TopographicPatternProps {
  className?: string;
  position?: 'top-right' | 'bottom-right' | 'top-left' | 'full';
  variant?: 'warm' | 'dark';
}

export const TopographicPattern: React.FC<TopographicPatternProps> = ({
  className = '',
  position = 'top-right',
  variant = 'warm',
}) => {
  const strokeColor = variant === 'dark' ? '#FFB347' : '#D97B29';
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
        <g stroke={strokeColor} strokeWidth="1" opacity="0.22">
          <path d="M90 -10 C160 40, 210 105, 310 110 C380 114, 425 75, 475 95" />
          <path d="M135 -12 C195 36, 235 84, 325 88 C392 91, 432 58, 475 72" />
          <path d="M180 -12 C230 30, 265 65, 342 68 C400 70, 438 42, 475 50" />
          <path d="M225 -10 C268 25, 298 46, 360 48 C408 50, 442 28, 475 30" />
          <path d="M40 -8 C125 58, 185 138, 295 142 C372 145, 420 106, 475 126" />
          <path d="M-10 8 C90 82, 165 174, 285 178 C365 180, 415 142, 475 162" opacity="0.7" />
        </g>
      </svg>
    </div>
  );
};
