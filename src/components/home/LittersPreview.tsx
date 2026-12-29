import React from 'react';
import {ArrowRight} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {IMAGES} from '../../data/seedData';
import {copy} from '../../i18n/translations';
import {ImageWithFallback} from '../ImageWithFallback';
import {TopographicPattern} from '../TopographicPattern';

export const LittersPreview: React.FC = () => {
  const {state, navigate} = useKynexa();
  const isIt = state.language === 'it';
  const t = copy[state.language].home.v2.litters;

  return (
    <section className="w-full overflow-hidden border-y border-[#D9DEE5]">
      <div className="flex flex-col lg:flex-row">
        <div className="lg:w-[55%] relative min-h-[280px] sm:min-h-[360px] lg:min-h-[440px] bg-[#171D26] overflow-hidden">
          <ImageWithFallback
            src={IMAGES.breedersLagottoLitter}
            alt={
              isIt
                ? 'Cucciolata di Lagotto Romagnolo nel prato al tramonto con casale italiano sullo sfondo'
                : 'Litter of Lagotto Romagnolo puppies resting on sunlit grass with an Italian stone farmhouse behind'
            }
            loading="lazy"
            sizes="(max-width: 1024px) 100vw, 55vw"
            className="w-full h-full object-cover object-center lg:absolute lg:inset-0"
          />
        </div>

        {/* Right 45%: Mist #E8EBEF Secondary Editorial Split Panel */}
        <div className="lg:w-[45%] relative bg-[#E8EBEF] text-[#171D26] px-5 sm:px-10 lg:px-14 py-12 sm:py-16 flex flex-col justify-center overflow-hidden">
          <TopographicPattern position="top-right" variant="warm" />

          <div className="relative z-10 max-w-md space-y-5">
            <p className="kynexa-eyebrow text-[#963818]">{t.eyebrow}</p>

            <h2 className="kynexa-section-title text-[#171D26]">{t.title}</h2>

            <p className="text-base text-[#343D49] leading-relaxed">{t.body}</p>

            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
              <button
                type="button"
                onClick={() => navigate('litters')}
                className="inline-flex items-center gap-2 text-sm sm:text-[15px] font-semibold text-[#963818] hover:text-[#171D26] pb-1 border-b border-[#963818] hover:border-[#171D26] cursor-pointer transition-colors min-h-[40px]"
              >
                <span>{t.ctaPrimary}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate('professionals', undefined, {tab: 'breeders'})
                }
                className="text-sm font-semibold text-[#343D49] hover:text-[#171D26] cursor-pointer py-1 min-h-[40px] transition-colors"
              >
                {t.ctaSecondary}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
