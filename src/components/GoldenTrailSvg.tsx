import React from 'react';
import {IMAGES} from '../data/seedData';
import {ImageWithFallback} from './ImageWithFallback';

/**
 * Proprietary brand motif: The Golden Trail
 * Subtle topographic elevation contours + animated warm amber line connecting
 * people, dogs, and territories without neon/sci-fi aesthetics.
 */

interface HeroGoldenTrailProps {
  cityLabel: string;
}

export const HeroGoldenTrailSvg: React.FC<HeroGoldenTrailProps> = ({cityLabel}) => {
  return (
    <svg
      viewBox="0 0 1440 340"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMax slice"
      className="w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="kynexa-trail-grad" x1="180" y1="260" x2="900" y2="115" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFB563" stopOpacity="0.2" />
          <stop offset="30%" stopColor="#FFB563" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#FFD49A" stopOpacity="1" />
        </linearGradient>
        <filter id="kynexa-amber-glow" x="-20%" y="-40%" width="140%" height="180%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id="kynexa-city-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFB563" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#FFB563" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#FFB563" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Organic hillside topographic contour lines */}
      <g stroke="#FFB563" strokeOpacity="0.18" strokeWidth="1">
        <path d="M-40 245 C 120 205, 250 182, 410 218 C 580 256, 700 175, 890 155 C 1080 135, 1260 198, 1480 172" />
        <path d="M-40 264 C 135 224, 265 204, 425 236 C 595 270, 710 194, 905 172 C 1095 152, 1275 216, 1480 190" />
        <path d="M-40 284 C 150 246, 280 226, 440 256 C 610 288, 725 214, 920 192 C 1110 172, 1290 236, 1480 210" />
        <path d="M-40 305 C 165 268, 295 248, 455 276 C 625 306, 740 236, 935 214 C 1125 194, 1305 256, 1480 232" />
        <path d="M40 330 C 210 292, 340 272, 505 298 C 665 322, 775 260, 965 240 C 1140 222, 1320 276, 1480 254" strokeOpacity="0.12" />
        <path d="M120 200 C 240 165, 340 165, 455 192 C 565 218, 695 145, 860 132" strokeOpacity="0.12" />
      </g>

      {/* Main animated Golden Trail path */}
      <path
        d="M 275 268 C 335 228, 395 234, 465 216 C 540 196, 585 162, 650 186 C 720 212, 780 188, 865 138"
        stroke="url(#kynexa-trail-grad)"
        strokeWidth="2.4"
        strokeLinecap="round"
        filter="url(#kynexa-amber-glow)"
        className="animate-trail-path"
      />

      {/* Discrete glowing waypoint nodes along the ridge */}
      <g className="animate-trail-node-1">
        <circle cx="275" cy="268" r="7" fill="#FFB563" fillOpacity="0.28" />
        <circle cx="275" cy="268" r="3.4" fill="#FFF9EF" />
      </g>

      <g className="animate-trail-node-2">
        <circle cx="465" cy="216" r="8" fill="#FFB563" fillOpacity="0.3" />
        <circle cx="465" cy="216" r="3.8" fill="#FFF9EF" />
      </g>

      <g className="animate-trail-node-3">
        <circle cx="650" cy="186" r="7.5" fill="#FFB563" fillOpacity="0.28" />
        <circle cx="650" cy="186" r="3.6" fill="#FFF9EF" />
      </g>

      {/* Target territory waypoint + city name */}
      <g className="animate-trail-node-4">
        <circle
          cx="865"
          cy="138"
          r="26"
          fill="url(#kynexa-city-halo)"
          className="animate-waypoint-halo"
        />
        <circle cx="865" cy="138" r="12" fill="#21160F" fillOpacity="0.82" stroke="#FFD49A" strokeWidth="1.75" />
        <circle cx="865" cy="138" r="4.8" fill="#FFF9EF" />
        <text
          x="890"
          y="143"
          fill="#FCF7EF"
          fontSize="16"
          fontWeight="600"
          fontFamily="Manrope, Inter, sans-serif"
          letterSpacing="-0.01em"
        >
          {cityLabel}
        </text>
      </g>
    </svg>
  );
};

interface HowItWorksTopoProps {
  activeStep: 1 | 2 | 3;
  cityLabel: string;
}

export const HowItWorksTopoSvg: React.FC<HowItWorksTopoProps> = ({
  activeStep,
  cityLabel,
}) => {
  return (
    <div className="relative w-full aspect-[4/3] sm:aspect-[5/4] rounded-[20px] overflow-hidden bg-gradient-to-br from-[#F7EFE2] via-[#EFE5D6] to-[#E6D6C0] border border-[#DFD3C3]/80">
      {/* Sculpted topographic contour ridges SVG */}
      <svg
        viewBox="0 0 640 500"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="kynexa-topo-warm" cx="62%" cy="46%" r="58%">
            <stop offset="0%" stopColor="#FFF9EF" stopOpacity="0.92" />
            <stop offset="60%" stopColor="#EFE5D6" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#DECBB3" stopOpacity="0.3" />
          </radialGradient>
        </defs>

        <rect width="640" height="500" fill="url(#kynexa-topo-warm)" />

        {/* Organic layered elevation lines */}
        <g stroke="#CBB69A" strokeWidth="1.15" strokeOpacity="0.55">
          <path d="M-20 420 C 90 360, 175 305, 290 325 C 405 345, 480 245, 660 220" />
          <path d="M-20 385 C 100 320, 185 268, 305 288 C 420 308, 495 210, 660 185" />
          <path d="M-20 350 C 110 280, 195 232, 320 250 C 435 270, 510 175, 660 150" />
          <path d="M25 300 C 135 230, 220 190, 340 205 C 460 220, 535 140, 660 115" />
          <path d="M90 245 C 180 180, 265 148, 375 162 C 480 176, 560 100, 660 80" />
          <path d="M165 180 C 235 125, 320 105, 420 118 C 515 130, 585 65, 660 45" />
          <path d="M60 470 C 190 410, 285 365, 390 382 C 495 400, 565 320, 660 305" />
          <path d="M160 505 C 280 445, 370 408, 465 422 C 555 435, 600 365, 660 350" />
          <ellipse cx="445" cy="195" rx="145" ry="92" strokeOpacity="0.35" />
          <ellipse cx="455" cy="190" rx="102" ry="62" strokeOpacity="0.35" />
          <ellipse cx="465" cy="185" rx="58" ry="34" strokeOpacity="0.35" />
        </g>

        {/* Dotted Golden Trails connecting 3 participant circles into central city node */}
        {/* Path 1: Top-right trainer node -> center node */}
        <path
          d="M 480 115 C 455 150, 410 148, 378 212"
          stroke={activeStep >= 1 ? '#C8661B' : '#C89B6C'}
          strokeWidth={activeStep === 1 ? '3.5' : '2.5'}
          strokeDasharray="3 8"
          strokeLinecap="round"
          className="transition-all duration-300"
        />

        {/* Path 2: Left participant node -> center node */}
        <path
          d="M 225 225 C 272 222, 318 228, 366 218"
          stroke={activeStep >= 2 ? '#C8661B' : '#C89B6C'}
          strokeWidth={activeStep === 2 ? '3.5' : '2.5'}
          strokeDasharray="3 8"
          strokeLinecap="round"
          className="transition-all duration-300"
        />

        {/* Path 3: Bottom-right participant node -> center node */}
        <path
          d="M 458 348 C 405 322, 368 278, 372 226"
          stroke={activeStep >= 2 ? '#C8661B' : '#C89B6C'}
          strokeWidth={activeStep === 2 ? '3.5' : '2.5'}
          strokeDasharray="3 8"
          strokeLinecap="round"
          className="transition-all duration-300"
        />

        {/* Shared Target City Waypoint */}
        <g>
          <circle
            cx="372"
            cy="218"
            r={activeStep === 3 ? '24' : '16'}
            fill="#FFB563"
            fillOpacity={activeStep === 3 ? '0.45' : '0.2'}
            className="transition-all duration-300"
          />
          <circle
            cx="372"
            cy="218"
            r="9"
            fill="#21160F"
            stroke="#FFB563"
            strokeWidth="3"
          />
          <text
            x="390"
            y="224"
            fill="#21160F"
            fontSize="19"
            fontWeight="700"
            fontFamily="Manrope, Inter, sans-serif"
          >
            {cityLabel}
          </text>
        </g>
      </svg>

      {/* Circular photographic portraits overlaid cleanly at the 3 trail endpoints */}
      {/* 1. Top-right portrait (Specialist / Trainer) */}
      <div
        className={`absolute top-[7%] right-[9%] w-20 h-20 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 transition-all duration-300 shadow-lg ${
          activeStep === 1
            ? 'border-[#A74717] ring-4 ring-[#FFB563]/60 scale-105'
            : 'border-[#FFD49A]/90 opacity-95'
        }`}
      >
        <ImageWithFallback
          src={IMAGES.heroMantrailing}
          alt="Istruttore sul campo"
          className="w-full h-full object-cover"
        />
      </div>

      {/* 2. Center-left portrait (Owner + Dog) */}
      <div
        className={`absolute top-[33%] left-[12%] sm:left-[16%] w-20 h-20 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 transition-all duration-300 shadow-lg ${
          activeStep === 2
            ? 'border-[#A74717] ring-4 ring-[#FFB563]/60 scale-105'
            : 'border-[#FFD49A]/90 opacity-95'
        }`}
      >
        <ImageWithFallback
          src={IMAGES.heroSunsetBond}
          alt="Binomio partecipante"
          className="w-full h-full object-cover object-right"
        />
      </div>

      {/* 3. Bottom-right portrait (Breeder / Co-participant) */}
      <div
        className={`absolute bottom-[8%] right-[12%] w-20 h-20 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 transition-all duration-300 shadow-lg ${
          activeStep >= 2
            ? 'border-[#A74717] ring-4 ring-[#FFB563]/50 scale-102'
            : 'border-[#FFD49A]/90 opacity-95'
        }`}
      >
        <ImageWithFallback
          src={IMAGES.lagottoBreeder}
          alt="Partecipante nella stessa area"
          className="w-full h-full object-cover"
        />
      </div>
    </div>
  );
};

export const DarkContourBackdropSvg: React.FC<{className?: string}> = ({
  className = '',
}) => (
  <svg
    viewBox="0 0 1440 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    preserveAspectRatio="none"
    className={`w-full pointer-events-none select-none ${className}`}
    aria-hidden="true"
  >
    <g stroke="#FFB563" strokeOpacity="0.22" strokeWidth="1">
      <path d="M-20 120 C 160 65, 310 55, 490 98 C 660 138, 820 42, 1020 52 C 1190 60, 1320 112, 1460 88" />
      <path d="M-20 136 C 180 82, 330 74, 510 114 C 680 152, 835 60, 1040 68 C 1210 76, 1340 128, 1460 105" />
      <path d="M-20 152 C 200 100, 350 92, 530 130 C 700 165, 855 80, 1060 86 C 1230 94, 1355 144, 1460 124" />
      <path d="M120 160 C 290 116, 415 112, 565 144 C 725 178, 875 102, 1080 106 C 1250 112, 1375 158, 1460 142" strokeOpacity="0.14" />
    </g>
  </svg>
);

export const TerritorialNetworkSvg: React.FC = () => (
  <svg
    viewBox="0 0 560 340"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-full h-auto"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="kynexa-net-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FFB563" stopOpacity="0.32" />
        <stop offset="100%" stopColor="#21160F" stopOpacity="0" />
      </radialGradient>
    </defs>

    {/* Soft contour waves */}
    <g stroke="#FFD49A" strokeOpacity="0.12" strokeWidth="1">
      <path d="M 10 260 C 120 190, 240 245, 360 175 C 440 130, 500 145, 550 115" />
      <path d="M 10 285 C 130 215, 250 270, 370 200 C 450 155, 510 170, 550 140" />
      <path d="M 10 120 C 110 85, 210 145, 325 90 C 415 48, 490 78, 550 55" />
    </g>

    {/* Connecting Golden Trails between Kynexa hubs */}
    <path
      d="M 105 115 C 165 130, 210 165, 265 182 C 335 202, 395 165, 462 118"
      stroke="#FFB563"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M 265 182 C 295 235, 335 268, 412 262"
      stroke="#FFD49A"
      strokeOpacity="0.7"
      strokeWidth="1.8"
      strokeDasharray="4 6"
      strokeLinecap="round"
    />

    {/* Hub: Parigi */}
    <circle cx="105" cy="115" r="24" fill="url(#kynexa-net-glow)" />
    <circle cx="105" cy="115" r="7" fill="#21160F" stroke="#FFB563" strokeWidth="2.2" />
    <text x="120" y="119" fill="#FCF7EF" fontSize="13" fontWeight="600" fontFamily="Manrope, Inter, sans-serif">
      Parigi
    </text>

    {/* Hub: Bologna (Core active cluster) */}
    <circle cx="265" cy="182" r="36" fill="url(#kynexa-net-glow)" />
    <circle cx="265" cy="182" r="10" fill="#21160F" stroke="#FFB563" strokeWidth="2.5" />
    <circle cx="265" cy="182" r="4" fill="#FFF9EF" />
    <text x="282" y="187" fill="#FFB563" fontSize="15" fontWeight="700" fontFamily="Manrope, Inter, sans-serif">
      Bologna
    </text>

    {/* Hub: Modena */}
    <circle cx="412" cy="262" r="20" fill="url(#kynexa-net-glow)" />
    <circle cx="412" cy="262" r="6" fill="#21160F" stroke="#FFD49A" strokeWidth="2" />
    <text x="426" y="266" fill="#EFE5D6" fontSize="13" fontWeight="500" fontFamily="Manrope, Inter, sans-serif">
      Modena / Reggio E.
    </text>

    {/* Hub: Chicago */}
    <circle cx="462" cy="118" r="24" fill="url(#kynexa-net-glow)" />
    <circle cx="462" cy="118" r="7" fill="#21160F" stroke="#FFB563" strokeWidth="2.2" />
    <text x="476" y="122" fill="#FCF7EF" fontSize="13" fontWeight="600" fontFamily="Manrope, Inter, sans-serif">
      Chicago
    </text>
  </svg>
);
