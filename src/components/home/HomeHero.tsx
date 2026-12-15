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

  const openAcademy = () => {
    navigate('academy');
  };

  const heroAlt = isIt
    ? 'Donna e Lagotto Romagnolo al tramonto sulle colline italiane'
    : 'Woman sharing a quiet moment with a Lagotto Romagnolo at sunset in the Italian hills';

  return (
    <section className="dark-focus-surface relative bg-[#171D26] text-[#F8F8F4] overflow-hidden">
      {/* MOBILE ART-DIRECTED COMPOSITION (< 768px) */}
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
          <div
            className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#0C1017]/52 to-transparent"
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#171D26] via-[#171D26]/65 to-transparent"
            aria-hidden="true"
          />
          <RoutePath
            variant="hero-mobile"
            className="absolute bottom-2 left-0 w-[68%] h-12 z-[5]"
          />
        </div>

        <div className="relative z-10 px-5 sm:px-6 -mt-5 pb-7 space-y-3.5 bg-[#171D26]">
          <h1 className="kynexa-hero-title animate-hero-title">
            <span className="block text-[#F8F8F4]">{v2.heroTitleLine1}</span>
            <span className="block text-[#FF6B35]">{v2.heroTitleLine2}</span>
          </h1>

          <p className="text-[16px] sm:text-[17px] text-[#E8EBEF] leading-[1.5] max-w-[38ch] animate-hero-sub">
            {v2.heroSubtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1 animate-hero-sub">
            <button
              type="button"
              onClick={() => navigate('explore', undefined, {tab: 'all'})}
              className="inline-flex items-center justify-center px-5 py-3 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-[15px] font-semibold cursor-pointer min-h-[46px] transition-colors whitespace-nowrap"
            >
              {v2.heroCtaPrimary}
            </button>

            <button
              type="button"
              onClick={openAcademy}
              className="inline-flex items-center justify-center px-5 py-3 rounded-[12px] border border-[#F8F8F4]/85 bg-[#171D26]/35 hover:bg-[#F8F8F4]/14 text-[#F8F8F4] text-[15px] font-semibold cursor-pointer min-h-[46px] transition-colors whitespace-nowrap"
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
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(23,29,38,0.64) 0%, rgba(23,29,38,0.32) 45%, rgba(23,29,38,0.06) 100%)',
            }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0C1017]/42 via-[#171D26]/14 to-transparent"
            aria-hidden="true"
          />
        </div>

        <RoutePath
          variant="hero"
          className="absolute bottom-2 left-0 w-[64%] lg:w-[58%] h-32 lg:h-36 z-[5]"
        />

        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-[5%] pt-28 pb-16 lg:pt-32 lg:pb-20">
          <div className="max-w-[740px] space-y-6">
            <h1
              className="kynexa-hero-title animate-hero-title"
              style={{textShadow: '0 2px 18px rgba(12, 16, 23, 0.28)'}}
            >
              <span className="block text-[#F8F8F4] whitespace-nowrap">
                {v2.heroTitleLine1}
              </span>
              <span className="block text-[#FF6B35] whitespace-nowrap">
                {v2.heroTitleLine2}
              </span>
            </h1>

            <p
              className="text-[19px] lg:text-[21px] text-[#E8EBEF] max-w-[540px] leading-[1.45] font-normal animate-hero-sub"
              style={{textShadow: '0 1px 10px rgba(12, 16, 23, 0.32)'}}
            >
              {v2.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2 animate-hero-sub">
              <button
                type="button"
                onClick={() => navigate('explore', undefined, {tab: 'all'})}
                className="inline-flex items-center justify-center px-7 lg:px-8 py-3.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-[16px] font-semibold cursor-pointer min-h-[52px] transition-colors whitespace-nowrap shadow-md"
              >
                {v2.heroCtaPrimary}
              </button>

              <button
                type="button"
                onClick={openAcademy}
                className="inline-flex items-center justify-center px-7 lg:px-8 py-3.5 rounded-[12px] border border-[#F8F8F4]/90 bg-[#171D26]/25 hover:bg-[#F8F8F4]/16 text-[#F8F8F4] text-[16px] font-semibold cursor-pointer min-h-[52px] transition-colors whitespace-nowrap backdrop-blur-xs"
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
