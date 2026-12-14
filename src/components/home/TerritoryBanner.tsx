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
    <section className="relative bg-[#211710] text-[#FFFCF7] overflow-hidden">
      {/* Panoramic Sunset Mountain Ridge */}
      <div className="absolute inset-0">
        <ImageWithFallback
          src={IMAGES.territorySunsetRidge}
          alt={
            isIt
              ? 'Catena collinare al tramonto con percorso territoriale Kynexa'
              : 'Misty rolling hills at sunset representing connected canine hubs'
          }
          loading="lazy"
          sizes="100vw"
          className="w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#211710]/90 via-[#211710]/62 to-[#211710]/40"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#211710]/85 via-transparent to-[#211710]/45"
          aria-hidden="true"
        />
      </div>

      {/* Territorial Connected Route Overlay */}
      <RoutePath
        variant="territory"
        showNodes
        nodes={t.nodes}
        className="absolute inset-x-0 bottom-4 sm:bottom-8 h-36 sm:h-48 z-[5] opacity-95"
      />

      <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] py-14 sm:py-20 lg:py-22">
        <div className="max-w-xl space-y-5 pb-14 sm:pb-18">
          <p className="kynexa-eyebrow text-[#FFB347]">{t.eyebrow}</p>
          <h2 className="kynexa-section-title text-[#FFFCF7]">{t.title}</h2>
          <p className="text-base sm:text-lg text-[#F0E6D8] leading-relaxed">
            {t.body}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigate('explore', undefined, {tab: 'all'})}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#FFB347] hover:bg-[#FFA424] text-[#211710] text-sm font-bold cursor-pointer min-h-[46px] transition-colors shadow-md"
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
