import React from 'react';
import {useKynexa} from '../../context/KynexaContext';
import {IMAGES} from '../../data/seedData';
import {copy} from '../../i18n/translations';
import {ImageWithFallback} from '../ImageWithFallback';
import {RoutePath} from '../RoutePath';

export const HomeHero: React.FC = () => {
  const {state, navigate} = useKynexa();
  const isIt = state.language === 'it';
  const v2 = copy[state.language].home.v2;

  const scrollToAcademy = () => {
    document.getElementById('academy')?.scrollIntoView({behavior: 'smooth'});
  };

  return (
    <section className="relative min-h-[76svh] md:min-h-[82svh] max-h-[860px] flex flex-col justify-end md:justify-center bg-[#211710] text-[#FFFCF7] overflow-hidden">
      {/* Full-bleed golden hour photograph */}
      <div className="absolute inset-0">
        <ImageWithFallback
          src={IMAGES.heroSunsetBond}
          alt={
            isIt
              ? 'Donna e Lagotto Romagnolo al tramonto sulle colline italiane'
              : 'Woman sharing a quiet moment with a Lagotto Romagnolo at sunset in the Italian hills'
          }
          loading="eager"
          fetchPriority="high"
          className="w-full h-full object-cover object-[74%_24%] md:object-[78%_28%] animate-hero-photo"
        />
        {/* Localized left scrim for crisp AA legibility while leaving the sunset & subjects luminous */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#211710]/84 via-[#211710]/42 to-transparent"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#211710]/70 via-transparent to-[#211710]/45 md:from-[#211710]/30 md:via-transparent md:to-[#211710]/40"
          aria-hidden="true"
        />
      </div>

      {/* Subtle luminous topographic route winding across the lower valley */}
      <RoutePath
        variant="hero"
        className="absolute bottom-2 left-0 w-[85%] md:w-[68%] h-28 sm:h-40 md:h-44 z-[5] opacity-90"
      />

      {/* Editorial Foreground */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-8 pt-28 pb-14 sm:pt-32 sm:pb-20">
        <div className="max-w-xl lg:max-w-[590px] space-y-5">
          <h1 className="kynexa-hero-title animate-hero-title">
            <span className="block text-[#FFFCF7]">{v2.heroTitleLine1}</span>
            <span className="block text-[#FFB347]">{v2.heroTitleLine2}</span>
          </h1>

          <p className="text-base sm:text-[18px] text-[#F5EDE2] max-w-[460px] leading-[1.55] animate-hero-sub">
            {v2.heroSubtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2 animate-hero-sub">
            <button
              type="button"
              onClick={() => navigate('explore', undefined, {tab: 'all'})}
              className="inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-[#FFB347] hover:bg-[#FFA424] text-[#211710] text-sm sm:text-[15px] font-bold cursor-pointer min-h-[48px] transition-colors whitespace-nowrap shadow-md"
            >
              {v2.heroCtaPrimary}
            </button>

            <button
              type="button"
              onClick={scrollToAcademy}
              className="inline-flex items-center justify-center px-7 py-3.5 rounded-full border border-[#FFFCF7]/75 bg-[#211710]/25 hover:bg-[#FFFCF7]/15 text-[#FFFCF7] text-sm sm:text-[15px] font-semibold cursor-pointer min-h-[48px] transition-colors whitespace-nowrap backdrop-blur-xs"
            >
              {v2.heroCtaSecondary}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
