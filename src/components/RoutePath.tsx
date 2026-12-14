import React from 'react';

interface RoutePathProps {
  className?: string;
  showNodes?: boolean;
  nodes?: string[];
  variant?: 'hero' | 'territory';
}

export const RoutePath: React.FC<RoutePathProps> = ({
  className = '',
  showNodes = false,
  nodes = ['Bologna', 'Modena', 'Parigi', 'Chicago'],
  variant = 'hero',
}) => {
  if (variant === 'hero') {
    return (
      <div
        className={`pointer-events-none select-none ${className}`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1200 220"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          className="w-full h-full"
        >
          <defs>
            <linearGradient id="kynexaHeroRouteGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFB347" stopOpacity="0.15" />
              <stop offset="35%" stopColor="#FFB347" stopOpacity="0.85" />
              <stop offset="75%" stopColor="#FFD28E" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#FFB347" stopOpacity="0.1" />
            </linearGradient>
            <filter id="kynexaRouteGlow" x="-10%" y="-25%" width="120%" height="150%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <path
            d="M40 210 C190 198, 305 165, 420 122 C495 94, 520 74, 595 48 C655 27, 735 28, 820 38"
            stroke="url(#kynexaHeroRouteGrad)"
            strokeWidth="2.4"
            strokeLinecap="round"
            filter="url(#kynexaRouteGlow)"
            className="animate-trail-path"
          />
          <circle
            cx="420"
            cy="122"
            r="3.2"
            fill="#FFE2B3"
            className="animate-trail-node-2"
          />
          <circle
            cx="595"
            cy="48"
            r="4"
            fill="#FFB347"
            className="animate-trail-node-3"
          />
        </svg>
      </div>
    );
  }

  const coords = [
    {x: 150, y: 185, label: nodes[0] || 'Bologna', align: 'top'},
    {x: 410, y: 122, label: nodes[1] || 'Modena', align: 'bottom'},
    {x: 730, y: 138, label: nodes[2] || 'Parigi', align: 'top'},
    {x: 1020, y: 74, label: nodes[3] || 'Chicago', align: 'top'},
  ];

  return (
    <div
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1200 240"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
      >
        <defs>
          <linearGradient id="kynexaTerrRouteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFB347" stopOpacity="0.25" />
            <stop offset="30%" stopColor="#FFB347" stopOpacity="0.95" />
            <stop offset="75%" stopColor="#FFD89B" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#FFB347" stopOpacity="0.3" />
          </linearGradient>
          <filter id="kynexaTerrGlow" x="-10%" y="-25%" width="120%" height="150%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <path
          d="M40 205 C110 200, 130 192, 150 185 C265 150, 315 128, 410 122 C520 116, 610 156, 730 138 C850 120, 930 88, 1020 74 C1085 64, 1135 58, 1175 56"
          stroke="url(#kynexaTerrRouteGrad)"
          strokeWidth="2.5"
          strokeLinecap="round"
          filter="url(#kynexaTerrGlow)"
          className="animate-trail-path"
        />

        {showNodes &&
          coords.map((pt, idx) => (
            <g key={pt.label} className={`animate-trail-node-${idx + 1}`}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r="11"
                fill="#FFB347"
                fillOpacity="0.22"
                className="animate-waypoint-halo"
              />
              <circle cx={pt.x} cy={pt.y} r="4.5" fill="#FFFCF7" stroke="#FFB347" strokeWidth="2.5" />
              <text
                x={pt.x}
                y={pt.align === 'top' ? pt.y - 16 : pt.y + 24}
                textAnchor="middle"
                fill="#FFFCF7"
                fontSize="13"
                fontWeight="700"
                fontFamily="Plus Jakarta Sans, Manrope, sans-serif"
                letterSpacing="0.02em"
              >
                {pt.label}
              </text>
            </g>
          ))}
      </svg>
    </div>
  );
};
