import React from 'react';
import {ArrowRight} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {IMAGES} from '../../data/seedData';
import {copy} from '../../i18n/translations';
import {ImageWithFallback} from '../ImageWithFallback';
import {RoutePath} from '../RoutePath';

export const TerritoryBanner: React.FC = () => {
  const {state, navigate} = useKynexa();
  const isIt = state.language === 'it';
  const t = copy[state.language].home.v2.territory;

  return (
    <section className="dark-focus-surface relative bg-[#171D26] text-[#F8F8F4] overflow-hidden">
      <div className="absolute inset-0">
        <ImageWithFallback
          src={IMAGES.territorySunsetRidge}
          alt={
            isIt
              ? 'Catena collinare al tramonto con percorso territoriale KineXa'
              : 'Misty rolling hills at sunset representing connected canine hubs'
          }
          loading="lazy"
          sizes="100vw"
          className="w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#171D26]/92 via-[#171D26]/65 to-[#171D26]/42"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#171D26]/88 via-transparent to-[#171D26]/45"
          aria-hidden="true"
        />
      </div>

      <RoutePath
        variant="territory"
        showNodes
        nodes={t.nodes}
        className="absolute inset-x-0 bottom-4 sm:bottom-8 h-36 sm:h-48 z-[5] opacity-95"
      />

      <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] py-14 sm:py-20 lg:py-22">
        <div className="max-w-xl space-y-5 pb-14 sm:pb-18">
          <p className="kynexa-eyebrow text-[#FF6B35]">{t.eyebrow}</p>
          <h2 className="kynexa-section-title text-[#F8F8F4]">{t.title}</h2>
          <p className="text-base sm:text-lg text-[#E8EBEF] leading-relaxed">
            {t.body}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigate('explore', undefined, {tab: 'all'})}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-sm font-semibold cursor-pointer min-h-[46px] transition-colors shadow-md"
            >
              <span>{t.cta}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
