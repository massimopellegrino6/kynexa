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

  const heroAlt = isIt
    ? 'Donna e Lagotto Romagnolo al tramonto sulle colline italiane'
    : 'Woman sharing a quiet moment with a Lagotto Romagnolo at sunset in the Italian hills';

  return (
    <section className="relative bg-[#211710] text-[#FFFCF7] overflow-hidden">
      {/* MOBILE ART-DIRECTED COMPOSITION (< 768px): preserves face, dog muzzle, title, subtitle, and CTAs simultaneously */}
      <div className="md:hidden flex flex-col">
        <div className="relative h-[43svh] min-h-[275px] max-h-[370px] w-full overflow-hidden">
          <ImageWithFallback
            src={IMAGES.heroSunsetBond}
            alt={heroAlt}
            loading="eager"
            fetchPriority="high"
            sizes="100vw"
            className="w-full h-full object-cover object-[76%_24%] animate-hero-photo"
          />
          {/* Subtle top header protection */}
          <div
            className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#160E09]/48 to-transparent"
            aria-hidden="true"
          />
          {/* Seamless bottom fade into espresso foreground */}
          <div
            className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#211710] via-[#211710]/65 to-transparent"
            aria-hidden="true"
          />
          <RoutePath
            variant="hero-mobile"
            className="absolute bottom-2 left-0 w-[68%] h-12 z-[5]"
          />
        </div>

        <div className="relative z-10 px-5 sm:px-6 -mt-5 pb-7 space-y-3.5 bg-[#211710]">
          <h1 className="kynexa-hero-title animate-hero-title">
            <span className="block text-[#FFFCF7]">{v2.heroTitleLine1}</span>
            <span className="block text-[#FFB347]">{v2.heroTitleLine2}</span>
          </h1>

          <p className="text-[16px] sm:text-[17px] text-[#F5EDE2] leading-[1.45] max-w-[38ch] animate-hero-sub">
            {v2.heroSubtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1 animate-hero-sub">
            <button
              type="button"
              onClick={() => navigate('explore', undefined, {tab: 'all'})}
              className="inline-flex items-center justify-center px-5 py-3 rounded-full bg-[#FFB347] hover:bg-[#FFC166] text-[#211710] text-[15px] font-bold cursor-pointer min-h-[46px] transition-colors whitespace-nowrap"
            >
              {v2.heroCtaPrimary}
            </button>

            <button
              type="button"
              onClick={scrollToAcademy}
              className="inline-flex items-center justify-center px-5 py-3 rounded-full border border-[#FFFCF7]/85 bg-[#211710]/30 hover:bg-[#FFFCF7]/14 text-[#FFFCF7] text-[15px] font-semibold cursor-pointer min-h-[46px] transition-colors whitespace-nowrap"
            >
              {v2.heroCtaSecondary}
            </button>
          </div>
        </div>
      </div>

      {/* DESKTOP / TABLET EDITORIAL HERO (>= 768px) */}
      <div className="hidden md:flex relative min-h-[78svh] lg:min-h-[84svh] max-h-[880px] flex-col justify-center overflow-hidden">
        <div className="absolute inset-0">
          <ImageWithFallback
            src={IMAGES.heroSunsetBond}
            alt={heroAlt}
            loading="eager"
            fetchPriority="high"
            sizes="100vw"
            className="w-full h-full object-cover object-[78%_28%] animate-hero-photo"
          />
          {/* Progressive horizontal scrim: 56% left -> 26% center -> 6% right */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(33,23,16,0.58) 0%, rgba(33,23,16,0.28) 45%, rgba(33,23,16,0.06) 100%)',
            }}
            aria-hidden="true"
          />
          {/* Light top protection for transparent header legibility */}
          <div
            className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#160E09]/38 via-[#160E09]/12 to-transparent"
            aria-hidden="true"
          />
        </div>

        {/* Organic lower-ridge trail SVG clear of headline and buttons */}
        <RoutePath
          variant="hero"
          className="absolute bottom-2 left-0 w-[64%] lg:w-[58%] h-32 lg:h-36 z-[5]"
        />

        {/* Centered Editorial Container aligned optically with header & sections */}
        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-[5%] pt-28 pb-16 lg:pt-32 lg:pb-20">
          <div className="max-w-[740px] space-y-6">
            <h1
              className="kynexa-hero-title animate-hero-title"
              style={{textShadow: '0 2px 18px rgba(22, 14, 9, 0.24)'}}
            >
              <span className="block text-[#FFFCF7] whitespace-nowrap">
                {v2.heroTitleLine1}
              </span>
              <span className="block text-[#FFB347] whitespace-nowrap">
                {v2.heroTitleLine2}
              </span>
            </h1>

            <p
              className="text-[19px] lg:text-[21px] text-[#FAF5EE] max-w-[540px] leading-[1.4] font-normal animate-hero-sub"
              style={{textShadow: '0 1px 10px rgba(22, 14, 9, 0.28)'}}
            >
              {v2.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2 animate-hero-sub">
              <button
                type="button"
                onClick={() => navigate('explore', undefined, {tab: 'all'})}
                className="inline-flex items-center justify-center px-7 lg:px-8 py-3.5 rounded-full bg-[#FFB347] hover:bg-[#FFC266] text-[#211710] text-[16px] font-bold cursor-pointer min-h-[52px] transition-colors whitespace-nowrap shadow-md"
              >
                {v2.heroCtaPrimary}
              </button>

              <button
                type="button"
                onClick={scrollToAcademy}
                className="inline-flex items-center justify-center px-7 lg:px-8 py-3.5 rounded-full border border-[#FFFCF7]/90 bg-[#211710]/20 hover:bg-[#FFFCF7]/18 text-[#FFFCF7] text-[16px] font-semibold cursor-pointer min-h-[52px] transition-colors whitespace-nowrap backdrop-blur-xs"
              >
                {v2.heroCtaSecondary}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
