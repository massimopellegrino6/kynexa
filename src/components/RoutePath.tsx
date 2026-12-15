import React from 'react';

interface RoutePathProps {
  className?: string;
  showNodes?: boolean;
  nodes?: string[];
  variant?: 'hero' | 'hero-mobile' | 'territory';
}

const HeroDesktopRoute: React.FC<{className?: string}> = ({className = ''}) => (
  <div
    className={`pointer-events-none select-none ${className}`}
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 960 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="none"
      className="w-full h-full"
    >
      <defs>
        <linearGradient id="kynexaHeroTrailMain" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FF6B35" stopOpacity="0.16" />
          <stop offset="35%" stopColor="#FF6B35" stopOpacity="0.82" />
          <stop offset="72%" stopColor="#D5E86C" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#D5E86C" stopOpacity="0.08" />
        </linearGradient>
        <linearGradient id="kynexaHeroTrailFine" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FF6B35" stopOpacity="0.0" />
          <stop offset="50%" stopColor="#F8F8F4" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#F8F8F4" stopOpacity="0.0" />
        </linearGradient>
      </defs>

      {/* Canine Motion Flow Ribbon curve rising cleanly toward the horizon */}
      <path
        d="M12 192 C110 184, 178 158, 265 144 C355 130, 412 152, 488 122 C568 90, 622 64, 710 56 C785 49, 855 40, 932 22"
        stroke="url(#kynexaHeroTrailMain)"
        strokeWidth="2.2"
        strokeLinecap="round"
        className="animate-trail-path"
      />
      <path
        d="M280 142 C360 132, 420 148, 492 120 C570 90, 630 66, 720 55"
        stroke="url(#kynexaHeroTrailFine)"
        strokeWidth="1"
        strokeLinecap="round"
      />

      <circle
        cx="265"
        cy="144"
        r="2.4"
        fill="#F8F8F4"
        fillOpacity="0.78"
        className="animate-trail-node-1"
      />
      <circle
        cx="488"
        cy="122"
        r="3"
        fill="#FF6B35"
        fillOpacity="0.92"
        className="animate-trail-node-2"
      />
      <circle
        cx="710"
        cy="56"
        r="2.4"
        fill="#D5E86C"
        fillOpacity="0.85"
        className="animate-trail-node-3"
      />
    </svg>
  </div>
);

const HeroMobileRoute: React.FC<{className?: string}> = ({className = ''}) => (
  <div
    className={`pointer-events-none select-none ${className}`}
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 360 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="none"
      className="w-full h-full"
    >
      <defs>
        <linearGradient id="kynexaHeroMobileGrad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FF6B35" stopOpacity="0.22" />
          <stop offset="55%" stopColor="#FF6B35" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#D5E86C" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <path
        d="M8 62 C68 58, 108 42, 165 36 C220 30, 268 18, 338 10"
        stroke="url(#kynexaHeroMobileGrad)"
        strokeWidth="1.9"
        strokeLinecap="round"
        className="animate-trail-path"
      />
      <circle cx="165" cy="36" r="2.5" fill="#FF6B35" fillOpacity="0.9" />
    </svg>
  </div>
);

const TerritoryNetworkRoute: React.FC<{
  className?: string;
  showNodes?: boolean;
  nodes?: string[];
}> = ({className = '', showNodes = false, nodes = ['Bologna', 'Modena', 'Parigi', 'Chicago']}) => {
  const coords = [
    {x: 150, y: 185, label: nodes[0] || 'Bologna', align: 'top', accent: '#FF6B35'},
    {x: 410, y: 122, label: nodes[1] || 'Modena', align: 'bottom', accent: '#FF6B35'},
    {x: 730, y: 138, label: nodes[2] || 'Parigi', align: 'top', accent: '#D5E86C'},
    {x: 1020, y: 74, label: nodes[3] || 'Chicago', align: 'top', accent: '#FF6B35'},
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
            <stop offset="0%" stopColor="#FF6B35" stopOpacity="0.28" />
            <stop offset="35%" stopColor="#FF6B35" stopOpacity="0.95" />
            <stop offset="72%" stopColor="#D5E86C" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#FF6B35" stopOpacity="0.35" />
          </linearGradient>
        </defs>

        <path
          d="M40 205 C110 200, 130 192, 150 185 C265 150, 315 128, 410 122 C520 116, 610 156, 730 138 C850 120, 930 88, 1020 74 C1085 64, 1135 58, 1175 56"
          stroke="url(#kynexaTerrRouteGrad)"
          strokeWidth="2.4"
          strokeLinecap="round"
          className="animate-trail-path"
        />

        {showNodes &&
          coords.map((pt, idx) => (
            <g key={pt.label} className={`animate-trail-node-${idx + 1}`}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r="9.5"
                fill={pt.accent}
                fillOpacity="0.22"
                className="animate-waypoint-halo"
              />
              <circle
                cx={pt.x}
                cy={pt.y}
                r="4.2"
                fill="#F8F8F4"
                stroke={pt.accent}
                strokeWidth="2.2"
              />
              <text
                x={pt.x}
                y={pt.align === 'top' ? pt.y - 16 : pt.y + 24}
                textAnchor="middle"
                fill="#F8F8F4"
                fontSize="13"
                fontWeight="600"
                fontFamily="Space Grotesk, Inter, sans-serif"
                letterSpacing="0.01em"
              >
                {pt.label}
              </text>
            </g>
          ))}
      </svg>
    </div>
  );
};

export const RoutePath: React.FC<RoutePathProps> = ({
  className = '',
  showNodes = false,
  nodes,
  variant = 'hero',
}) => {
  if (variant === 'hero') return <HeroDesktopRoute className={className} />;
  if (variant === 'hero-mobile') return <HeroMobileRoute className={className} />;
  return (
    <TerritoryNetworkRoute
      className={className}
      showNodes={showNodes}
      nodes={nodes}
    />
  );
};
