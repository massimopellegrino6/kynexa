import React from 'react';
import {ArrowRight, MapPin, ShieldCheck} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import {ImageWithFallback} from '../ImageWithFallback';
import {SectionHeading} from '../SectionHeading';

export const ProfessionalsPreview: React.FC = () => {
  const {state, navigate} = useKynexa();
  const isIt = state.language === 'it';
  const t = copy[state.language].home.v2.professionals;
  const common = copy[state.language].common;

  return (
    <section className="bg-[#FFFFFF] text-[#171D26] border-t border-[#D9DEE5] py-12 sm:py-16 lg:py-18">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] space-y-8 sm:space-y-10">
        <SectionHeading
          eyebrow={t.eyebrow}
          title={t.title}
          subtitle={t.subtitle}
          actionLabel={t.ctaAll}
          onAction={() => navigate('professionals', undefined, {tab: 'trainers'})}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {state.trainers.slice(0, 4).map((tr) => {
            const hasVerified = tr.qualifications.some(
              (q) => q.status === 'verified'
            );

            return (
              <article
                key={tr.id}
                className="kynexa-card-light overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden bg-[#E8EBEF]">
                    <ImageWithFallback
                      src={tr.photoUrl}
                      alt={tr.name}
                      loading="lazy"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#485361] inline-flex items-center gap-1 truncate">
                        <MapPin
                          className="w-3.5 h-3.5 text-[#BD431A] shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          {!isIt && tr.city === 'Parigi' ? 'Paris' : tr.city}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#166534] bg-[#F0FDF4] px-2 py-0.5 rounded-[4px] border border-[#BBF7D0] shrink-0">
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {hasVerified ? common.verified : common.declared}
                        </span>
                      </span>
                    </div>

                    <h3 className="text-lg font-semibold text-[#171D26] leading-snug">
                      {tr.name}
                    </h3>

                    <p className="text-xs font-semibold text-[#BD431A]">
                      {tr.disciplines.join(' · ')}
                    </p>

                    <p className="text-xs text-[#485361] line-clamp-2 leading-relaxed">
                      {isIt ? tr.methodologyIt : tr.methodologyEn}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-[#D9DEE5] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('trainer_detail', tr.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#171D26] hover:text-[#BD431A] cursor-pointer py-1 min-h-[38px] transition-colors"
                  >
                    <span>{t.viewProfile}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      navigate('requests', undefined, {
                        discipline: tr.disciplines[0],
                        city: tr.city,
                        language: tr.languages[0],
                        targetTrainerId: tr.id,
                        requestMode: 'individual',
                      })
                    }
                    className="text-xs font-semibold text-[#BD431A] hover:underline cursor-pointer py-1 min-h-[38px]"
                  >
                    {isIt ? 'Richiedi un servizio' : 'Request a service'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
