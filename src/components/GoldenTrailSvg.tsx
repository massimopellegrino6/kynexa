import React from 'react';
import {IMAGES} from '../data/seedData';
import {ImageWithFallback} from './ImageWithFallback';

/**
 * Canine Motion graphic system: Connection Lines & Flow Ribbon
 * Connecting people, dogs, and territories in Midnight, Slate, Electric Orange & Soft Lime.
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
          <stop offset="0%" stopColor="#FF6B35" stopOpacity="0.25" />
          <stop offset="45%" stopColor="#FF6B35" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#D5E86C" stopOpacity="1" />
        </linearGradient>
        <radialGradient id="kynexa-city-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FF6B35" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#D5E86C" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#FF6B35" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g stroke="#E8EBEF" strokeOpacity="0.16" strokeWidth="1">
        <path d="M-40 245 C 120 205, 250 182, 410 218 C 580 256, 700 175, 890 155 C 1080 135, 1260 198, 1480 172" />
        <path d="M-40 264 C 135 224, 265 204, 425 236 C 595 270, 710 194, 905 172 C 1095 152, 1275 216, 1480 190" />
        <path d="M-40 284 C 150 246, 280 226, 440 256 C 610 288, 725 214, 920 192 C 1110 172, 1290 236, 1480 210" />
      </g>

      <path
        d="M 275 268 C 335 228, 395 234, 465 216 C 540 196, 585 162, 650 186 C 720 212, 780 188, 865 138"
        stroke="url(#kynexa-trail-grad)"
        strokeWidth="2.4"
        strokeLinecap="round"
        className="animate-trail-path"
      />

      <g className="animate-trail-node-1">
        <circle cx="275" cy="268" r="7" fill="#FF6B35" fillOpacity="0.28" />
        <circle cx="275" cy="268" r="3.4" fill="#F8F8F4" />
      </g>

      <g className="animate-trail-node-2">
        <circle cx="465" cy="216" r="8" fill="#FF6B35" fillOpacity="0.32" />
        <circle cx="465" cy="216" r="3.8" fill="#F8F8F4" />
      </g>

      <g className="animate-trail-node-3">
        <circle cx="650" cy="186" r="7.5" fill="#D5E86C" fillOpacity="0.32" />
        <circle cx="650" cy="186" r="3.6" fill="#F8F8F4" />
      </g>

      <g className="animate-trail-node-4">
        <circle
          cx="865"
          cy="138"
          r="26"
          fill="url(#kynexa-city-halo)"
          className="animate-waypoint-halo"
        />
        <circle cx="865" cy="138" r="12" fill="#171D26" fillOpacity="0.9" stroke="#FF6B35" strokeWidth="1.75" />
        <circle cx="865" cy="138" r="4.8" fill="#D5E86C" />
        <text
          x="890"
          y="143"
          fill="#F8F8F4"
          fontSize="16"
          fontWeight="600"
          fontFamily="Space Grotesk, Inter, sans-serif"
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
    <div className="relative w-full aspect-[4/3] sm:aspect-[5/4] rounded-2xl overflow-hidden bg-gradient-to-br from-[#F8F8F4] via-[#E8EBEF] to-[#D9DEE5] border border-[#D9DEE5]">
      <svg
        viewBox="0 0 640 500"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="kynexa-topo-warm" cx="62%" cy="46%" r="58%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
            <stop offset="60%" stopColor="#E8EBEF" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#CDD2D9" stopOpacity="0.35" />
          </radialGradient>
        </defs>

        <rect width="640" height="500" fill="url(#kynexa-topo-warm)" />

        <g stroke="#626D7B" strokeWidth="1.15" strokeOpacity="0.22">
          <path d="M-20 420 C 90 360, 175 305, 290 325 C 405 345, 480 245, 660 220" />
          <path d="M-20 385 C 100 320, 185 268, 305 288 C 420 308, 495 210, 660 185" />
          <path d="M-20 350 C 110 280, 195 232, 320 250 C 435 270, 510 175, 660 150" />
          <path d="M25 300 C 135 230, 220 190, 340 205 C 460 220, 535 140, 660 115" />
          <path d="M90 245 C 180 180, 265 148, 375 162 C 480 176, 560 100, 660 80" />
          <ellipse cx="445" cy="195" rx="145" ry="92" strokeOpacity="0.18" />
          <ellipse cx="455" cy="190" rx="102" ry="62" strokeOpacity="0.18" />
        </g>

        <path
          d="M 480 115 C 455 150, 410 148, 378 212"
          stroke={activeStep >= 1 ? '#BD431A' : '#626D7B'}
          strokeWidth={activeStep === 1 ? '3.5' : '2.2'}
          strokeDasharray="4 7"
          strokeLinecap="round"
          className="transition-all duration-200"
        />

        <path
          d="M 225 225 C 272 222, 318 228, 366 218"
          stroke={activeStep >= 2 ? '#BD431A' : '#626D7B'}
          strokeWidth={activeStep === 2 ? '3.5' : '2.2'}
          strokeDasharray="4 7"
          strokeLinecap="round"
          className="transition-all duration-200"
        />

        <path
          d="M 458 348 C 405 322, 368 278, 372 226"
          stroke={activeStep >= 2 ? '#BD431A' : '#626D7B'}
          strokeWidth={activeStep === 2 ? '3.5' : '2.2'}
          strokeDasharray="4 7"
          strokeLinecap="round"
          className="transition-all duration-200"
        />

        <g>
          <circle
            cx="372"
            cy="218"
            r={activeStep === 3 ? '24' : '16'}
            fill="#FF6B35"
            fillOpacity={activeStep === 3 ? '0.32' : '0.16'}
            className="transition-all duration-200"
          />
          <circle
            cx="372"
            cy="218"
            r="9"
            fill="#171D26"
            stroke="#FF6B35"
            strokeWidth="3"
          />
          <text
            x="390"
            y="224"
            fill="#171D26"
            fontSize="19"
            fontWeight="700"
            fontFamily="Space Grotesk, Inter, sans-serif"
          >
            {cityLabel}
          </text>
        </g>
      </svg>

      <div
        className={`absolute top-[7%] right-[9%] w-20 h-20 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 transition-all duration-200 shadow-lg ${
          activeStep === 1
            ? 'border-[#BD431A] ring-4 ring-[#FF6B35]/50 scale-105'
            : 'border-[#FFFFFF] opacity-95'
        }`}
      >
        <ImageWithFallback
          src={IMAGES.heroMantrailing}
          alt="Istruttore sul campo"
          className="w-full h-full object-cover"
        />
      </div>

      <div
        className={`absolute top-[33%] left-[12%] sm:left-[16%] w-20 h-20 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 transition-all duration-200 shadow-lg ${
          activeStep === 2
            ? 'border-[#BD431A] ring-4 ring-[#FF6B35]/50 scale-105'
            : 'border-[#FFFFFF] opacity-95'
        }`}
      >
        <ImageWithFallback
          src={IMAGES.heroSunsetBond}
          alt="Binomio partecipante"
          className="w-full h-full object-cover object-right"
        />
      </div>

      <div
        className={`absolute bottom-[8%] right-[12%] w-20 h-20 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 transition-all duration-200 shadow-lg ${
          activeStep >= 2
            ? 'border-[#BD431A] ring-4 ring-[#FF6B35]/40 scale-102'
            : 'border-[#FFFFFF] opacity-95'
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
    <g stroke="#FF6B35" strokeOpacity="0.22" strokeWidth="1">
      <path d="M-20 120 C 160 65, 310 55, 490 98 C 660 138, 820 42, 1020 52 C 1190 60, 1320 112, 1460 88" />
      <path d="M-20 136 C 180 82, 330 74, 510 114 C 680 152, 835 60, 1040 68 C 1210 76, 1340 128, 1460 105" />
      <path d="M-20 152 C 200 100, 350 92, 530 130 C 700 165, 855 80, 1060 86 C 1230 94, 1355 144, 1460 124" />
      <path d="M120 160 C 290 116, 415 112, 565 144 C 725 178, 875 102, 1080 106 C 1250 112, 1375 158, 1460 142" stroke="#D5E86C" strokeOpacity="0.16" />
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
        <stop offset="0%" stopColor="#FF6B35" stopOpacity="0.34" />
        <stop offset="100%" stopColor="#171D26" stopOpacity="0" />
      </radialGradient>
    </defs>

    <g stroke="#E8EBEF" strokeOpacity="0.12" strokeWidth="1">
      <path d="M 10 260 C 120 190, 240 245, 360 175 C 440 130, 500 145, 550 115" />
      <path d="M 10 285 C 130 215, 250 270, 370 200 C 450 155, 510 170, 550 140" />
      <path d="M 10 120 C 110 85, 210 145, 325 90 C 415 48, 490 78, 550 55" />
    </g>

    <path
      d="M 105 115 C 165 130, 210 165, 265 182 C 335 202, 395 165, 462 118"
      stroke="#FF6B35"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M 265 182 C 295 235, 335 268, 412 262"
      stroke="#D5E86C"
      strokeOpacity="0.78"
      strokeWidth="1.9"
      strokeDasharray="4 6"
      strokeLinecap="round"
    />

    <circle cx="105" cy="115" r="24" fill="url(#kynexa-net-glow)" />
    <circle cx="105" cy="115" r="7" fill="#171D26" stroke="#FF6B35" strokeWidth="2.2" />
    <text x="120" y="119" fill="#F8F8F4" fontSize="13" fontWeight="600" fontFamily="Space Grotesk, Inter, sans-serif">
      Parigi
    </text>

    <circle cx="265" cy="182" r="36" fill="url(#kynexa-net-glow)" />
    <circle cx="265" cy="182" r="10" fill="#171D26" stroke="#FF6B35" strokeWidth="2.5" />
    <circle cx="265" cy="182" r="4" fill="#D5E86C" />
    <text x="282" y="187" fill="#FF6B35" fontSize="15" fontWeight="700" fontFamily="Space Grotesk, Inter, sans-serif">
      Bologna
    </text>

    <circle cx="412" cy="262" r="20" fill="url(#kynexa-net-glow)" />
    <circle cx="412" cy="262" r="6" fill="#171D26" stroke="#D5E86C" strokeWidth="2" />
    <text x="426" y="266" fill="#E8EBEF" fontSize="13" fontWeight="500" fontFamily="Space Grotesk, Inter, sans-serif">
      Modena / Reggio E.
    </text>

    <circle cx="462" cy="118" r="24" fill="url(#kynexa-net-glow)" />
    <circle cx="462" cy="118" r="7" fill="#171D26" stroke="#FF6B35" strokeWidth="2.2" />
    <text x="476" y="122" fill="#F8F8F4" fontSize="13" fontWeight="600" fontFamily="Space Grotesk, Inter, sans-serif">
      Chicago
    </text>
  </svg>
);
