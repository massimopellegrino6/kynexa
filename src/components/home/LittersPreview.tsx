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
    <section className="w-full overflow-hidden border-y border-[#E9DFD2]">
      <div className="flex flex-col lg:flex-row">
        {/* Left 55%: Full-bleed emotional Lagotto puppy litter photograph */}
        <div className="lg:w-[55%] relative min-h-[300px] sm:min-h-[380px] lg:min-h-[480px] bg-[#211710] overflow-hidden">
          <ImageWithFallback
            src={IMAGES.breedersLagottoLitter}
            alt={
              isIt
                ? 'Cucciolata di Lagotto Romagnolo nel prato al tramonto con casale italiano sullo sfondo'
                : 'Litter of Lagotto Romagnolo puppies resting on sunlit grass with an Italian stone farmhouse behind'
            }
            loading="lazy"
            className="w-full h-full object-cover object-center lg:absolute lg:inset-0"
          />
        </div>

        {/* Right 45%: Warm #F3EBDD Editorial Split Panel */}
        <div className="lg:w-[45%] relative bg-[#F3EBDD] text-[#241A15] px-6 sm:px-10 lg:px-14 py-12 sm:py-16 lg:py-20 flex flex-col justify-center overflow-hidden">
          <TopographicPattern position="top-right" variant="warm" />

          <div className="relative z-10 max-w-md space-y-5">
            <p className="kynexa-eyebrow text-[#C25E04]">{t.eyebrow}</p>

            <h2 className="kynexa-section-title text-[#241A15]">{t.title}</h2>

            <p className="text-base text-[#4A3D34] leading-relaxed">{t.body}</p>

            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
              <button
                type="button"
                onClick={() => navigate('breeders')}
                className="inline-flex items-center gap-2 text-sm sm:text-[15px] font-bold text-[#C25E04] hover:text-[#241A15] pb-1 border-b border-[#C25E04] hover:border-[#241A15] cursor-pointer transition-colors min-h-[40px]"
              >
                <span>{t.ctaPrimary}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate('explore', undefined, {tab: 'breeders'})
                }
                className="text-sm font-semibold text-[#68594F] hover:text-[#241A15] cursor-pointer py-1 min-h-[40px] transition-colors"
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
